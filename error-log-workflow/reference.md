# 纠错日志 — 参考

## 包内必备

`SKILL.md`、`reference.md`、`templates/error.md.template`、`error-log-workflow.mdc.template`

业务仓通常只版本化：生成的 `error.md`、`.cursor/rules/error-log-workflow.mdc`（Skill 目录取决于是否随仓分发）。

## 默认落盘

| 产物 | 路径 |
|------|------|
| 日志 | `<repo>/error.md` |
| 规则 | `<repo>/.cursor/rules/error-log-workflow.mdc` |

## 改 `error.md` 路径

改落盘名后，**同步**改 `.mdc` 中所有 `error.md` 出现处。

## 与合并规则

合条里若已含 `memory.md`+`error.md`：本 Skill 提供**仅 error** 规则，便于拆卖；要一条搞定则手工并条去重。

## 配套

- `three-tier-memory` — 热温冷 + `memory.md` + `docs`  
- `prompt-plan-quality` — 三工程流规则

模板升版后重新发包；已落地仓自行合并。
