CREATE OR REPLACE PROCEDURE AMLCONFIG.P_CTI11280(I_BUSI_DATE   IN varchar2,
                                                          O_RETURN_MSG  OUT VARCHAR2,
                                                          O_RETURN_CODE OUT INTEGER) IS
  -------------------------------------------------------------------------------------
  -- copyright              wolf 1.0
  -- func_create_begin
  -- func_id：              CTI11280
  -- func_name：            短期频繁大额交易监控
  -- func_remark：          监控客户在短期内频繁发生大额交易的行为，及时发现可能存在的洗钱风险。短期频繁大额交易是指客户在连续一段时间内每天发生交易且累计金额和次数超过阈值，或者在监控当日发生大额交易超过阈值的行为。
  -- creater：              张三
  -- create_date：          20230630
  -- module_id：            AML
  -- module_name：          反洗钱模型
  -- version：              AML-V9.0.2.0
  -- modify_remark：        新增功能
  -- func_create_end
  -------------------------------------------------------------------------------------
  --指标说明：
  --1.监控维度：同一客户/一户通
  --2.预警结果类型：交易
  --3.自/非限制：自然人/非自然人
  --4.预警高风险维度：
  --5.预警客户类型：自然人/非自然人
  
  --==============================================================================
  --固定变量
  --==============================================================================
  v_op_object  VARCHAR2(50) DEFAULT 'CTI11280'; --'功能编号';
  v_error_msg  VARCHAR2(200); --错误信息
  v_error_code INTEGER;
  ---------------------------------------------------------------------------------------
  --业务变量
  v_busi_date      CHAR(8);          --业务日期
  v_us_rmb         NUMBER;           --美元兑人民币汇率
  v_hk_rmb         NUMBER;           --港币兑人民币汇率
  v_exemption_date CHAR(8);          --豁免日期
  v_begin_date     CHAR(8);          --开始日期
  v_day_gate       NUMBER;           --监控周期
  v_continuous_days NUMBER;          --连续交易天数
  v_if_cancel      CHAR(1);          --是否取消白名单客户（0不取，1取）
  v_if_trade       CHAR(1);          --是否取一户通维度（对于同一客户或未发生交易客户来说，0不取，1取）
  v_begin_time     DATE;             --开始时间
  v_dml_count      NUMBER;           --SQL影响行数
  --=============================================================
  -- 业务处理过程
  --=============================================================
