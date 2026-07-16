CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_AFTER(
    I_BUSI_DATE    IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            <中文功能说明-批处理后置汇总>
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
  --业务变量
  V_TOTAL      NUMBER;
  --#################################################################################
BEGIN
  -- 后置汇总：按维度聚合写入汇总表
  INSERT INTO RMD.T_<SUMMARY_TABLE>
    (PK_ID, BUSI_DATE, <DIMENSION_COLUMNS>, TOTAL_COUNT, TOTAL_AMOUNT)
  SELECT SYS_GUID(),
         I_BUSI_DATE,
         t.<DIMENSION1>,
         COUNT(*) AS TOTAL_COUNT,
         ROUND(SUM(t.<AMOUNT_FIELD>), 2) AS TOTAL_AMOUNT
    FROM RMD.T_<DETAIL_TABLE> t
   WHERE t.BUSI_DATE = I_BUSI_DATE
   GROUP BY t.<DIMENSION1>;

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
