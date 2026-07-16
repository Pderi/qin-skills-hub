CREATE OR REPLACE PROCEDURE RMC.PS_RMC100500(
    I_BUSI_DATE    IN VARCHAR2,
    I_STAT_TYPE    IN VARCHAR2 DEFAULT 'MONTHLY',
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            风险指标月度统计
  --func_remark          RMC100500
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG    VARCHAR2(1000);
  V_ERROR_CODE   INTEGER;
  --#################################################################################
  --业务变量
  V_START_DATE   VARCHAR2(8);
  V_END_DATE     VARCHAR2(8);
  V_LAST_START   VARCHAR2(8);
  V_LAST_END     VARCHAR2(8);
  V_TOTAL        NUMBER;
  --#################################################################################
BEGIN
  -- 1. 计算统计时间区间
  IF I_STAT_TYPE = 'DAILY' THEN
    V_START_DATE := I_BUSI_DATE;
    V_END_DATE   := I_BUSI_DATE;
  ELSIF I_STAT_TYPE = 'MONTHLY' THEN
    V_START_DATE := TO_CHAR(TRUNC(TO_DATE(I_BUSI_DATE, 'YYYYMMDD'), 'MM'), 'YYYYMMDD');
    V_END_DATE   := TO_CHAR(LAST_DAY(TO_DATE(I_BUSI_DATE, 'YYYYMMDD')), 'YYYYMMDD');
  ELSIF I_STAT_TYPE = 'QUARTERLY' THEN
    V_START_DATE := TO_CHAR(TRUNC(TO_DATE(I_BUSI_DATE, 'YYYYMMDD'), 'Q'), 'YYYYMMDD');
    V_END_DATE   := TO_CHAR(LAST_DAY(ADD_MONTHS(TRUNC(TO_DATE(I_BUSI_DATE, 'YYYYMMDD'), 'Q'), 2)), 'YYYYMMDD');
  ELSE
    V_ERROR_MSG := '不支持的统计类型: ' || I_STAT_TYPE;
    RAISE GO_ERROR;
  END IF;

  -- 2. 清理当日统计结果
  DELETE FROM RMD.T_RMC_STATS_RISK
   WHERE BUSI_DATE = I_BUSI_DATE
     AND STAT_TYPE = I_STAT_TYPE;

  -- 3. 获取总量（用于计算占比）
  SELECT COUNT(*)
    INTO V_TOTAL
    FROM RMD.T_RMC_CLIENT_RATING
   WHERE BUSI_DATE BETWEEN V_START_DATE AND V_END_DATE;

  -- 4. 按风险等级聚合统计
  INSERT INTO RMD.T_RMC_STATS_RISK
    (PK_ID, BUSI_DATE, STAT_DATE_START, STAT_DATE_END, STAT_TYPE,
     DIMENSION1, TOTAL_COUNT, TOTAL_AMOUNT, RATE, AVG_AMOUNT)
  SELECT SYS_GUID(),
         I_BUSI_DATE,
         V_START_DATE,
         V_END_DATE,
         I_STAT_TYPE,
         t.RISK_LEVEL,                                               -- 风险等级
         COUNT(*) AS TOTAL_COUNT,                                     -- 客户数
         0 AS TOTAL_AMOUNT,                                           -- 无金额维度
         ROUND(COUNT(*) / NULLIF(V_TOTAL, 0), 4) AS RATE,            -- 占比(小数)
         0 AS AVG_AMOUNT                                              -- 无金额维度
    FROM RMD.T_RMC_CLIENT_RATING t
   WHERE t.BUSI_DATE BETWEEN V_START_DATE AND V_END_DATE
     AND t.IS_CURRENT = '1'
   GROUP BY t.RISK_LEVEL;

  -- 5. 按客户类型聚合统计
  INSERT INTO RMD.T_RMC_STATS_RISK
    (PK_ID, BUSI_DATE, STAT_DATE_START, STAT_DATE_END, STAT_TYPE,
     DIMENSION1, DIMENSION2, TOTAL_COUNT, TOTAL_AMOUNT, RATE, AVG_AMOUNT)
  SELECT SYS_GUID(),
         I_BUSI_DATE,
         V_START_DATE,
         V_END_DATE,
         I_STAT_TYPE,
         t.RISK_LEVEL,                                               -- 风险等级
         c.CLIENT_TYPE,                                              -- 客户类型
         COUNT(*) AS TOTAL_COUNT,
         0 AS TOTAL_AMOUNT,
         ROUND(COUNT(*) / NULLIF(V_TOTAL, 0), 4) AS RATE,
         0 AS AVG_AMOUNT
    FROM RMD.T_RMC_CLIENT_RATING t
    LEFT JOIN RMD.T_CLIENT_INFO c
      ON t.CLIENT_ID = c.CLIENT_ID
   WHERE t.BUSI_DATE BETWEEN V_START_DATE AND V_END_DATE
     AND t.IS_CURRENT = '1'
   GROUP BY t.RISK_LEVEL, c.CLIENT_TYPE;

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
