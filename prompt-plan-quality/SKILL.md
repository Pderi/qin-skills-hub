---
name: prompt-plan-quality
description: Scaffolds three Cursor rules: prompt optimization first, plan before coding (confirm before code), quality over speed. Triggers: 执行简报, 先方案后编码, 质量优先, 提示词优化, engineering rules bundle, process gates.
---

# 工程流三规则（可复用 + 脚手架）

**做什么**：一次落盘 3 个 `.mdc`（`templates/*.mdc.template` → 去后缀写入 `.cursor/rules/`）。**不**创建 `memory.md` 或 `error.md`。

| 落盘文件 | 作用（记忆口诀） |
|----------|-----------------|
| `prompt-optimization-first.mdc` | 先**简报**后动手 |
| `plan-before-coding.mdc` | 先**方案**后改码且须确认 |
| `quality-over-speed.mdc` | **质量**与拆分、自检 |

执行顺序上 Agent 宜：**简报 → 方案 → 实现时对照质量**（与落盘顺序无关，与思考顺序一致即可）。

## 一句话触发（给用户复制）

`请在本仓库执行工程流三规则（prompt-plan-quality）脚手架。`

只问三条规定含义、不要文件 → 解释即可，不复制模板。

## 脚手架步骤（Agent）

0. 根目录：用户指定优先，否则工作区根。  
1. 建 `.cursor/rules/`（若缺）。勿提交 Skill 内 `templates/` 到业务仓。  
2. 逐条写入（**逐字**复制模板正文与 frontmatter，仅去掉源文件名 `.template` 后缀）：

| 包内模板 | 目标 |
|----------|------|
| `templates/plan-before-coding.mdc.template` | `.cursor/rules/plan-before-coding.mdc` |
| `templates/prompt-optimization-first.mdc.template` | `.cursor/rules/prompt-optimization-first.mdc` |
| `templates/quality-over-speed.mdc.template` | `.cursor/rules/quality-over-speed.mdc` |

3. 任一路径已存在 → **不覆盖**；问替换、改名或合并。  
4. 收尾：列 3 条路径；三份默认 `alwaysApply: true`；若与仓内他则重复，提醒团队关一条或改 `alwaysApply: false`（见 [reference.md](reference.md)）。

## 与其他 Skill

与 `three-tier-memory`、`error-log-workflow` 正交，常一起装；依赖关系：无，脚手架顺序任意。

## 分发与安装

整包 `prompt-plan-quality/` 到 `<repo>/.cursor/skills/` 或 `~/.cursor/skills/`，**Attach** 后说上面口令。

## 统一冲突策略

不静默覆盖；先说明，再 跳过 / 改名 / 合并。与另两枚 Skill 同约定。
