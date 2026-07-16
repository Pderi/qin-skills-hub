---
name: vue-style-system
description: Build a unified Vue page style system with fixed layout skeleton, theme tokens, and regression gates. Use when creating or refactoring admin/dashboard pages, defining UI style baselines, ensuring multi-developer output consistency, or when CRUD page generation needs style convergence with crud-page-template.
---

# Vue Style System

## 目标

把"页面风格"从口头约定升级为可复用资产，确保不同人、不同会话生成页面时，结构和视觉参数保持一致。

## 单一事实来源（强制）

- 本 Skill 的生成规范、门禁、主题 token、回归清单，统一以 `/.codebuddy/skills/vue-style-system/` 为准。
- 若与其他文档存在冲突，优先使用本目录文件，并回写修正冲突文档。
- 本仓库场景下，"默认风格"指当前项目现有页面风格（不是通用外部主题）。

## 一句话触发（给用户复制）

`请按 vue-style-system 生成统一页面风格基线，并输出回归清单。`

## 自动触发词（用于 Agent 识别分流）

- 当用户请求中出现以下任意关键词，判定为 CRUD 场景并触发"先 `crud-page-template`，后本 Skill"：
  - `CRUD`、`增删改查`、`列表页`、`分页`、`查询条件`、`新增弹窗`、`编辑弹窗`、`导出`
- 当用户请求中出现以下任意关键词，判定为风格收敛场景并直接走本 Skill：
  - `统一风格`、`页面规范`、`主题切换`、`视觉对齐`、`样式基线`、`设计系统`
- 若同时命中两类词，优先走 CRUD 分流链路（先业务骨架，再风格统一）。

## 标准执行口令（建议）

`若需求包含 CRUD 特征，请先调用 crud-page-template 生成业务骨架，再由 vue-style-system 执行主题收敛与回归门禁。`

## 执行流程（强制）

1. **输入确认**
   - 收集页面类型：`dashboard` / `list` / `form` / `detail`。
   - 收集主题：`theme-a`（蓝灰科技）或 `theme-b`（米白红金）。
   - 未确认主题前，不进入代码生成。
2. **按需分流（CRUD 调用门禁）**
   - 若用户目标包含"列表 + 查询 + 分页 + 新增编辑弹窗"等 CRUD 特征，必须先调用 `crud-page-template` 产出业务骨架（types/api/store/view/schema）。
   - 本 Skill 不重复生成 CRUD 业务层；只负责结构一致性与视觉收敛。
   - 若非 CRUD 页面（纯看板/纯详情），直接走本 Skill 的结构模板。
3. **结构先行**
   - 页面骨架固定：`layout-header + side-nav + content-shell`。
   - 内容区固定：`page-header + query-card + table-card + pager`（dashboard 可替换为 `kpi-row + panel-grid`）。
4. **Token 驱动**
   - 优先使用 `theme-tokens.md` 的语义变量，不在业务页面散写颜色与阴影值。
   - 同类组件的尺寸、间距、圆角必须复用规范值。
5. **交互一致性**
   - 弹窗必须支持 `X / 遮罩 / ESC` 关闭链路。
   - 反馈提示统一双行语义：`标题｜描述`。
6. **回归门禁**
   - 完成后按 `style-regression-checklist.md` 逐项打勾。
   - 任一关键项失败，不得声明"风格已统一"。

## 输出要求

- 输出或更新以下资产（至少 3 项，且都在本目录）：
  - 风格规范：`default-style-spec.md`
  - 主题变量：`theme-tokens.md`
  - 回归清单：`style-regression-checklist.md`
  - 模板骨架：`templates/*`
- 明确当前版本号（建议 `v1.x`）与本次差异摘要。

## 执行计划驱动模式（大型需求文档场景）

当 `vue-page-orchestrator` 生成了 `docs/execution-plan.md` 时，本 Skill 的职责变为：

1. **不自行收集需求**——直接从 `docs/execution-plan.md` 读取当前页面的需求明细
2. **不自行判定操作模式**——严格按执行计划中的操作模式执行
3. **验证维度**——对照执行计划中的"逐页需求明细"逐项确认字段完整性
4. **进度同步**——风格回归通过后，由 orchestrator 更新执行计划状态

**硬规则**：执行计划是唯一事实来源，不得偏离执行计划中定义的字段、操作模式、特殊需求。

## 与其他 Skill 协作

- 需要生成 CRUD 页面时，默认先调用 `crud-page-template`，再回到本 Skill 执行风格统一与回归。
- 当 `vue-page-orchestrator` 编排多页开发时，本 Skill 在每个页面完成后被调用做风格验收。
- 若项目已有风格规范，优先合并，不要并存两套冲突规则。

## 详细参考

- [reference.md](reference.md)
- [default-style-spec.md](default-style-spec.md)
- [theme-tokens.md](theme-tokens.md)
- [style-regression-checklist.md](style-regression-checklist.md)
