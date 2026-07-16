CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_A(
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
  --func_name            <中文功能说明-新增>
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
  V_PK_ID      VARCHAR2(80);
  --#################################################################################
  --业务变量
  --#################################################################################
BEGIN
  V_PK_ID := SYS_GUID();

  INSERT INTO RMD.T_<TABLE_NAME>
    (PK_ID,
     BUSI_DATE,
     <FIELD1>,
     <FIELD2>,
     CREATE_USER,
     UPDATE_USER)
  VALUES
    (V_PK_ID,
     I_BUSI_DATE,
     I_<FIELD1>,
     I_<FIELD2>,
     I_USER,
     I_USER);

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
