# 三层记忆 — 参考

## 包内必备

`SKILL.md`、`reference.md`、`templates/memory.md.template`、`docs-README.md.template`、`three-tier-memory-workflow.mdc.template`  

`templates` 不提交到业务库；只由 Agent 读入后写目标路径。

## 默认落盘

| 产物 | 路径 |
|------|------|
| 热 | `<repo>/memory.md` |
| 温入口 | `<repo>/docs/README.md` |
| 规则 | `<repo>/.cursor/rules/three-tier-memory-workflow.mdc` |

## 改路径

热/温若改名，须同步改 `.mdc` 内路径字符串，并在热头注明真实路径。Monorepo：热里按包建索引，冷仍指各包代码。

## 与合并规则

若仓内已有「记忆+纠错」合条 `.mdc`，新条可与旧条并存；**重复指令**时合并为一条或关其一的 `alwaysApply`。

## 配套

- `error-log-workflow` — `error.md` 与纠错规则  
- `prompt-plan-quality` — 简报 / 方案 / 质量 三规则

模板改过后重新发包；已落地仓自行 diff 合并。
