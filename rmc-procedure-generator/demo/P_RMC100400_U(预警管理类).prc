CREATE OR REPLACE PROCEDURE RMC.P_RMC100400_U(
    I_PK_ID         IN VARCHAR2,
    I_BUSI_DATE     IN VARCHAR2,
    I_HANDLE_STATUS IN VARCHAR2,
    I_HANDLE_REMARK IN VARCHAR2,
    I_USER          IN VARCHAR2,
    O_RETURN_MSG    OUT VARCHAR2,
    O_RETURN_CODE   OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            风险预警-预警处置
  --func_remark          RMC100400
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
  V_OLD_STATUS   VARCHAR2(20);
  --#################################################################################
BEGIN
  -- 校验预警记录是否存在
  SELECT COUNT(1)
    INTO V_COUNT
    FROM RMD.T_RMC_ALERT
   WHERE PK_ID = I_PK_ID;

  IF V_COUNT = 0 THEN
    V_ERROR_MSG := '预警记录不存在';
    RAISE GO_ERROR;
  END IF;

  -- 获取当前状态
  SELECT HANDLE_STATUS
    INTO V_OLD_STATUS
    FROM RMD.T_RMC_ALERT
   WHERE PK_ID = I_PK_ID;

  -- 状态校验：已关闭的预警不可再处置
  IF V_OLD_STATUS = 'CLOSED' THEN
    V_ERROR_MSG := '预警已关闭，不可再次处置';
    RAISE GO_ERROR;
  END IF;

  -- 状态校验：待分派状态只允许分派
  IF V_OLD_STATUS = 'PENDING' AND I_HANDLE_STATUS NOT IN ('DISPATCHED', 'CLOSED') THEN
    V_ERROR_MSG := '待分派预警只能执行分派或关闭操作';
    RAISE GO_ERROR;
  END IF;

  -- 更新预警状态
  UPDATE RMD.T_RMC_ALERT
     SET HANDLE_STATUS = I_HANDLE_STATUS,
         HANDLE_USER   = I_USER,
         HANDLE_DATE   = SYSDATE,
         HANDLE_REMARK = I_HANDLE_REMARK,
         UPDATE_USER   = I_USER,
         UPDATE_TIME   = SYSDATE
   WHERE PK_ID = I_PK_ID;

  -- 记录操作日志
  INSERT INTO RMD.T_RMC_ALERT_LOG
    (PK_ID, ALERT_PK_ID, ACTION_TYPE, ACTION_USER, ACTION_TIME, ACTION_REMARK, OLD_STATUS, NEW_STATUS)
  VALUES
    (SYS_GUID(), I_PK_ID, I_HANDLE_STATUS, I_USER, SYSDATE, I_HANDLE_REMARK, V_OLD_STATUS, I_HANDLE_STATUS);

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
