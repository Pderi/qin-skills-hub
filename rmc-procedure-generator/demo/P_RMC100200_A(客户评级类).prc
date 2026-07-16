CREATE OR REPLACE PROCEDURE RMC.P_RMC100200_A(
    I_BUSI_DATE      IN VARCHAR2,
    I_RISK_RULE_ID   IN VARCHAR2,
    I_CLIENT_ID      IN VARCHAR2,
    I_RISK_SCORE     IN NUMBER,
    I_RISK_LEVEL     IN VARCHAR2,
    I_USER           IN VARCHAR2,
    O_RETURN_MSG     OUT VARCHAR2,
    O_RETURN_CODE    OUT INTEGER
) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            客户风险评分-新增评分记录
  --func_remark          RMC100200
  --create_date          20260424
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG    VARCHAR2(1000);
  V_ERROR_CODE   INTEGER;
  V_PK_ID        VARCHAR2(80);
  V_OLD_LEVEL    VARCHAR2(10);
  --#################################################################################
  --业务变量
  V_RULE_WEIGHT  NUMBER;
  V_FINAL_SCORE  NUMBER;
  --#################################################################################
BEGIN
  V_PK_ID := SYS_GUID();

  -- 校验评分规则是否存在
  SELECT COUNT(1)
    INTO V_ERROR_CODE
    FROM RMD.T_RMC_RISK_RULE
   WHERE PK_ID = I_RISK_RULE_ID;

  IF V_ERROR_CODE = 0 THEN
    V_ERROR_MSG := '评分规则不存在';
    RAISE GO_ERROR;
  END IF;

  -- 获取规则权重
  SELECT NVL(WEIGHT, 100) / 100
    INTO V_RULE_WEIGHT
    FROM RMD.T_RMC_RISK_RULE
   WHERE PK_ID = I_RISK_RULE_ID;

  -- 计算加权评分
  V_FINAL_SCORE := ROUND(I_RISK_SCORE * V_RULE_WEIGHT, 2);

  -- 获取当前评级（用于变更历史）
  BEGIN
    SELECT RISK_LEVEL
      INTO V_OLD_LEVEL
      FROM RMD.T_RMC_CLIENT_RATING
     WHERE CLIENT_ID = I_CLIENT_ID
       AND IS_CURRENT = '1'
       AND ROWNUM = 1;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      V_OLD_LEVEL := NULL;
  END;

  -- 插入评分记录
  INSERT INTO RMD.T_RMC_CLIENT_RATING
    (PK_ID,
     BUSI_DATE,
     CLIENT_ID,
     RISK_RULE_ID,
     RAW_SCORE,
     RULE_WEIGHT,
     FINAL_SCORE,
     RISK_LEVEL,
     IS_CURRENT,
     CREATE_USER,
     UPDATE_USER)
  VALUES
    (V_PK_ID,
     I_BUSI_DATE,
     I_CLIENT_ID,
     I_RISK_RULE_ID,
     I_RISK_SCORE,
     V_RULE_WEIGHT,
     V_FINAL_SCORE,
     I_RISK_LEVEL,
     '1',
     I_USER,
     I_USER);

  -- 如果存在旧评级，记录变更历史
  IF V_OLD_LEVEL IS NOT NULL AND V_OLD_LEVEL != I_RISK_LEVEL THEN
    INSERT INTO RMD.T_RMC_RATING_HISTORY
      (PK_ID, CLIENT_ID, OLD_LEVEL, NEW_LEVEL, CHANGE_DATE, CHANGE_USER, REMARK)
    VALUES
      (SYS_GUID(), I_CLIENT_ID, V_OLD_LEVEL, I_RISK_LEVEL, I_BUSI_DATE, I_USER, '系统自动评分');
  END IF;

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
