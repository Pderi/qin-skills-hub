CREATE OR REPLACE PROCEDURE RMC.P_RMC100300_BEFORE(
    I_BUSI_DATE    IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            交易监控-批处理前置清理
  --func_remark          RMC100300
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
BEGIN
  -- 清理当日监控结果
  DELETE FROM RMD.T_RMC_MONITOR_RESULT WHERE BUSI_DATE = I_BUSI_DATE;
  DELETE FROM RMD.T_RMC_MONITOR_DETAIL WHERE BUSI_DATE = I_BUSI_DATE;

  O_RETURN_CODE := 0;
  O_RETURN_MSG  := '执行成功';
  COMMIT;
EXCEPTION
  WHEN GO_ERROR THEN
    V_ERROR_CODE  := -1;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
  WHEN OTHERS THEN
    V_ERROR_CODE  := SQLCODE;
    V_ERROR_MSG   := SQLERRM;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
END;
/

CREATE OR REPLACE PROCEDURE RMC.P_RMC100300_AFTER(
    I_BUSI_DATE    IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            交易监控-批处理后置汇总
  --func_remark          RMC100300
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
BEGIN
  -- 按客户汇总监控命中情况
  INSERT INTO RMD.T_RMC_MONITOR_SUMMARY
    (PK_ID, BUSI_DATE, CLIENT_ID, CLIENT_NAME, HIT_COUNT, TOTAL_AMOUNT, MAX_AMOUNT)
  SELECT SYS_GUID(),
         t.BUSI_DATE,
         t.CLIENT_ID,
         t.CLIENT_NAME,
         COUNT(*) AS HIT_COUNT,
         ROUND(SUM(t.TRADE_AMOUNT), 2) AS TOTAL_AMOUNT,
         ROUND(MAX(t.TRADE_AMOUNT), 2) AS MAX_AMOUNT
    FROM RMD.T_RMC_MONITOR_DETAIL t
   WHERE t.BUSI_DATE = I_BUSI_DATE
   GROUP BY t.BUSI_DATE, t.CLIENT_ID, t.CLIENT_NAME;

  O_RETURN_CODE := 0;
  O_RETURN_MSG  := '执行成功';
  COMMIT;
EXCEPTION
  WHEN GO_ERROR THEN
    V_ERROR_CODE  := -1;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
  WHEN OTHERS THEN
    V_ERROR_CODE  := SQLCODE;
    V_ERROR_MSG   := SQLERRM;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
END;
/
