CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_Q(
    RT_CURSOR      OUT WOLF.TYPES.CURSORTYPE,
    I_BUSI_DATE    IN VARCHAR2,
    I_<FILTER1>    IN VARCHAR2,
    I_PAGE_NUM     IN NUMBER   DEFAULT 0,
    I_PAGE_SIZE    IN NUMBER   DEFAULT 0,
    O_TOTAL_COUNT  OUT INTEGER,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            <中文功能说明-查询>
  --func_remark          RMCXXXXXX
  --create_date          YYYYMMDD
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
BEGIN
  IF I_PAGE_NUM < 1 THEN
    SELECT COUNT(1)
      INTO O_TOTAL_COUNT
      FROM RMD.T_<TABLE_NAME> t
     WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE)
       AND (I_<FILTER1> IS NULL OR t.<FIELD> = I_<FILTER1>);
  END IF;

  OPEN RT_CURSOR FOR
    SELECT *
      FROM (SELECT t.PK_ID,                                -- 主键
                   t.BUSI_DATE,                             -- 业务日期
                   t.<FIELD1>,                              -- <中文注释>
                   t.<FIELD2>,                              -- <中文注释>
                   ROWNUM AS RN
              FROM RMD.T_<TABLE_NAME> t
             WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE)
               AND (I_<FILTER1> IS NULL OR t.<FIELD> = I_<FILTER1>)
             ORDER BY t.BUSI_DATE DESC)
     WHERE (I_PAGE_SIZE = 0 OR
           (RN > I_PAGE_NUM AND RN <= I_PAGE_NUM + I_PAGE_SIZE));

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