BEGIN

  o_return_code := 0;
  o_return_msg  := '开始执行';

  v_busi_date := i_busi_date; --统一规范形式，将变量v_busi_date先接收i_busi_date的值，后续统一用v_busi_date

  --汇率
  v_us_rmb := wolf.f_get_moneyrate(v_busi_date, '1', '0'); --美元兑人民币汇率
  v_hk_rmb := wolf.f_get_moneyrate(v_busi_date, '2', '0'); --港币兑人民币汇率

  --获取指标配置（豁免期，是否取白名单，是否取一户通维度）
  BEGIN
    select wolf.f_get_tradedate(v_busi_date, 1 - nvl(e.exemption_days, 30)), --豁免期默认30天
           nvl(e.if_cancel, '0'),
           nvl(e.if_trade, '0')
      into v_exemption_date, v_if_cancel, v_if_trade
      from amlconfig.t_exp_func_conf e
     where upper(e.function_id) = upper(v_op_object);
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      o_return_code := -1;
      o_return_msg  := '无法获取指标配置项';
      RAISE;
  END;

  --获取监控周期和连续交易天数
  BEGIN
    SELECT nvl(MAX(DECODE(param_name, 'MONITOR_PERIOD', param_value)), 10),
           nvl(MAX(DECODE(param_name, 'CONTINUOUS_DAYS', param_value)), 3)
      INTO v_day_gate, v_continuous_days
      FROM amlconfig.t_exp_func_conf
     WHERE upper(function_id) = upper(v_op_object)
       AND param_name IN ('MONITOR_PERIOD', 'CONTINUOUS_DAYS');
    
    --根据监控周期计算开始日期
    v_begin_date := wolf.f_get_tradedate(v_busi_date, 1 - v_day_gate);
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      o_return_code := -1;
      o_return_msg  := '无法获取监控周期配置';
      RAISE;
  END;

  --------------------------业务逻辑开始-----------------------------
  --清空临时表
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_deliver;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     1,
     'D',
     v_dml_count,
     '删除临时交易流水表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  --提取监控周期内的交易流水（含人民币转换）
  insert into amldata.tmp_rst_CTI11280_deliver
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
    select b.legal_code,
           a.unique_id,
           a.branch_no,
           a.client_id,
           c.client_name,
           c.organ_flag,
           c.client_type,
           c.aml_flag,
           a.fund_account,
           a.stock_account,
           a.bank_no,
           a.money_type,
           a.busi_date,
           a.occur_time,
           a.serial_no,
           a.deal_no,
           a.market_no,
           a.stock_code,
           a.deal_amount,
           a.deal_balance,
           abs(a.deal_balance) * --先取绝对值，避免负数时金额业务摘要判断方向
           decode(a.money_type, '1', v_us_rmb, '2', v_hk_rmb, 1) as rmb_occur_balance, --转换成人民币，如币种是外币，则转换成对应的人民币，累计大额要一致币种
           a.deal_price,
           a.entrust_bs,
           a.busi_flag,
           busi.group_type,
           a.entrust_way,
           a.entrust_station,
           a.remark,
           a.ip,
           a.mac,
           a.mobile,
           a.imei,
           a.uuid,
           a.idfv
      from hist.t_deliver a
     inner join sett.t_cif_client_info c 
        on a.unique_id = c.unique_id
     inner join sett.t_pub_branch b 
        on a.branch_no = b.branch_no
     inner join amlconfig.t_busi_flag busi --busi_flag业务摘要
        on a.busi_flag = busi.busi_flag
       and upper(busi.function_id) = upper(v_op_object)
       and busi.group_type in ('1', '2') --进出金类交易业务摘要使用方向 未定义说明使用全业务
     where a.busi_date between v_begin_date and v_busi_date; 

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     2,
     'I',
     v_dml_count,
     '提取交易流水',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --获取系统内有交易的客户
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_client;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     3,
     'D',
     v_dml_count,
     '删除临时参与交易客户表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_CTI11280_client
    (unique_id, branch_no, client_id, client_name, client_type, organ_flag)
    select a.unique_id,
           a.branch_no,
           a.client_id,
           a.client_name,
           a.client_type,
           a.organ_flag
      from sett.t_nor_client a
     where exists (select 1 --是否取一户通维度（对于同一客户或未发生交易客户来说，0不取，1取）
              from amldata.tmp_rst_CTI11280_deliver b
             where (a.client_id = b.client_id and v_if_trade = '0')
                or (a.unique_id = b.unique_id and v_if_trade = '1'))
       and ((bitand(a.aml_flag, 1) = 1 and v_if_cancel = '0') or
           v_if_cancel = '1') --是否取白名单客户（0不取，1取）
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
     '获取参与交易客户信息',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --获取客户阈值配置
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_threshold;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     5,
     'D',
     v_dml_count,
     '删除客户阈值表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_CTI11280_threshold
    (unique_id, occur_balance_gate, occur_times_gate)
    select a.unique_id,
           min(t.threshold_value1) as occur_balance_gate,
           min(t.threshold_value2) as occur_times_gate
      from amldata.tmp_rst_CTI11280_client a
     inner join amlconfig.t_rst_threshold t
        on upper(t.function_id) = upper(v_op_object)
       and (a.branch_no = t.branch_no or t.branch_no = '@')
       and a.organ_flag = t.organ_flag
     group by a.unique_id;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     6,
     'I',
     v_dml_count,
     '获取客户阈值配置',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --创建日交易汇总表（按日期、客户汇总）
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_trade;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     7,
     'D',
     v_dml_count,
     '删除日交易汇总表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_CTI11280_trade
    (unique_id, 
     client_id,
     busi_date, 
     trade_cnt, 
     rmb_deal_balance)
    select a.unique_id,
           a.client_id,
           a.busi_date,
           count(1) as trade_cnt,
           sum(a.rmb_occur_balance) as rmb_deal_balance
      from amldata.tmp_rst_CTI11280_deliver a
     where exists (select 1 
                   from amldata.tmp_rst_CTI11280_client c 
                   where a.unique_id = c.unique_id)
       and not exists
     (select 1
              from amldata.t_white_list w
             where upper(w.function_id) = upper(v_op_object)
               and a.client_id = w.client_id
               and w.status = '1'
               and coalesce(w.valid_date, '88888888') >= v_busi_date) --排除白名单
     group by a.unique_id, a.client_id, a.busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     8,
     'I',
     v_dml_count,
     '创建日交易汇总表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --情形1：连续交易超阈值监控
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_continuous;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     9,
     'D',
     v_dml_count,
     '删除连续交易分析表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_CTI11280_continuous
    (unique_id,
     client_id,
     start_date,
     end_date,
     total_trade_cnt,
     total_trade_amount,
     days_count)
    select unique_id,
           client_id,
           min(busi_date) as start_date,
           max(busi_date) as end_date,
           sum(trade_cnt) as total_trade_cnt,
           sum(rmb_deal_balance) as total_trade_amount,
           count(distinct busi_date) as days_count
      from (
        select t.*,
               row_number() over (partition by t.unique_id order by t.busi_date) as rn,
               to_date(t.busi_date, 'YYYYMMDD') - 
               row_number() over (partition by t.unique_id order by t.busi_date) as grp
          from amldata.tmp_rst_CTI11280_trade t
      )
      group by unique_id, client_id, grp
      having count(distinct busi_date) >= v_continuous_days; --连续交易天数阈值

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     10,
     'I',
     v_dml_count,
     '分析连续交易数据',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --情形2：当日交易超阈值监控
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_daily;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     11,
     'D',
     v_dml_count,
     '删除当日交易分析表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_CTI11280_daily
    (unique_id,
     client_id,
     busi_date,
     trade_cnt,
     rmb_deal_balance)
    select unique_id,
           client_id,
           busi_date,
           trade_cnt,
           rmb_deal_balance
      from amldata.tmp_rst_CTI11280_trade
     where busi_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     12,
     'I',
     v_dml_count,
     '提取当日交易数据',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --预警结果表
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_CTI11280_result;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     13,
     'D',
     v_dml_count,
     '删除预警结果临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  --情形1：将连续交易比对阈值后的结果插入临时结果表
  insert into amldata.tmp_rst_CTI11280_result
    (unique_id,
     client_id,
     pattern_type,
     total_amount,
     trade_cnt,
     start_date,
     end_date)
    select c.unique_id,
           c.client_id,
           '1' as pattern_type, --情形1：连续交易
           c.total_trade_amount,
           c.total_trade_cnt,
           c.start_date,
           c.end_date
      from amldata.tmp_rst_CTI11280_continuous c
     inner join amldata.tmp_rst_CTI11280_threshold t
        on c.unique_id = t.unique_id
     where c.total_trade_amount >= t.occur_balance_gate
        or c.total_trade_cnt >= t.occur_times_gate
       and not exists (  -- 不重复预警判断
        select 1 
        from amldata.t_rst_CTI11280_t h
        where h.unique_id = c.unique_id
          and h.pattern_type = '1'
          and h.run_date between v_exemption_date and v_busi_date
      );

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     14,
     'I',
     v_dml_count,
     '情形1阈值比对',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  --情形2：将当日交易比对阈值后的结果插入临时结果表
  insert into amldata.tmp_rst_CTI11280_result
    (unique_id,
     client_id,
     pattern_type,
     total_amount,
     trade_cnt,
     start_date,
     end_date)
    select d.unique_id,
           d.client_id,
           '2' as pattern_type, --情形2：当日交易
           d.rmb_deal_balance,
           d.trade_cnt,
           d.busi_date,
           d.busi_date
      from amldata.tmp_rst_CTI11280_daily d
     inner join amldata.tmp_rst_CTI11280_threshold t
        on d.unique_id = t.unique_id
     where d.rmb_deal_balance >= t.occur_balance_gate
        or d.trade_cnt >= t.occur_times_gate
       and not exists (  -- 不重复预警判断
        select 1 
        from amldata.t_rst_CTI11280_t h
        where h.unique_id = d.unique_id
          and h.pattern_type = '2'
          and h.run_date between v_exemption_date and v_busi_date
      );

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     15,
     'I',
     v_dml_count,
     '情形2阈值比对',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --生成预警主表
  v_begin_time := sysdate;
  delete amldata.t_rst_CTI11280_t where busi_date = v_busi_date;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     16,
     'D',
     v_dml_count,
     '删除历史预警汇总',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_CTI11280_t
    (relate_id, --关联标识 
     run_date, --运行日期
     busi_date, --业务日期
     branch_no, --营业部编号
     client_id, --客户号
     client_name, --客户名称
     unique_id, --一户通号码
     organ_flag, --机构标志（0-自然人，1-非自然人）
     occur_times, --交易总次数
     occur_times_gate, --次数阈值
     occur_balance, --交易总金额
     occur_balance_gate, --金额阈值
     warn_indicator, --预警标志
     function_id, --功能编号
     pattern_type, --模式类型（1-情形1，2-情形2）
     remark, --预警说明
     start_date, --监控开始日期
     end_date) --监控结束日期
    select sys_guid() as relate_id,
           v_busi_date as run_date,
           v_busi_date as busi_date,
           c.branch_no,
           r.client_id,
           c.client_name,
           r.unique_id,
           c.organ_flag,
           r.trade_cnt as occur_times,
           t.occur_times_gate,
           r.total_amount as occur_balance,
           t.occur_balance_gate,
           'Y' as warn_indicator,
           v_op_object as function_id,
           r.pattern_type,
           case
             when r.pattern_type = '1' then
              decode(c.organ_flag, '0', '自然人', '非自然人') || '客户【' || c.client_name || '】在' || 
              r.start_date || '至' || r.end_date || '期间连续交易，累计金额' || 
              r.total_amount || '元，累计次数' || r.trade_cnt || '次，符合预警条件。'
             else
              decode(c.organ_flag, '0', '自然人', '非自然人') || '客户【' || c.client_name || '】在' || 
              v_busi_date || '当日交易金额' || r.total_amount || '元，交易次数' || 
              r.trade_cnt || '次，符合预警条件。'
           end as remark,
           r.start_date,
           r.end_date
      from amldata.tmp_rst_CTI11280_result r
     inner join amldata.tmp_rst_CTI11280_client c
        on r.unique_id = c.unique_id
     inner join amldata.tmp_rst_CTI11280_threshold t
        on r.unique_id = t.unique_id;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     17,
     'I',
     v_dml_count,
     '生成预警汇总表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --生成预警明细表
  v_begin_time := sysdate;
  delete from amldata.t_rst_CTI11280_d
   where monitor_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     18,
     'D',
     v_dml_count,
     '删除历史预警明细',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_CTI11280_d
    (total_pk_id,
     monitor_date,
     legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     client_type,
     fund_account,
     stock_account,
     bank_account,
     bank_no,
     money_type,
     busi_date,
     occur_time,
     serial_no,
     deal_no,
     market_no,
     stock_code,
     stock_name,
     stock_type,
     occur_amount,
     occur_balance,
     rmb_occur_balance,
     occur_price,
     entrust_bs,
     busi_flag,
     entrust_way,
     entrust_station,
     remark,
     ip,
     mac,
     mobile,
     imei,
     uuid,
     idfv)
    select t.relate_id,
           v_busi_date,
           d.legal_code,
           d.unique_id,
           d.branch_no,
           d.client_id,
           d.client_name,
           d.client_type,
           d.fund_account,
           d.stock_account,
           b.bank_account,
           d.bank_no,
           d.money_type,
           d.busi_date,
           d.occur_time,
           d.serial_no,
           d.deal_no,
           d.market_no,
           d.stock_code,
           s.stock_name,
           s.stock_type,
           d.occur_amount,
           d.occur_balance,
           d.rmb_occur_balance,
           d.occur_price,
           d.entrust_bs,
           d.busi_flag,
           d.entrust_way,
           d.entrust_station,
           d.remark,
           d.ip,
           d.mac,
           d.mobile,
           d.imei,
           d.uuid,
           d.idfv
      from amldata.tmp_rst_CTI11280_deliver d
     inner join amldata.t_rst_CTI11280_t t
        on d.unique_id = t.unique_id
       and t.busi_date = v_busi_date
       and ((t.pattern_type = '1' and d.busi_date between t.start_date and t.end_date) or
           (t.pattern_type = '2' and d.busi_date = v_busi_date))
      left join sett.t_nor_deputy_client b --银行账户表
        on d.unique_id = b.unique_id
      left join sett.t_pub_stock s
        on d.market_no = s.market_no
       and d.stock_code = s.stock_code;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     19,
     'I',
     v_dml_count,
     '生成预警明细表',
     (sysdate - v_begin_time)*24*60*60);

  commit;

  -------------------------------------------------------------
  o_return_code := 0;
  o_return_msg  := '执行成功';
  -- ============================================================================
  -- 异常处理部分
  -- ============================================================================

EXCEPTION
  --说明:统一异常处理
  when OTHERS then
    o_return_code := SQLCODE;
    o_return_msg  := o_return_msg || SQLERRM;
    ROLLBACK;
    v_error_msg  := o_return_msg;
    v_error_code := o_return_code;
    wolf.p_error_log('admin', -- '操作员';
                     v_op_object, -- '交易编号';
                     v_error_code, --'错误代码';
                     v_error_msg, -- '错误信息';
                     '',
                     '',
                     v_error_msg, --错误信息
                     v_error_code --返回值 0 成功（需返回），-1 失败
                     );
end;
/ 