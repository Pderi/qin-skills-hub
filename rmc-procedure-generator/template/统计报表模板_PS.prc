CREATE OR REPLACE PROCEDURE RMC.PS_RMCXXXXXX(
    I_BUSI_DATE    IN VARCHAR2,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            <中文功能说明-统计报表>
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
  V_START_DATE VARCHAR2(8);
  V_END_DATE   VARCHAR2(8);
  V_TOTAL      NUMBER;
  --#################################################################################
BEGIN
  -- 1. 计算统计时间区间
  V_START_DATE := TO_CHAR(TRUNC(TO_DATE(I_BUSI_DATE, 'YYYYMMDD'), 'MM'), 'YYYYMMDD');
  V_END_DATE   := TO_CHAR(LAST_DAY(TO_DATE(I_BUSI_DATE, 'YYYYMMDD')), 'YYYYMMDD');

  -- 2. 清理当日统计结果
  DELETE FROM RMD.T_RMC_STATS_XXX WHERE BUSI_DATE = I_BUSI_DATE;

  -- 3. 按维度聚合统计
  INSERT INTO RMD.T_RMC_STATS_XXX
    (PK_ID, BUSI_DATE, STAT_DATE_START, STAT_DATE_END,
     DIMENSION1, TOTAL_COUNT, TOTAL_AMOUNT, RATE)
  SELECT SYS_GUID(),
         I_BUSI_DATE,
         V_START_DATE,
         V_END_DATE,
         t.<DIMENSION>,                                          -- <维度名称>
         COUNT(*) AS TOTAL_COUNT,                                 -- 总数
         ROUND(SUM(AMOUNT), 2) AS TOTAL_AMOUNT,                   -- 总金额
         ROUND(COUNT(*) * 100.0 / NULLIF(
           (SELECT COUNT(*) FROM RMD.T_SOURCE
             WHERE BUSI_DATE BETWEEN V_START_DATE AND V_END_DATE), 0
         ), 2) AS RATE                                           -- 占比（百分率）
    FROM RMD.T_SOURCE_DATA t
   WHERE t.BUSI_DATE BETWEEN V_START_DATE AND V_END_DATE
   GROUP BY t.<DIMENSION>;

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
