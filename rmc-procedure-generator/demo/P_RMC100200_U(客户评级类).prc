CREATE OR REPLACE PROCEDURE RMC.P_RMC100200_U(
    I_PK_ID        IN VARCHAR2,
    I_BUSI_DATE    IN VARCHAR2,
    I_RISK_LEVEL   IN VARCHAR2,
    I_ADJUST_REASON VARCHAR2(500),
    I_USER         IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            客户风险评分-评级调整
  --func_remark          RMC100200
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG    VARCHAR2(1000);
  V_ERROR_CODE   INTEGER;
  V_COUNT        INTEGER;
  --#################################################################################
  --业务变量
  V_OLD_LEVEL    VARCHAR2(10);
  --#################################################################################
BEGIN
  -- 校验记录是否存在
  SELECT COUNT(1)
    INTO V_COUNT
    FROM RMD.T_RMC_CLIENT_RATING
   WHERE PK_ID = I_PK_ID;

  IF V_COUNT = 0 THEN
    V_ERROR_MSG := '评级记录不存在';
    RAISE GO_ERROR;
  END IF;

  -- 获取变更前等级
  SELECT RISK_LEVEL
    INTO V_OLD_LEVEL
    FROM RMD.T_RMC_CLIENT_RATING
   WHERE PK_ID = I_PK_ID;

  -- 更新评级
  UPDATE RMD.T_RMC_CLIENT_RATING
     SET RISK_LEVEL   = I_RISK_LEVEL,
         HANDLE_REMARK = I_ADJUST_REASON,
         UPDATE_USER  = I_USER,
         UPDATE_TIME  = SYSDATE
   WHERE PK_ID = I_PK_ID;

  -- 记录变更历史
  IF V_OLD_LEVEL != I_RISK_LEVEL THEN
    INSERT INTO RMD.T_RMC_RATING_HISTORY
      (PK_ID, CLIENT_ID, OLD_LEVEL, NEW_LEVEL, CHANGE_DATE, CHANGE_USER, CHANGE_TYPE, REMARK)
    SELECT SYS_GUID(), CLIENT_ID, V_OLD_LEVEL, I_RISK_LEVEL, I_BUSI_DATE, I_USER, 'MANUAL', I_ADJUST_REASON
      FROM RMD.T_RMC_CLIENT_RATING
     WHERE PK_ID = I_PK_ID;
  END IF;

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
