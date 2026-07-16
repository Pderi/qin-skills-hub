CREATE OR REPLACE PROCEDURE RMC.P_RMC100200_Q(
    RT_CURSOR      OUT WOLF.TYPES.CURSORTYPE,
    I_BUSI_DATE    IN VARCHAR2,
    I_CLIENT_ID    IN VARCHAR2,
    I_CLIENT_NAME  IN VARCHAR2,
    I_RISK_LEVEL   IN VARCHAR2,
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
  --func_name            客户风险评分-分页查询
  --func_remark          RMC100200
  --create_date          20260424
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
      FROM RMD.T_RMC_CLIENT_RATING t
     WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE)
       AND (I_CLIENT_ID IS NULL OR t.CLIENT_ID = I_CLIENT_ID)
       AND (I_RISK_LEVEL IS NULL OR t.RISK_LEVEL = I_RISK_LEVEL);
  END IF;

  OPEN RT_CURSOR FOR
    SELECT *
      FROM (SELECT t.PK_ID,                                -- 主键
                   t.BUSI_DATE,                             -- 业务日期
                   t.CLIENT_ID,                             -- 客户编号
                   c.CLIENT_NAME,                           -- 客户名称
                   t.RAW_SCORE,                             -- 原始评分
                   t.RULE_WEIGHT * 100 AS RULE_WEIGHT_PCT,  -- 规则权重(%)
                   t.FINAL_SCORE,                           -- 加权评分
                   t.RISK_LEVEL,                            -- 风险等级
                   ROWNUM AS RN
              FROM RMD.T_RMC_CLIENT_RATING t
              LEFT JOIN RMD.T_CLIENT_INFO c
                ON t.CLIENT_ID = c.CLIENT_ID
             WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE)
               AND (I_CLIENT_ID IS NULL OR t.CLIENT_ID = I_CLIENT_ID)
               AND (I_RISK_LEVEL IS NULL OR t.RISK_LEVEL = I_RISK_LEVEL)
               AND (I_CLIENT_NAME IS NULL OR c.CLIENT_NAME LIKE '%' || I_CLIENT_NAME || '%')
             ORDER BY t.FINAL_SCORE DESC)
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
