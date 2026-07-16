CREATE OR REPLACE PROCEDURE AMLCONFIG.P_MNT03120(I_BUSI_DATE   IN varchar2,
                                                      O_RETURN_MSG  OUT VARCHAR2,
                                                      O_RETURN_CODE OUT INTEGER) IS
  -------------------------------------------------------------------------------------
  -- copyright              wolf 1.0
  -- func_create_begin
  -- func_id：              MNT03120
  -- func_name：            分散转入、集中转出监控
  -- func_remark：          监控客户通过分散渠道转入资金后集中转出的可疑行为模式
  -- creater：              系统开发组
  -- create_date：          20240101
  -- module_id：            AML
  -- module_name：          反洗钱模块
  -- version：              AML-V10.0.0
  -- modify_remark：        20240101，开发组，初始版本按cursorrules规范开发
  -- func_create_end
  -------------------------------------------------------------------------------------
  --指标说明：
  --1.监控维度：客户/客户号
  --2.交易类型：银证转出/资金内转/客户
  --3.主体类型：个人客户/机构客户
  --4.不重复预警维度：客户号

  --==============================================================================
  --固定变量
  --==============================================================================
  v_op_object  VARCHAR2(50) DEFAULT 'MNT03120'; --功能对象标识
  v_error_msg  VARCHAR2(200); --错误信息
  v_error_code INTEGER;
  ---------------------------------------------------------------------------------------
  --业务变量
  v_busi_date      CHAR(8);
  v_us_rmb         NUMBER;
  v_hk_rmb         NUMBER;
  v_exemption_date CHAR(8); --豁免期日期
  v_begin_date     CHAR(8); --开始日期
  v_day_gate       CHAR(8); --天数阈值
  v_if_cancel      CHAR(1); --是否取销户客户号：0不取，1取
  v_if_trade       CHAR(1); --是否取一户通下所有正常客户（未销户），0不取，1取
  v_begin_time     DATE;
  v_dml_count      NUMBER;
  --=============================================================
  -- 业务参数变量
  --=============================================================
