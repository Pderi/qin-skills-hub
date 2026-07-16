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
  -- version：              最新的发布版本号（例如：AML-V10.0.0）
  -- modify_remark：        修改说明（修改日期，中文姓名，修改内容描述）（例如：20200827，谢强，处理***问题，修改了****内容）
  -- func_create_end
  -------------------------------------------------------------------------------------
  --指标说明：
  --1.监控维度：同一客户/客户号
  --2.监控交易类型：交割/资金划转/客户
  --3.单/多主体：单主体/多主体
  --4.不重复预警维度：

  --==============================================================================
  --固定变量
  --==============================================================================
  v_op_object  VARCHAR2(50) DEFAULT 'XXXXXXXX'; --'操作对象';
  v_error_msg  VARCHAR2(200); --返回信息
  v_error_code INTEGER;
  ---------------------------------------------------------------------------------------
  --业务变量
  v_busi_date      CHAR(8);
  v_us_rmb         NUMBER;
  v_hk_rmb         NUMBER;
  v_exemption_date CHAR(8); --豁免日期
  v_begin_date     CHAR(8); --开始日期
  v_day_gate       CHAR(8); --天数阈值
  v_if_cancel      CHAR(1); --是否取销户客户号（0不取，1取）
  v_if_trade       CHAR(1); --是否取一户通下所有正常客户（未发生交易客户）（0不取，1取）
  v_begin_time     DATE;
  v_dml_count      NUMBER;
  --=============================================================
  -- 业务处理过程
  --=============================================================
