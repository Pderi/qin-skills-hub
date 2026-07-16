---
name: three-tier-memory
description: Scaffolds hot memory.md, warm docs/, and a three-tier Cursor rule; defines read hot-warm-cold order. Triggers: layered memory, memory.md, docs index, 热温冷, 初始化三层记忆, scaffold three-tier memory, repo context bootstrap.
---

# 三层记忆（可复用 + 脚手架）

**做什么**：约定热 `memory.md` / 温 `docs/` / 冷「源码与配置」；脚手架在目标仓库存默认文件 + `three-tier-memory-workflow.mdc`。  
**不做什么**：不含 `error.md`、进度文件；与 `error-log-workflow`、`prompt-plan-quality` 可叠装，见 [reference.md](reference.md)。

| 层 | 默认 | 读法 |
|----|------|------|
| 热 | 根目录 `memory.md` | 先读：索引、阶段、下一步、近期变更 |
| 温 | `docs/` | 按任务只打开相关少数文件 |
| 冷 | 全仓业务代码与配置 | 以代码为准；文码冲突时信代码 |

## 一句话触发（给用户复制）

`请在本仓库执行三层记忆（three-tier-memory）脚手架。`

只咨询概念、明确要求**不落盘**时 → 只讲分层，不建文件。

## 脚手架步骤（Agent）

0. 根目录：用户指定优先，否则用工作区根。  
1. 建目录：缺则建 `docs/`、`.cursor/rules/`。勿把本 Skill 的 `templates/` 复制进业务仓。  
2. `memory.md`：用 `templates/memory.md.template` 全文写入根目录。已存在则**禁止整文件覆盖** → 说明冲突；可选只合并缺省小节。  
3. `docs/README.md`：仅当不存在时，用 `docs-README.md.template` 写入。  
4. 规则：将 `three-tier-memory-workflow.mdc.template` 存为 `.cursor/rules/three-tier-memory-workflow.mdc`（去掉 `.template`）。已存在则**不覆盖** → 问替换、改名或合并。  
5. 收尾：列已建/已跳过；提醒保存规则后生效；建议改掉占位文案。

## 日常任务（无脚手架）

**前**读 `memory.md` → 按需读 `docs/` → 需要时看代码。  
**后**短更新 `memory.md`；长文进 `docs/` 并回写索引。

## 分发与安装

整包复制 `three-tier-memory/`（含 `SKILL.md`、`reference.md`、`templates/`）到 `<repo>/.cursor/skills/three-tier-memory/` 或 `~/.cursor/skills/three-tier-memory/`，**Attach** 后执行上面口令或本节前「一句话触发」。

## 统一冲突策略（本系列三枚 Skill 相同）

- 已存在且内容可能丢：**不静默覆盖**  
- 先说明冲突，再选：跳过 / 重命名 / 合并段落或正文
