CREATE OR REPLACE PROCEDURE RMC.P_RMC100200_D(
    I_PK_ID        IN VARCHAR2,
    I_BUSI_DATE    IN VARCHAR2,
    I_USER         IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            客户风险评分-删除评分记录
  --func_remark          RMC100200
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
  V_COUNT      INTEGER;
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

  -- 物理删除
  DELETE FROM RMD.T_RMC_CLIENT_RATING
   WHERE PK_ID = I_PK_ID;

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