BEGIN

  o_return_code := 0;
  o_return_msg  := '开始执行';

  v_busi_date := i_busi_date; --统一规范格式，设置变量v_busi_date先接收i_busi_date的值，后续统一用v_busi_date

  --汇率
  v_us_rmb := wolf.f_get_moneyrate(v_busi_date, '1', '0');
  v_hk_rmb := wolf.f_get_moneyrate(v_busi_date, '2', '0');

  --获取指标配置项：豁免日期  是否取一户通下所有正常客户（未发生交易客户）（0不取，1取） 是否取销户客户号（0不取，1取）
  BEGIN
    select wolf.f_get_tradedate(v_busi_date, 1 - nvl(e.exemption_days, 0)), --默认不豁免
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

  --获取开始日期(日期不受branch_no总部/营业部、organ_flag机构标志1048影响，在通用参数表中维护)
  select wolf.f_get_tradedate(v_busi_date,
                              1 - nvl(max(tc.threshold_value1), 10)),
         nvl(max(tc.threshold_value1), 10)
    into v_begin_date, v_day_gate
    from amlconfig.t_rst_threshold_common tc
   where upper(tc.function_id) = upper(v_op_object);

  --------------------------业务逻辑开始-----------------------------
  
  --N个交易日的资金流水
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_xxxxxxxx_fundjour;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     1,
     'D',
     v_dml_count,
     '删除明细',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_xxxxxxxx_fundjour
    (legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     aml_flag,
     fund_account,
     bank_no,
     money_type,
     busi_date,
     occur_time,
     serial_no,
     occur_balance,
     rmb_occur_balance,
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
           a.bank_no,
           a.money_type,
           a.busi_date,
           a.occur_time,
           a.serial_no,
           a.occur_balance,
           abs(a.occur_balance) * --金额取绝对值，计算轧差时根据业务摘要判断方向
           decode(a.money_type, '1', v_us_rmb, '2', v_hk_rmb, 1) as rmb_occur_balance, --转换人民币，如果监控是以外币作为监控币种，则转换成相应外币，如累计大额外币划转监控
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
      from hist.t_fundjour a
     inner join sett.t_cif_client_info c 
        on a.unique_id = c.unique_id
     inner join sett.t_pub_branch b 
        on a.branch_no = b.branch_no
     inner join amlconfig.t_busi_flag busi --busi_flag业务摘要
        on a.busi_flag = busi.busi_flag
       and upper(busi.function_id) = upper(v_op_object)
       and busi.group_type in ('1', '2') --如需多种类型业务摘要使用分组 未特殊说明使用全业务
     where a.busi_date between v_begin_date and v_busi_date; 

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     2,
     'I',
     v_dml_count,
     '提取明细',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --基于流水的业务发生客户号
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
     '删除发生交易客户',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_xxxxxxxx_client
    (unique_id, branch_no, client_id, client_name, client_type, organ_flag)
    select a.unique_id,
           a.branch_no,
           a.client_id,
           a.client_name,
           a.client_type,
           a.organ_flag
      from sett.t_nor_client a
     where exists (select 1 --是否取一户通下所有正常客户（未发生交易客户）（0不取，1取）
              from amldata.tmp_rst_xxxxxxxx_fundjour b
             where (a.client_id = b.client_id and v_if_trade = '0')
                or (a.unique_id = b.unique_id and v_if_trade = '1'))
       and ((bitand(a.aml_flag, 1) = 1 and v_if_cancel = '0') or
           v_if_cancel = '1') --是否取销户客户（0不取，1取）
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
     '写入临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --取客户对应阈值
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
     '删除客户阈值表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_xxxxxxxx_threshold
    (unique_id, occur_balance_gate, occur_times_gate)
    select a.unique_id,
           min(t.threshold_value1) as occur_balance_gate,
           min(t.threshold_value2) as occur_times_gate
      from amldata.tmp_rst_xxxxxxxx_client a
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
     '写入客户阈值表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --代码逻辑简述（例如：获取交易金额大于阈值，并且次数超过阈值的客户（通常监控逻辑以一户通维度））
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
     '删除临时结果表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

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
           sum(a.rmb_occur_balance),
           min(t.occur_balance_gate) as occur_balance_gate,
           count(1),
           min(t.occur_times_gate) as occur_times_gate,
           v_day_gate
      from amldata.tmp_rst_xxxxxxxx_fundjour a
     inner join amldata.tmp_rst_xxxxxxxx_threshold t
        on a.unique_id = t.unique_id
     where not exists (select 1
              from amldata.t_rst_xxxxxxxx_t d
             where d.busi_date < v_busi_date
               and d.busi_date >= v_exemption_date
               and a.unique_id = d.unique_id)
       and not exists
     (select 1
              from amldata.t_white_list w
             where upper(w.function_id) = upper(v_op_object)
               and a.unique_id = w.white_remark
               and coalesce(w.valid_date, '88888888') > v_busi_date) --剔除白名单
     group by a.unique_id, a.organ_flag
    having sum(a.rmb_occur_balance) >= min(t.occur_balance_gate) and count(1) >= min(t.occur_times_gate);

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     8,
     'I',
     v_dml_count,
     '预警逻辑处理',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --结果表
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
     '删除结果表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_xxxxxxxx_t
    (busi_date,
     legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     remark, --能通过结果表的描述了解该功能的监控逻辑 此字段以上为结果表固定字段，此字段以下为监控涉及阈值，及阈值相关监控结果
     occur_balance,
     occur_balance_gate,
     occur_times,
     occur_times_gate,
     day_gate)
    select v_busi_date,
           a.legal_code,
           a.unique_id,
           b.branch_no,
           b.client_id,
           b.client_name,
           a.organ_flag,
           b.client_type,
           case
             when a.organ_flag = '0' then
              '自然人'
             else
              '非自然人'
           end || '客户：' || b.client_name || '，' || v_begin_date || '至' ||
           v_busi_date || '日，资金存取金额：' || a.occur_balance || '元，大于等于阈值：' ||
           a.occur_balance_gate || '元，存取次数：' || a.occur_times ||
           '次，大于等于阈值：' || a.occur_times_gate || '次，满足连续' || v_day_gate ||
           '个交易日存取总金额和存取次数超过阈值。' as remark,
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
     '插入预警结果表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --结果明细表
  v_begin_time := sysdate;
  delete from amldata.t_rst_xxxxxxxx_d_fundjour
   where monitor_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     11,
     'D',
     v_dml_count,
     '删除预警明细表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_xxxxxxxx_d_fundjour --明细表（资金类，实际不带_fundjour，以_d结尾）
    (total_pk_id,
     monitor_date,
     legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     fund_account,
     bank_account,
     bank_no,
     money_type,
     busi_date,
     occur_time,
     serial_no,
     occur_balance,
     rmb_occur_balance,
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
    select a.pk_id,
           v_busi_date as monitor_date, --监控日期
           b.legal_code,
           b.unique_id,
           b.branch_no,
           b.client_id,
           b.client_name,
           b.fund_account,
           c.bank_account,
           b.bank_no,
           b.money_type,
           b.busi_date,
           b.occur_time,
           b.serial_no,
           b.occur_balance,
           b.rmb_occur_balance,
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
      from amldata.tmp_rst_xxxxxxxx_fundjour b
     inner join amldata.t_rst_xxxxxxxx_t a
        on a.unique_id = b.unique_id
      left join sett.t_nor_bankaccount c --银行账户表
        on b.bank_no = c.bank_no --需注意现场hist.t_deliver表bank_no字段是否转入
       and b.fund_account = c.fund_account
       and b.money_type = c.money_type
     where a.busi_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     12,
     'I',
     v_dml_count,
     '插入预警明细表',
     (sysdate - v_begin_time)*24*60*60);

  commit;

  -------------------------------------------------------------
  o_return_code := 0;
  o_return_msg  := '执行成功';
  -- ============================================================================
  -- 错误处理部分
  -- ============================================================================

EXCEPTION
  --说明:统一写错误
  when OTHERS then
    o_return_code := SQLCODE;
    o_return_msg  := o_return_msg || SQLERRM;
    ROLLBACK;
    v_error_msg  := o_return_msg;
    v_error_code := o_return_code;
    wolf.p_error_log('admin', -- '操作人';
                     v_op_object, -- '操作对象';
                     v_error_code, --'错误代码';
                     v_error_msg, -- '错误信息';
                     '',
                     '',
                     v_error_msg, --返回信息
                     v_error_code --返回值 0 成功必须返回；-1 失败
                     );
end;
/
