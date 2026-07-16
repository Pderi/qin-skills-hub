---
name: error-log-workflow
description: Scaffolds repo-root error.md and an error-only Cursor rule with read-before-write. Triggers: 纠错日志, error.md, 防复发, 错误复盘, 初始化 error, error scaffold, incident log, lessons learned.
---

# 纠错日志（可复用 + 脚手架）

**做什么**：根目录 `error.md` + `error-log-workflow.mdc`；规则**不**要求读 `memory.md`（与 `three-tier-memory` 正交，可同装）。

| 项 | 约定 |
|----|--------|
| 文件 | 根 `error.md`（可改名，见 [reference.md](reference.md)） |
| 结构 | 多轮「本轮记录」，**最新在上** |
| 每轮四段 | 错误现象 → 根因 → 修复动作 → 防复发规则 |

## 一句话触发（给用户复制）

`请在本仓库执行纠错日志（error-log-workflow）脚手架。`

只问怎么写、不要落盘 → 只解释结构，不建文件。

## 脚手架步骤（Agent）

0. 根目录：用户指定优先，否则工作区根。  
1. 建 `.cursor/rules/`（若缺）。勿把本 Skill 的 `templates/` 当业务资源拷进库。  
2. `error.md`：用 `templates/error.md.template` 写根目录。已存在**禁止整文件覆盖**；可选在**说明块之下、旧记录之上**插一轮新日期的空壳。  
3. 规则：将 `error-log-workflow.mdc.template` 存为 `.cursor/rules/error-log-workflow.mdc`（去 `.template`）。已存在 → 不覆盖，问替换/改名/合并。  
4. 收尾：列路径；说明 `alwaysApply: true`；无新错也可记「本轮无新增」以保结构。

## 日常（规则强化后）

**前**：读顶部最近几轮，抓禁忌与防复发。  
**后**：有新问题则顶部新增一轮四段；无则简短带过一栏。

## 分发与安装

整包 `error-log-workflow/` 到 `<repo>/.cursor/skills/` 或 `~/.cursor/skills/`，**Attach** 后说上面口令或「执行纠错日志脚手架」。

## 统一冲突策略

不静默覆盖；先说明，再 跳过 / 改名 / 合并。与另两枚 Skill 同约定。
