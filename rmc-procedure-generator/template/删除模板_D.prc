CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_D(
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
  --func_name            <中文功能说明-删除>
  --func_remark          RMCXXXXXX
  --create_date          YYYYMMDD
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
BEGIN
  DELETE FROM RMD.T_<TABLE_NAME>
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