BEGIN

  o_return_code := 0;
  o_return_msg  := '开始执行';

  v_busi_date := i_busi_date; --统一规范格式，所有变量v_busi_date来进行i_busi_date赋值，并且统一用v_busi_date

  --汇率
  v_us_rmb := wolf.f_get_moneyrate(v_busi_date, '1', '0');
  v_hk_rmb := wolf.f_get_moneyrate(v_busi_date, '2', '0');

  --获取指标配置参数：  是否取一户通下所有正常客户（未销户），0不取，1取； 是否取销户客户号：0不取，1取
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
      o_return_msg  := '无法获取指标配置';
      RAISE;
  END;

  --获取开始日期(不按branch_no等级/营业部和organ_flag机构标志1048影响，按通用参数控制维度)
  select wolf.f_get_tradedate(v_busi_date,
                              1 - nvl(max(tc.threshold_value1), 10)),
         nvl(max(tc.threshold_value1), 10)
    into v_begin_date, v_day_gate
    from amlconfig.t_rst_threshold_common tc
   where upper(tc.function_id) = upper(v_op_object);

  --------------------------业务逻辑开始-----------------------------
  
  --第1步：清理临时表数据
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_mnt03120_fundjour;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     1,
     'D',
     v_dml_count,
     '删除资金流水临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第2步：抽取银证转出流水
  v_begin_time := sysdate;
  insert into amldata.tmp_rst_mnt03120_fundjour
    (legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     aml_flag,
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
           a.bank_account,
           a.bank_no,
           a.money_type,
           a.busi_date,
           a.occur_time,
           a.serial_no,
           a.occur_balance,
           abs(a.occur_balance) * --先取绝对值，避免负数时导致业务摘要判断方向
           decode(a.money_type, '1', v_us_rmb, '2', v_hk_rmb, 1) as rmb_occur_balance, --转换人民币，如汇率获取失败为空汇率，不转换应对人民币，累计处理后一并转换
           '银证转出' as busi_flag,
           '2' as group_type, --银证转出
           a.entrust_way,
           a.entrust_station,
           a.remark,
           a.ip,
           a.mac,
           a.mobile,
           a.imei,
           a.uuid,
           a.idfv
      from hist.t_banktransfer a
     inner join sett.t_cif_client_info c 
        on a.unique_id = c.unique_id
     inner join sett.t_pub_branch b 
        on a.branch_no = b.branch_no
     where a.busi_date = v_busi_date
       and a.trans_type = '2' --银证转出
       and a.occur_balance > 0;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     2,
     'I',
     v_dml_count,
     '抽取银证转出流水',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第3步：抽取资金内转流水
  v_begin_time := sysdate;
  insert into amldata.tmp_rst_mnt03120_fundjour
    (legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     organ_flag,
     client_type,
     aml_flag,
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
           '' as bank_account,
           '' as bank_no,
           a.money_type,
           a.busi_date,
           a.occur_time,
           a.serial_no,
           a.occur_balance,
           abs(a.occur_balance) * --先取绝对值，避免负数时导致业务摘要判断方向
           decode(a.money_type, '1', v_us_rmb, '2', v_hk_rmb, 1) as rmb_occur_balance, --转换人民币，如汇率获取失败为空汇率，不转换应对人民币，累计处理后一并转换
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
       and busi.group_type = '1' --资金内转业务摘要使用范围 未备注说明使用全业务
     where a.busi_date between v_begin_date and v_busi_date
       and a.occur_balance > 0; 

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     3,
     'I',
     v_dml_count,
     '抽取资金内转流水',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第4步：基于流水获取发生业务的客户号
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_mnt03120_client;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     4,
     'D',
     v_dml_count,
     '删除客户临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_mnt03120_client
    (unique_id, branch_no, client_id, client_name, client_type, organ_flag)
    select a.unique_id,
           a.branch_no,
           a.client_id,
           a.client_name,
           a.client_type,
           a.organ_flag
      from sett.t_nor_client a
     where exists (select 1 --是否取一户通下所有正常客户（未销户），0不取，1取
              from amldata.tmp_rst_mnt03120_fundjour b
             where (a.client_id = b.client_id and v_if_trade = '0')
                or (a.unique_id = b.unique_id and v_if_trade = '1'))
       and ((bitand(a.aml_flag, 1) = 1 and v_if_cancel = '0') or
           v_if_cancel = '1') --是否取销户客户：0不取，1取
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
     5,
     'I',
     v_dml_count,
     '获取客户信息',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第5步：取客户对应阈值
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_mnt03120_threshold;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     6,
     'D',
     v_dml_count,
     '删除客户阈值表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_mnt03120_threshold
    (unique_id, occur_balance_gate, occur_times_gate, ratio_lower_gate, ratio_upper_gate)
    select a.unique_id,
           min(t.threshold_value1) as occur_balance_gate,
           min(t.threshold_value2) as occur_times_gate,
           min(t.threshold_value3) as ratio_lower_gate,
           min(t.threshold_value4) as ratio_upper_gate
      from amldata.tmp_rst_mnt03120_client a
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
     7,
     'I',
     v_dml_count,
     '获取客户阈值',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第6步：业务逻辑计算（分散转入、集中转出监控逻辑）
  v_begin_time := sysdate;
  delete from amldata.tmp_rst_mnt03120_t;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     8,
     'D',
     v_dml_count,
     '删除汇总临时表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.tmp_rst_mnt03120_t
    (unique_id,
     organ_flag,
     out_balance,
     out_balance_gate,
     in_balance,
     in_acct_count,
     in_acct_count_gate,
     ratio_value,
     day_gate)
    select a.unique_id,
           a.organ_flag,
           sum(case when a.group_type = '2' then a.rmb_occur_balance else 0 end) as out_balance, --银证转出金额
           min(t.occur_balance_gate) as out_balance_gate,
           sum(case when a.group_type = '1' then a.rmb_occur_balance else 0 end) as in_balance, --资金内转金额
           count(distinct case when a.group_type = '1' then a.fund_account end) as in_acct_count, --分散转入账户数
           min(t.occur_times_gate) as in_acct_count_gate,
           round(sum(case when a.group_type = '2' then a.rmb_occur_balance else 0 end) / 
                 nullif(sum(case when a.group_type = '1' then a.rmb_occur_balance else 0 end), 0), 4) as ratio_value,
           v_day_gate
      from amldata.tmp_rst_mnt03120_fundjour a
     inner join amldata.tmp_rst_mnt03120_threshold t
        on a.unique_id = t.unique_id
     where not exists (select 1
              from amldata.t_rst_mnt03120_t d
             where d.busi_date < v_busi_date
               and d.busi_date >= v_exemption_date
               and a.unique_id = d.unique_id)
       and not exists
     (select 1
              from amldata.t_white_list w
             where upper(w.function_id) = upper(v_op_object)
               and a.unique_id = w.white_remark
               and coalesce(w.valid_date, '88888888') > v_busi_date) --排除白名单
     group by a.unique_id, a.organ_flag
    having sum(case when a.group_type = '2' then a.rmb_occur_balance else 0 end) >= min(t.occur_balance_gate) --条件1：银证转出金额大于阈值
       and count(distinct case when a.group_type = '1' then a.fund_account end) > min(t.occur_times_gate) --条件3：分散转入账户数大于阈值
       and sum(case when a.group_type = '1' then a.rmb_occur_balance else 0 end) > 0 --有分散转入
       and round(sum(case when a.group_type = '2' then a.rmb_occur_balance else 0 end) / 
                 nullif(sum(case when a.group_type = '1' then a.rmb_occur_balance else 0 end), 0), 4) between min(t.ratio_lower_gate) and max(t.ratio_upper_gate); --条件2：比例在合理范围

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     9,
     'I',
     v_dml_count,
     '业务逻辑计算',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第7步：生成汇总表
  v_begin_time := sysdate;
  delete amldata.t_rst_mnt03120_t t where t.busi_date = v_busi_date;
  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     10,
     'D',
     v_dml_count,
     '删除汇总表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_mnt03120_t
    (run_date,
     busi_date,
     pk_id,
     legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     monitor_date,
     out_amt,
     in_amt,
     in_acct_cnt,
     amt_ratio,
     threshold_amt,
     threshold_ratio_lower,
     threshold_ratio_upper,
     threshold_acct_cnt,
     remarks)
    select sysdate,
           v_busi_date,
           amldata.seq_mnt03120_pk.nextval,
           a.legal_code,
           a.unique_id,
           b.branch_no,
           b.client_id,
           b.client_name,
           v_busi_date,
           a.out_balance,
           a.in_balance,
           a.in_acct_count,
           a.ratio_value,
           a.out_balance_gate,
           t.ratio_lower_gate,
           t.ratio_upper_gate,
           a.in_acct_count_gate,
           case
             when a.organ_flag = '0' then
              '自然人'
             else
              '非自然人'
           end || '客户【' || b.client_name || '】在' || v_begin_date || '至' ||
           v_busi_date || '日，通过' || a.in_acct_count || '个账户分散转入' || round(a.in_balance/10000, 2) || 
           '万元，当日银证转出' || round(a.out_balance/10000, 2) || '万元，转出转入比例为' || a.ratio_value as remarks
      from amldata.tmp_rst_mnt03120_t a
     inner join amldata.tmp_rst_mnt03120_client b
        on a.unique_id = b.unique_id
     inner join amldata.tmp_rst_mnt03120_threshold t
        on a.unique_id = t.unique_id;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     11,
     'I',
     v_dml_count,
     '生成预警汇总表',
     (sysdate - v_begin_time)*24*60*60);
  commit;

  --第8步：生成明细表
  v_begin_time := sysdate;
  delete from amldata.t_rst_mnt03120_d
   where monitor_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     12,
     'D',
     v_dml_count,
     '删除预警明细表',
     (sysdate - v_begin_time)*24*60*60);
  commit;
  v_begin_time := sysdate;

  insert into amldata.t_rst_mnt03120_d
    (total_pk_id,
     monitor_date,
     legal_code,
     unique_id,
     branch_no,
     client_id,
     client_name,
     fundjour,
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
           case when b.group_type = '1' then 'IN' else 'OUT' end as fundjour,
           b.fund_account,
           b.bank_account,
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
      from amldata.tmp_rst_mnt03120_fundjour b
     inner join amldata.t_rst_mnt03120_t a
        on a.unique_id = b.unique_id
     where a.busi_date = v_busi_date;

  v_dml_count := sql%rowcount;
  insert into amldata.t_exec_log
    (object_name, exec_step, dml_type, dml_count, remark, cost_time)
  values
    (v_op_object,
     13,
     'I',
     v_dml_count,
     '生成预警明细表',
     (sysdate - v_begin_time)*24*60*60);

  commit;

  -------------------------------------------------------------
  o_return_code := 0;
  o_return_msg  := '执行成功';
  -- ============================================================================
  -- 异常处理段
  -- ============================================================================

EXCEPTION
  --说明:统一异常处理
  when OTHERS then
    o_return_code := SQLCODE;
    o_return_msg  := o_return_msg || SQLERRM;
    ROLLBACK;
    v_error_msg  := o_return_msg;
    v_error_code := o_return_code;
    wolf.p_error_log('admin', -- '用户名';
                     v_op_object, -- '功能对象';
                     v_error_code, --'错误代码';
                     v_error_msg, -- '错误信息';
                     '',
                     '',
                     v_error_msg, --错误信息
                     v_error_code --错误值 0 成功，其他返回；-1 失败
                     );
end;
/

-- 授权执行权限
-- GRANT EXECUTE ON P_MNT03120 TO aml_execute_role; 