<div align="left">

![维护团队](https://img.shields.io/badge/维护团队-合规管理产品部%2F用户体验组-B09A6F?style=for-the-badge&logo=gitbook&logoColor=B09A6F&labelColor=0C1929&borderRadius=12)

</div>

# react-to-vue3

## 概述

将 **React 业务项目** 在 Agent 协作下系统迁移为符合团队规范的 **Vue3 + Vite** 工程。你在对话中输入 **`/react-to-vue3`** 并提供源/目标路径，Agent 对照 React 源码手写 Vue、产出阶段报告；每个阶段结束时请你确认，进度保存在目标项目的 **`proj-context/`**，可随时续作。

**全流程 9 步**：工程初始化 → 源项目分析 → 分批转换 → UI 对齐 → 修复 → 组装 → 验证 → 交付 → `migration-summary`

## 适用场景

- **React 项目 → Vue3**：有完整 React 对照，希望页面看起来、用起来尽量像原站
- **分批迁移、可验收**：项目较大，需要分阶段 review，而不是一次改完全站
- **信创 / 技术栈替换**：团队规范下的前端迁移，需保留路由、交互与 UI 基线
- **跨对话续作**：迁移周期较长，换对话后从 `proj-context/` 断点继续

---

## 快速开始

### 1. 安装 Skill 包

将 `react-to-vue3` 目录复制到项目的 skills 目录（Cursor 示例：`.cursor/skills/react-to-vue3/`）。

### 2. 首次开跑

在 Agent 对话中输入：

```text
/react-to-vue3
源react代码位置：D:\work\react-app
转换后的vue3代码位置：D:\work\vue-app
```

Agent 会自动初始化迁移状态，从 **init** 阶段开始。你只需提供路径，**不必**自己跑 CLI 或维护状态文件。

### 3. 按阶段推进

迁移分九个阶段顺序执行，每阶段结束 Agent 会给出验证摘要（结论、报告路径、阻断项）。看摘要后回复即可。

> **提醒**：同一对话内**每次回复**都请带上 **`/react-to-vue3`**（与「确认」等文字一起发送），避免 Agent 丢失 Skill 上下文。

| 阶段 | 你做什么 |
|------|----------|
| init / analyze / fix / assemble / verify / deliver | 没问题 → **「确认」**；有问题 → **「有问题：…」** |
| convert | 先 **「确认 batch 计划」**；每批完成后 **「继续下一批 convert」** 或 **「重做 batch-XX」** |
| ui-parity | 默认自动逐页推进，无需每页回复；发现差异再反馈（见下表） |

摘要示例：

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 analyze — 验证摘要
- 结论：通过
- 报告：proj-context/analyze/validation-report-analyze.md
- 阻断项：无
⏸️ 请确认是否进入下一阶段（analyze → convert）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### 4. 怎么验证（人工验收要点）

你**不需要**自己跑验证脚本，也**不必**读完所有 `proj-context` 文件。每个阶段结束时，按下面顺序做人工验收即可。

**验收三步（每阶段重复）：**

1. **看 Agent 摘要** — 重点看 **结论**、**阻断项**、**报告路径**；有阻断项时不要回复「确认」
2. **打开当阶段验证报告** — 路径形如 `proj-context/{阶段}/validation-report-*.md`（Agent 会在摘要里给出完整路径）
3. **按需抽检** — 报告通过且你无异议 → 回复「确认」；有问题 → 说明具体现象或要求返工

**各阶段建议人工关注的文件：**

| 阶段 | 优先看什么 | 你要核对什么 |
|------|------------|--------------|
| **init** | `init/validation-report-init.md` | 目标 Vue 工程能否 `build`；骨架目录是否符合预期 |
| **analyze** | `analyze/validation-report-analyze.md`、`analyze/migrate-task.md`、`analyze/KSP_PATH_MATRIX.md` | 要迁哪些页面/路由是否齐全；React→Vue 路径对照是否合理 |
| **convert** | `convert/validation-report-convert.md`、`convert/CONVERT_BATCH_PLAN.md`、`convert/CONVERT_BATCH_PROGRESS.md` | 当前批是否完成；摘要里有没有未闭合的 batch 或阻断项 |
| **ui-parity** | `ui-parity/validation-report-ui-parity.md`、`ui-parity/UI_PARITY_PROGRESS.md`（若有） | 默认 Agent 自证逐页推进；你主要抽检页面样式、按钮、弹窗是否与 React 一致 |
| **fix** | `fix/validation-report-fix.md`、`fix/manual-fix-list.md` | 重点看 `manual-fix-list.md` 里是否还有 🔴 阻断项 |
| **assemble** | `assemble/validation-report-assemble.md` | 路由、菜单、接口是否接好；点菜单不应报「找不到页面」 |
| **verify / deliver** | `verify/validation-report-verify.md`、根目录 **`migration-summary.md`** | 全项目终验是否通过；交付总结是否已生成 |

**断点与进度（续作时看一眼）：**

```text
{目标项目}/proj-context/
├── .migration-state.json      ← 当前在哪个阶段（只读，勿手改）
├── analyze/ convert/ ui-parity/ ...   ← 各阶段报告与产物
└── migration-summary.md       ← 交付完成后才有
```

**ui-parity 阶段补充：**

- 默认 **AUTOPARITY** 开启：Agent 自证通过后自动下一页，你**不必每页回复**
- 发现某页不对：按 Agent 提示的编号反馈，例如 **`ILP-xx 有问题：…`** 或 **`重做 #3：表头未加粗`**
- 想每页亲自过目：回复 **`关闭 AUTOPARITY`**

**注意：**

- **不要手改** `.migration-state.json` 等状态文件，有问题在对话里说明，由 Agent 处理
- **`build` 通过 ≠ 迁移完成**；还要关注报告里的 UI / 交互项，以及最终是否有 **`migration-summary.md`**

### 5. 续作

隔天或新开对话，再次输入 **`/react-to-vue3`** 并提供 **目标 Vue 路径** 即可：

```text
/react-to-vue3
转换后的vue3代码位置：D:\work\vue-app
继续 convert
```

Agent 从 `proj-context/.migration-state.json` 记录的断点恢复，不会重头 init。

### 6. 常用回复速查

| 情况 | 回复 |
|------|------|
| 某阶段做完，没问题 | **「确认」** / **「继续下一阶段」** |
| convert 分批计划生成 | **「确认 batch 计划」** |
| 某一 convert 批完成 | **「继续下一批 convert」** / **「重做 batch-XX」** |
| 某页按钮或弹窗不对 | **「ILP-xx 有问题：…」** |
| 某页整体样式不对 | **「重做 #3：…」** |
| 想 ui-parity 每页亲自过目 | **「关闭 AUTOPARITY」**（恢复：**「恢复 AUTOPARITY」**） |

### 7. 怎样算迁完

九个阶段均经你确认，且目标项目产出 **`proj-context/migration-summary.md`**，即迁移正式闭合。

---

## 进一步阅读

| 文档 | 说明 |
|------|------|
| [`操作手册.md`](操作手册.md) | 详细使用指南、阶段说明与常见问题 |
| [`SKILL.md`](SKILL.md) | 完整流程与 Agent 细则 |
| [`references/spec/README.md`](references/spec/README.md) | 目标栈规范 |
| [`phases/`](phases/) | 想了解各阶段细节时查阅（`00-orchestrator`～`07-verify` 阶段手册） |
