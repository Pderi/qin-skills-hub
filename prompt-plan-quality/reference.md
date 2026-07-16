# 工程流三规则 — 参考

## 包内必备

`SKILL.md`、`reference.md`、`templates/plan-*.mdc.template`（共 3 个）

## 落盘一览

- `.cursor/rules/prompt-optimization-first.mdc`  
- `.cursor/rules/plan-before-coding.mdc`  
- `.cursor/rules/quality-over-speed.mdc`  

## `alwaysApply` 过多时

三份默认真；若全仓规则叠加过多：保留核心，**将其余改为** `alwaysApply: false` 并写好 `description` 以便按需命中。

## 与另两枚 Skill

- `three-tier-memory`：文档层序  
- `error-log-workflow`：错误沉淀  

互不覆盖，常一起用；脚手架**无先后依赖**。

## 升级模板

改 `templates/*.template` 后重发包；已落地项目自行并线。
