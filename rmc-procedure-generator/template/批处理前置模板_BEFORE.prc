CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_BEFORE(
    I_BUSI_DATE    IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            <中文功能说明-批处理前置清理>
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
  --#################################################################################
BEGIN
  -- 清理当日中间表/结果数据
  DELETE FROM RMD.T_<RESULT_TABLE> WHERE BUSI_DATE = I_BUSI_DATE;
  DELETE FROM RMD.T_<DETAIL_TABLE> WHERE BUSI_DATE = I_BUSI_DATE;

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
