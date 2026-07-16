CREATE OR REPLACE PROCEDURE AMLCONFIG.P_XXXXXXXX(I_BUSI_DATE   IN varchar2,
                                                            O_RETURN_MSG  OUT VARCHAR2,
                                                            O_RETURN_CODE OUT INTEGER) IS
  -------------------------------------------------------------------------------------
  -- copyright              wolf 1.0
  -- func_create_begin
  -- func_id：              XXXXXXXX
  -- func_name：            功能名称（例如：单客户多银行下的非交易目的资金划转监控（以客户提供为准））
  -- func_remark：          功能说明（例如：多次进行主、辅资金账户间资金划转且在同一期间无任何证券交易，并将资金划转至银行结算账户）
  -- creater：              开发人员（例如：谢强 中文名称 ）
  -- create_date：          开发时间（例如：20200826）
  -- module_id：            3位模块缩写(例如：AML)
  -- module_name：          模块名称(例如：可疑模型）
  -- version：              最新的发布版本号（例如：AML-V9.0.2.0）
  -- modify_remark：        修改说明（修改日期，中文姓名，修改内容描述）（例如：20200827，谢强，处理***问题，修改了****内容）
  -- func_create_end
  -------------------------------------------------------------------------------------
  --指标说明：
  --1.监控维度：同一客户/客户号
  --2.监控交易类型：交割
  --3.单/多主体：单主体/多主体
  --4.不重复预警维度：
  --5.监控客户类型：自然人/非自然人
  
  --==============================================================================
  --固定变量定义
  --==============================================================================
  v_op_object  VARCHAR2(50) DEFAULT 'XXXXXXXX'; -- 操作对象，用于日志记录和配置查询
  v_error_msg  VARCHAR2(200); -- 错误信息存储变量
  v_error_code INTEGER;       -- 错误代码存储变量
  
  --==============================================================================
  --业务变量定义
  --==============================================================================
  v_busi_date          CHAR(8);    -- 业务日期，统一格式YYYYMMDD
  v_us_rmb             NUMBER;     -- 美元兑人民币汇率
  v_hk_rmb             NUMBER;     -- 港币兑人民币汇率
  v_exemption_date     CHAR(8);    -- 豁免日期，用于过滤豁免期内已预警客户
  v_begin_date         CHAR(8);    -- 监控开始日期
  v_monitor_days       CHAR(8);    -- 监控天数阈值
  v_include_cancelled  CHAR(1);    -- 是否包含销户客户（0不包含，1包含）
  v_include_all_accounts CHAR(1);  -- 是否包含一户通下所有正常账户（0不包含，1包含）
  
  --==============================================================================
  --性能监控变量
  --==============================================================================
  v_begin_time     DATE;    -- 步骤开始时间，用于计算执行耗时
  v_dml_count      NUMBER;  -- DML操作影响行数统计
  
  --=============================================================
  -- 业务处理过程
  --=============================================================
BEGIN

  o_return_code := 0;
  o_return_msg  := '开始执行';

  -- 统一规范格式，设置变量v_busi_date先接收i_busi_date的值，后续统一用v_busi_date
  v_busi_date := i_busi_date;

  --==============================================================================
  -- 步骤1：获取汇率信息
  -- 目的：获取美元、港币对人民币的汇率，用于外币金额转换
  --==============================================================================
  v_us_rmb := wolf.f_get_moneyrate(v_busi_date, '1', '0'); -- 美元汇率
  v_hk_rmb := wolf.f_get_moneyrate(v_busi_date, '2', '0'); -- 港币汇率

  --==============================================================================
  -- 步骤2：获取指标配置项
  -- 目的：从配置表获取豁免期、是否包含销户客户等控制参数
  --==============================================================================
  BEGIN
    select wolf.f_get_tradedate(v_busi_date, 1 - nvl(e.exemption_days, 0)), -- 计算豁免日期，默认不豁免
           nvl(e.if_cancel, '0'),      -- 是否包含销户客户，默认不包含
           nvl(e.if_trade, '0')        -- 是否包含一户通下所有账户，默认不包含
      into v_exemption_date, v_include_cancelled, v_include_all_accounts
      from amlconfig.t_exp_func_conf e
     where upper(e.function_id) = upper(v_op_object);
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      o_return_code := -1;
      o_return_msg  := '无法获取指标配置项';
      RAISE;
  END;

  --==============================================================================
  -- 步骤3：获取监控周期配置
  -- 目的：从通用阈值配置表获取监控天数，计算监控开始日期
  --==============================================================================
  select wolf.f_get_tradedate(v_busi_date,
                              1 - nvl(max(tc.threshold_value1), 10)), -- 计算监控开始日期
         nvl(max(tc.threshold_value1), 10)                           -- 监控天数，默认10天
    into v_begin_date, v_monitor_days
    from amlconfig.t_rst_threshold_common tc
   where upper(tc.function_id) = upper(v_op_object);

  --==============================================================================
  -- 步骤4：提取监控周期内的交易明细数据
  -- 目的：从交割历史表提取满足条件的交易数据，进行货币转换和业务分类
  --==============================================================================
  v_begin_time := sysdate;
  -- 清理临时表，确保数据干净
  delete from amldata.tmp_rst_xxxxxxxx_deliver;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     1,
     'D',
     v_dml_count,
     '删除交易明细临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 提取监控周期内的交易数据
  -- 包含客户信息、机构信息、业务分类等关联查询
  insert into amldata.tmp_rst_xxxxxxxx_deliver
    (legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     aml_flag,
     fund_account,
     stock_account,
     bank_no,
     money_type,
     busi_date,
     occur_time,
     serial_no,
     deal_no,
     market_no,
     stock_code,
     occur_amount,
     occur_balance,
     rmb_occur_balance,
     occur_price,
     entrust_bs,
     busi_flag,
     group_type,
     entrust_way,
     entrust_station,
     remark,
     ip,
     mac,
     mobile,
     imei,
     uuid,
     idfv)
    select b.legal_code,                                      -- 法人代码
           a.unique_id,                                       -- 客户唯一号
           a.branch_no,                                       -- 营业部代码
           a.client_id,                                       -- 客户代码
           c.client_name,                                     -- 客户姓名
           c.organ_flag,                                      -- 机构标志（0-自然人，1-非自然人）
           c.client_type,                                     -- 客户类型
           c.aml_flag,                                        -- 反洗钱标志
           a.fund_account,                                    -- 资金账户
           a.stock_account,                                   -- 股票账户
           a.bank_no,                                         -- 银行代码
           a.money_type,                                      -- 货币类型
           a.busi_date,                                       -- 交易日期
           a.occur_time,                                      -- 发生时间
           a.serial_no,                                       -- 流水号
           a.deal_no,                                         -- 成交编号
           a.market_no,                                       -- 市场代码
           a.stock_code,                                      -- 证券代码
           a.deal_amount,                                     -- 成交数量
           a.deal_balance,                                    -- 成交金额
           -- 金额转换：取绝对值并转换为人民币，计算轧差时根据业务摘要判断方向
           abs(a.deal_balance) * 
           decode(a.money_type, '1', v_us_rmb, '2', v_hk_rmb, 1) as rmb_occur_balance,
           a.deal_price,                                      -- 成交价格
           a.entrust_bs,                                      -- 买卖方向
           a.busi_flag,                                       -- 业务摘要
           busi.group_type,                                   -- 业务分组类型
           a.entrust_way,                                     -- 委托方式
           a.entrust_station,                                 -- 委托站点
           a.remark,                                          -- 备注
           a.ip,                                              -- IP地址
           a.mac,                                             -- MAC地址
           a.mobile,                                          -- 手机号
           a.imei,                                            -- 设备号
           a.uuid,                                            -- 唯一设备号
           a.idfv                                             -- 设备标识
      from hist.t_deliver a                                   -- 交割历史表
     inner join sett.t_cif_client_info c                      -- 客户信息表
        on a.unique_id = c.unique_id
     inner join sett.t_pub_branch b                           -- 机构信息表
        on a.branch_no = b.branch_no
     inner join amlconfig.t_busi_flag busi                    -- 业务摘要配置表
        on a.busi_flag = busi.busi_flag
       and upper(busi.function_id) = upper(v_op_object)
       and busi.group_type in ('1', '2')                     -- 业务分组过滤，如需多种类型业务摘要使用分组
     where a.busi_date between v_begin_date and v_busi_date;  -- 监控周期过滤

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     2,
     'I',
     v_dml_count,
     '提取交易明细数据',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --==============================================================================
  -- 步骤5：筛选发生交易的客户信息
  -- 目的：基于交易流水确定需要监控的客户范围，支持一户通和销户客户控制
  --==============================================================================
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_xxxxxxxx_client;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     3,
     'D',
     v_dml_count,
     '删除客户临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 根据配置参数筛选客户
  -- v_include_all_accounts: 0-仅包含发生交易的客户号，1-包含一户通下所有正常客户
  -- v_include_cancelled: 0-排除销户客户，1-包含销户客户
  insert into amldata.tmp_rst_xxxxxxxx_client
    (unique_id, branch_no, client_id, client_name, client_type, organ_flag)
    select a.unique_id,
           a.branch_no,
           a.client_id,
           a.client_name,
           a.client_type,
           a.organ_flag
      from sett.t_nor_client a
     where exists (select 1 
              from amldata.tmp_rst_xxxxxxxx_deliver b
             where (a.client_id = b.client_id and v_include_all_accounts = '0')  -- 仅发生交易的客户号
                or (a.unique_id = b.unique_id and v_include_all_accounts = '1'))  -- 一户通下所有客户
       and ((bitand(a.aml_flag, 1) = 1 and v_include_cancelled = '0')           -- 排除销户客户
           or v_include_cancelled = '1')                                         -- 包含销户客户
     group by a.unique_id,
              a.branch_no,
              a.client_id,
              a.client_name,
              a.client_type,
              a.organ_flag;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     4,
     'I',
     v_dml_count,
     '筛选监控客户范围',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --==============================================================================
  -- 步骤6：获取客户对应的监控阈值
  -- 目的：根据客户的机构、客户类型等维度匹配相应的监控阈值
  --==============================================================================
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_xxxxxxxx_threshold;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     5,
     'D',
     v_dml_count,
     '删除客户阈值临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 匹配客户阈值：支持按营业部、机构标志等维度配置
  -- '@'表示通用配置，适用于所有营业部
  insert into amldata.tmp_rst_xxxxxxxx_threshold
    (unique_id, occur_balance_gate, occur_times_gate)
    select a.unique_id,
           min(t.threshold_value1) as occur_balance_gate,  -- 金额阈值
           min(t.threshold_value2) as occur_times_gate     -- 次数阈值
      from amldata.tmp_rst_xxxxxxxx_client a
     inner join amlconfig.t_rst_threshold t
        on upper(t.function_id) = upper(v_op_object)
       and (a.branch_no = t.branch_no or t.branch_no = '@')  -- 营业部匹配或通用配置
       and a.organ_flag = t.organ_flag                       -- 机构标志匹配
     group by a.unique_id;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     6,
     'I',
     v_dml_count,
     '匹配客户监控阈值',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --==============================================================================
  -- 步骤7：执行核心监控逻辑
  -- 目的：按客户汇总交易数据，与阈值比较，筛选出符合预警条件的客户
  -- 过滤条件：
  -- 1. 排除豁免期内已预警的客户（避免重复预警）
  -- 2. 排除白名单客户
  -- 3. 金额和次数都超过阈值的客户
  --==============================================================================
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_xxxxxxxx_t;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     7,
     'D',
     v_dml_count,
     '删除预警结果临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 核心监控逻辑：汇总客户交易数据并与阈值比较
  insert into amldata.tmp_rst_xxxxxxxx_t
    (unique_id,
     organ_flag,
     occur_balance,
     occur_balance_gate,
     occur_times,
     occur_times_gate,
     day_gate)
    select a.unique_id,
           a.organ_flag,
           sum(a.rmb_occur_balance),                         -- 汇总交易金额（人民币）
           min(t.occur_balance_gate) as occur_balance_gate,  -- 金额阈值
           count(1),                                         -- 交易次数
           min(t.occur_times_gate) as occur_times_gate,      -- 次数阈值
           v_monitor_days                                    -- 监控天数
      from amldata.tmp_rst_xxxxxxxx_deliver a
     inner join amldata.tmp_rst_xxxxxxxx_threshold t
        on a.unique_id = t.unique_id
     where not exists (select 1                             -- 排除豁免期内已预警客户
              from amldata.t_rst_xxxxxxxx_t d
             where d.busi_date < v_busi_date
               and d.busi_date >= v_exemption_date
               and a.unique_id = d.unique_id)
       and not exists (select 1                             -- 排除白名单客户
              from amldata.t_white_list w
             where upper(w.function_id) = upper(v_op_object)
               and a.unique_id = w.white_remark
               and coalesce(w.valid_date, '88888888') >= v_busi_date)
     group by a.unique_id, a.organ_flag
    -- 预警条件：金额超过阈值 AND 次数超过阈值
    having sum(a.rmb_occur_balance) >= min(t.occur_balance_gate) 
       and count(1) >= min(t.occur_times_gate);

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     8,
     'I',
     v_dml_count,
     '执行预警逻辑判断',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --==============================================================================
  -- 步骤8：生成预警汇总结果
  -- 目的：将预警结果写入正式的汇总表，包含完整的客户信息和预警描述
  --==============================================================================
  v_begin_time := sysdate;
  delete amldata.t_rst_xxxxxxxx_t t where t.busi_date = v_busi_date;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     9,
     'D',
     v_dml_count,
     '删除当日预警汇总结果',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 生成预警汇总记录，包含完整的预警描述信息
  insert into amldata.t_rst_xxxxxxxx_t
    (busi_date,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     remark, -- 预警描述信息，能通过结果表了解该功能的监控逻辑
     occur_balance,      -- 以下为监控相关的阈值和统计结果
     occur_balance_gate,
     occur_times,
     occur_times_gate,
     day_gate)
    select v_busi_date,
           a.unique_id,
           b.branch_no,
           b.client_id,
           b.client_name,
           a.organ_flag,
           b.client_type,
           -- 构造预警描述：包含客户类型、监控周期、实际值与阈值对比
           case
             when a.organ_flag = '0' then
              '自然人'
             else
              '非自然人'
           end || '客户：' || b.client_name || '，' || v_begin_date || '至' ||
           v_busi_date || '日，交易总金额：' || a.occur_balance || '元，大于等于阈值：' ||
           a.occur_balance_gate || '元，交易次数：' || a.occur_times ||
           '次，大于等于阈值：' || a.occur_times_gate || '次，满足连续' || v_monitor_days ||
           '个交易日交易总金额和交易次数超过阈值。' as remark,
           a.occur_balance,
           a.occur_balance_gate,
           a.occur_times,
           a.occur_times_gate,
           a.day_gate
      from amldata.tmp_rst_xxxxxxxx_t a
     inner join amldata.tmp_rst_xxxxxxxx_client b
        on a.unique_id = b.unique_id;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     10,
     'I',
     v_dml_count,
     '生成预警汇总结果',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --==============================================================================
  -- 步骤9：生成预警明细结果
  -- 目的：将所有相关交易明细写入明细表，便于后续分析和审核
  --==============================================================================
  v_begin_time := sysdate;
  delete from amldata.t_rst_xxxxxxxx_d
   where monitor_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     11,
     'D',
     v_dml_count,
     '删除当日预警明细结果',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  -- 生成预警明细记录：包含所有标准字段，便于统一处理和展示
  insert into amldata.t_rst_xxxxxxxx_d
    (total_pk_id,        -- 关联汇总表主键
     monitor_date,       -- 监控日期
     legal_code,         -- 法人代码
     unique_id,          -- 客户唯一号
     branch_no,          -- 营业部代码
     client_id,          -- 客户代码
     client_name,        -- 客户姓名
     fund_account,       -- 资金账户
     stock_account,      -- 股票账户
     bank_account,       -- 银行账户
     bank_no,            -- 银行代码
     money_type,         -- 货币类型
     busi_date,          -- 交易日期
     occur_time,         -- 发生时间
     serial_no,          -- 流水号
     deal_no,            -- 成交编号
     market_no,          -- 市场代码
     stock_code,         -- 证券代码
     stock_name,         -- 证券名称
     stock_type,         -- 证券类型
     occur_amount,       -- 发生数量
     occur_balance,      -- 发生金额
     rmb_occur_balance,  -- 人民币发生金额
     occur_price,        -- 发生价格
     entrust_bs,         -- 买卖方向
     busi_flag,          -- 业务标志
     entrust_way,        -- 委托方式
     entrust_station,    -- 委托站点
     remark,             -- 备注
     ip,                 -- IP地址
     mac,                -- MAC地址
     mobile,             -- 手机号
     imei,               -- 设备号
     uuid,               -- 唯一设备号
     idfv)               -- 设备标识
    select a.pk_id,                    -- 汇总表主键，建立关联关系
           v_busi_date as monitor_date, -- 监控日期
           b.legal_code,
           b.unique_id,
           b.branch_no,
           b.client_id,
           b.client_name,
           b.fund_account,
           b.stock_account,
           c.bank_account,             -- 通过银行账户表关联获取
           b.bank_no,
           b.money_type,
           b.busi_date,
           b.occur_time,
           b.serial_no,
           b.deal_no,
           b.market_no,
           b.stock_code,
           d.stock_name,               -- 通过证券信息表关联获取
           d.stock_type,               -- 通过证券信息表关联获取
           b.occur_amount,
           b.occur_balance,
           b.rmb_occur_balance,
           b.occur_price,
           b.entrust_bs,
           b.busi_flag,
           b.entrust_way,
           b.entrust_station,
           b.remark,
           b.ip,
           b.mac,
           b.mobile,
           b.imei,
           b.uuid,
           b.idfv
      from amldata.tmp_rst_xxxxxxxx_deliver b
     inner join amldata.t_rst_xxxxxxxx_t a       -- 关联汇总表，确保只记录预警客户的明细
        on a.unique_id = b.unique_id
      left join sett.t_nor_bankaccount c          -- 银行账户表，获取银行账户信息
        on b.bank_no = c.bank_no                  -- 注意：需确认现场hist.t_deliver表bank_no字段是否正确转入
       and b.fund_account = c.fund_account
       and b.money_type = c.money_type
      left join sett.t_pub_stock d                -- 证券信息表，获取证券名称和类型
        on b.market_no = d.market_no
       and b.stock_code = d.stock_code
     where a.busi_date = v_busi_date;             -- 当日预警结果

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     12,
     'I',
     v_dml_count,
     '生成预警明细结果',
     (sysdate - v_begin_time)*24*60*60);

  commit;

  --==============================================================================
  -- 处理完成
  --==============================================================================
  o_return_code := 0;
  o_return_msg  := '执行成功';
  
  -- ============================================================================
  -- 错误处理部分
  -- ============================================================================
EXCEPTION
  -- 统一错误处理：记录错误信息并回滚事务
  when OTHERS then
    o_return_code := SQLCODE;
    o_return_msg  := o_return_msg || SQLERRM;
    ROLLBACK;
    v_error_msg  := o_return_msg;
    v_error_code := o_return_code;
    -- 调用统一错误日志记录过程
    wolf.p_error_log('admin',         -- 操作人
                     v_op_object,     -- 操作对象
                     v_error_code,    -- 错误代码
                     v_error_msg,     -- 错误信息
                     '',
                     '',
                     v_error_msg,     -- 返回信息
                     v_error_code     -- 返回值：0成功，-1失败
                     );
end;
/
