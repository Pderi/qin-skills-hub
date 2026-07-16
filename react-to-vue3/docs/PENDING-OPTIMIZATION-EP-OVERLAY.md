# 待优化方案归档（react-to-vue3 Skill）

> **状态**：📋 方案归档 · **尚未实施**  
> **创建**：2026-06-05  
> **关联 Skill**：`react-to-vue3`  
> **本文档含**：① EP-Overlay 表单策略 · ② MSP 弹窗拆分策略

---

# 一、EP-Overlay 表单策略（Element Plus + 像素对齐折中）

> **触发背景**：convert 阶段默认走原生 DOM；用户显式要求 Element Plus 后，表单仍未使用 `el-form`。

---

## 1. 问题摘要

| 现象 | 说明 |
|------|------|
| 默认产出为原生组件 | shadcn/Tailwind 源 → Agent 按 DSST/TDF 倾向 `native input/select` + 手写 Modal |
| 口头要求 EP 无效 | 无机器可读配置；Ant Design→EP 映射仅在源为 antd Form 时触发 |
| 表单未用 `el-form` | 全项目可无 `el-form` 仍通过 ui-parity（T1-form 只验字段数/LOC，不验组件族） |
| Spec 与 Convert 打架 | Spec 写「目标栈 Element Plus」；Convert/DSST 写「shadcn 源用 native 对齐像素」 |

**样例（当前合规产出）**：`vue_code/.../DetailFormModal.vue` — 自定义 overlay + `.form-grid` + 原生控件，ui-parity 标 ✅。

---

## 2. 根因（Skill 设计层）

```text
Spec 层          → Element Plus 是目标 UI 栈（main.ts 注册、规范约束）
Convert 层       → DSST/TDF 像素优先（shadcn 源默认 native DOM）
映射层           → Form→ElForm 仅覆盖 antd API，不覆盖 shadcn 手写表单
门禁层           → 表格有 CPG-J/TDF；表单无对等「FDF」
配置层           → proj-context 无 uiStrategy 字段
```

**结论**：EP 被当作「工程底座」，native 被当作「shadcn 源默认转换策略」——两套目标未统一，也无用户可配置开关。

---

## 3. 折中方案：EP-Overlay

> **一句话**：组件族用 Element Plus（`el-form` / `el-input` / `el-dialog`），视觉真值仍跟 React **Computed**，不靠 EP 默认样式。

### 3.1 三层分工

| 层 | 用什么 | 目的 |
|----|--------|------|
| **结构 / 逻辑** | `el-dialog` + `el-form` + `el-form-item` + `el-input` / `el-select` | 符合 KSP 规范、校验、`v-model`、可维护 |
| **间距 / 布局** | 父级 `display:grid; gap:Npx` + 清零 `el-form-item` 默认 margin | 对齐 React `grid gap-*`（GCC-B/C） |
| **控件几何 / 字号** | `ksp-global.css` 令牌 + `:deep`（CHC / ICP / TCP） | 对齐 React `py-2`、16px 输入、圆角等 |

### 3.2 混合策略（推荐默认）

| UI 区块 | 组件族 | 理由 |
|---------|--------|------|
| 主列表表格 | **native `<table>`**（TDF） | Skill 已验证 `el-table` 难像素闭合 |
| 筛选工具栏 | **EP** + CHC/ICP | `visual_contracts_parity.md` 已有成熟规程 |
| Modal 表单 | **EP-Overlay**（本方案） | 满足 `el-form` 规范 + GCC 压像素 |
| 部分原语 | **保留 native**（按需） | `input[type=file]`、`datetime-local`、展开态 select 面板等 |

### 3.3 结构模板（归档参考，非立即改码）

```vue
<el-dialog
  v-model="visible"
  :title="title"
  width="672px"
  class="ksp-form-dialog"
  destroy-on-close
>
  <el-form :model="form" label-position="top" class="ksp-form-grid">
    <el-form-item label="字段名" prop="field">
      <el-input v-model="form.field" />
    </el-form-item>
    <!-- 跨列：el-form-item 加 form-item-full -->
  </el-form>
  <template #footer>
    <el-button @click="handleClose">取消</el-button>
    <el-button type="primary" @click="handleSave">保存</el-button>
  </template>
</el-dialog>
```

```less
.ksp-form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;

  :deep(.el-form-item) { margin-bottom: 0; }
  :deep(.el-form-item__label) {
    font-size: 14px;
    padding-bottom: 4px;
  }
  .form-item-full { grid-column: span 2; }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: var(--ksp-control-height, 40px);
    border-radius: 6px; /* 按源摘录 rounded-md/lg */
    box-shadow: none;
  }
  :deep(.el-input__inner),
  :deep(.el-select__selected-item) {
    font-size: var(--ksp-control-font-size, 16px);
  }
}
```

### 3.4 像素闭合流程（实施时必做）

1. **RST**：读 React Modal/Form 全文，摘录 grid、gap、label/input/button className  
2. **DSST 矩阵**：mandatory 行（label 14px、input 16px、button 16px/500）  
3. **GCC-SAMPLE**：layout 路由下 DevTools 对比 React vs Vue Computed  
4. **L4 框体表**：React Computed | Vue Computed | Δpx，未解释 Δ≤2px 不得标 ✅  

### 3.5 已知难点（允许 gap 表 ⏸）

| 场景 | 风险 | 建议 |
|------|------|------|
| `el-date-picker` | 默认宽 220px（GCC-G） | DTP 专册或保留原生 `datetime-local` |
| `input[type=file]` | `el-upload` DOM 差大 | `el-form-item` 内保留原生 file input |
| `select` 下拉面板 | 展开态难 1:1 | 闭合态对齐；展开记书面豁免 |
| `el-form` 校验错误行 | 额外高度 | `show-message` 策略 + `:deep` 或 ui-parity 对账 |

---

## 4. 拟新增：FDF（Form DOM Family）

对齐表格 **TDF/CPG-J**，为表单补「DOM 族」门禁。

### 4.1 FDF-PRE（写 template 前）

```text
FDF-PRE:
1. uiStrategy = ep-overlay（默认）| native-parity（用户显式要求时）
2. React 源含 Form/Modal 网格 → 计划 el-dialog + el-form + el-form-item
3. 已摘录：grid 列数、gap、label 字号、控件 h/radius、footer 按钮几何
4. 已计划：GCC-C 清零 form-item margin；CHC/ICP 令牌；:deep 清单
5. 源为 antd Form → 走 conversion_rules Form→ElForm 映射
6. 源为 shadcn 手写表单 → 走 EP-Overlay（非裸 native）
```

### 4.2 FDF-POST（批后）

```text
FDF-POST:
- [ ] 本批 Modal 表单 SFC 含 el-form（策略=ep-overlay 时）
- [ ] el-form-item margin-bottom = 0；间距由父级 gap 承担
- [ ] l4-frame-table / tcp-spp 含 Modal 区 ≥3 行 Computed（label/input/gap）
- [ ] T1-form 除字段数外，策略=ep-overlay 时 grep 命中 el-form
```

### 4.3 拟落盘位置（实施时）

| 产物 | 路径 |
|------|------|
| FDF 分册正文 | `references/convert/form_dom_family_parity.md`（新建） |
| CPG 索引增行 | `references/convert/convert_parity_gates.md` → CPG-M 或扩 CPG-H |
| convert README §3 | 增 FDF 触发条件行 |
| phases/03-convert | 增 EP-Overlay 策略段 + Ant Design 映射并列说明 |
| blockingReads | 按 uiStrategy 条件加入 FDF 分册 |

---

## 5. 拟新增：uiStrategy 配置

写入 `proj-context`，避免每轮对话口头声明。

### 5.1 建议字段（`.ksp-migration.json` 或独立 `.ui-strategy.json`）

```json
{
  "uiStrategy": "ep-overlay",
  "hybrid": {
    "table": "native",
    "form": "ep-overlay",
    "toolbar": "ep-overlay",
    "tabs": "native"
  }
}
```

### 5.2 策略枚举

| 值 | 含义 |
|----|------|
| `ep-overlay` | **默认推荐**：EP 结构 + CSS 契约覆盖像素（本方案） |
| `native-parity` | 维持现状：shadcn 源优先 native DOM |
| `element-plus-raw` | 裸 EP，接受视觉差（不推荐作默认） |

### 5.3 优先级（实施时写入 Skill）

```text
用户 uiStrategy 配置 > analyze 阶段书面确认 > DSST 默认启发式
```

---

## 6. 待办清单（实施阶段再勾选）

> ⚠️ **以下均未开始**；本文件仅作方案归档。

### 6.1 文档 / 规程（EP-Overlay）

- [ ] 新建 `references/convert/form_dom_family_parity.md`（FDF 全文）
- [ ] 更新 `convert_parity_gates.md`：CPG-PRE/POST 增 FDF 项
- [ ] 更新 `references/convert/README.md` §3 分册表
- [ ] 更新 `phases/03-convert.md`：策略说明 + 与 DSST 优先级
- [ ] 更新 `references/spec/README.md`：明确 EP-Overlay 为推荐迁移模式
- [ ] 更新 `SKILL.md` 核心原则：补第 N 条 FDF / uiStrategy
- [ ] 更新 `phase-manifest.json` blockingReads（条件化）
- [ ] MSP 相关待办见 **§14.1**

### 6.2 工具 / 配置（EP-Overlay）

- [ ] `ksp-flow-cli` start/resume 支持写入 `uiStrategy`
- [ ] analyze 阶段产出 `UI_STRATEGY.md` 或写入 `TARGET_PROJECT_CONTEXT`
- [ ] CPG-POST / verifier 可选 grep：`el-form` 存在性（策略=ep-overlay）

### 6.3 代码迁移（单独立项，不在本方案首批）

- [ ] 试点页：`PerformanceDetail` / `DetailFormModal.vue` 改为 EP-Overlay
- [ ] 补充 `ksp-global.css` 表单/dialog 令牌（若全局尚未覆盖）
- [ ] ui-parity 重跑 GCC + T1-form

### 6.4 验收标准（实施后）

| 项 | 标准 |
|----|------|
| 结构 | 策略=ep-overlay 的 Modal 表单 SFC 含 `el-form` + `el-form-item` |
| 像素 | l4-frame-table Modal 区 Computed Δ≤2px（或有书面 ⏸） |
| 交互 | T1-form 字段对账仍通过 |
| 规范 | `main.ts` EP 注册顺序不变；无新增异栈 UI 依赖 |
| 表格 | 主表仍遵循 TDF native table（混合策略不破坏） |

---

## 7. 与现有分册的关系（不重复造轮子）

| 已有分册 | EP-Overlay 中的角色 |
|----------|---------------------|
| `dual_source_style_truth.md`（DSST） | 节点矩阵仍是像素真值来源 |
| `visual_contracts_parity.md`（CHC/ICP/BCP） | 控件几何覆盖规程 |
| `g_layer_computed_closure.md`（GCC） | Modal/表单间距闭合 |
| `table_dom_family_parity.md`（TDF） | 表格继续 native，与表单策略并行 |
| `conversion_rules.md` | antd Form 映射；shadcn 走 FDF 而非此表 |
| `phases/04-ui-parity.md` §25 | EP vs native 的 `:deep` / `--el-*` 总则 |

---

## 8. EP-Overlay 决策记录

| 日期 | 决策 |
|------|------|
| 2026-06-05 | 采纳 **EP-Overlay** 为推荐折中；表格维持 **TDF native**；**暂不实施**，仅本文归档 |
| — | 实施前须用户确认：是否将 `uiStrategy` 默认设为 `ep-overlay` |

---

## 9. EP-Overlay 参考路径

- 现状样例：`vue_code/src/views/performance-detail/components/DetailFormModal.vue`
- 组件栈留痕：`vue_code/proj-context/ui-parity/PerformanceDetail-component-stack.md`
- Skill 根：`/.cursor/skills/react-to-vue3/SKILL.md`

---

# 二、MSP 弹窗拆分策略（Modal Split Policy）

> **触发背景**：部分页面弹窗未拆成独立 SFC，直接写在 `index.vue` 内；根因是 React 源亦为内联 JSX，convert 按源结构忠实落盘，但同页出现「半提取、半内联」不一致。

---

## 10. 问题摘要

| 现象 | 说明 |
|------|------|
| 弹窗内联在 `index.vue` | 大段 `modal-overlay` 块与页面逻辑、样式混在同一文件 |
| 同页策略不一致 | 如 `AnnualStatistics`：3 个弹窗已拆到 `components/`，2 个仍内联 |
| 因 React 源内联 | Agent 将 IST-02/03 登记为 `index.vue`，非实施疏忽 |
| Skill 规则缺口 | IST 仅强制「React **独立文件** `*Modal` → 必须有 SFC」；**内联 Modal 无统一规程** |

### 10.1 样例：`AnnualStatistics` 半提取

| React 状态 | React 位置（行） | Vue 当前落点 |
|-----------|-----------------|-------------|
| `showWorkflowModal` | 377–577 | ✅ `components/WorkflowModal.vue` |
| `showUploadModal` | 579–677 | ✅ `components/UploadModal.vue` |
| `showDataModal` | 856–919 | ✅ `components/DataViewModal.vue` |
| `showProcessModal` | 679–777 | ❌ `index.vue` 内联（~70 行 template） |
| `showCompletedModal` | 779–854 | ❌ `index.vue` 内联（~45 行 template） |

IST 留痕：`vue_code/proj-context/convert/batch-09-page-AnnualStatistics-ist-inventory.md`（IST-02/03 → `index.vue`）。

---

## 11. 根因（Skill 设计层）

```text
IST §2.3   → 禁止「内联 stub 代替独立 React 子组件」— 只管该拆没拆，不管 React 本就内联
IST §2     → React 独立 *Modal.tsx → Vue 必须有 SFC ✅
ksp_path_mapping §2.3 → 页面私有 components/ 为软决策，无默认
phases/03  → 禁止内联简化详情 stub — 针对 IST 深度，非文件组织

结论：React 内联大段 Modal JSX → Vue 落盘路径无统一答案 → Agent 自行决定 → 同页半提取
```

**与 RST 关系**：拆文件是 **Vue 结构优化**，不改动交互语义与 UI 深度；**不违反** RST，但须在 IST 清单更新 `targetFile`。

---

## 12. 折中方案：MSP（Modal Split Policy）

> **一句话**：React 内联 ≠ Vue 必须内联；默认将 Modal 拆到 `views/<feature>/components/`，`index.vue` 只保留编排与开关状态。

### 12.1 推荐目录结构

```text
src/views/<feature>/
├── index.vue                 # 页面编排 + showXxx 状态 + 事件处理
├── types.ts                  # （可选）页级类型
└── components/
    ├── WorkflowModal.vue
    ├── ProcessModal.vue      # 即使 React 内联，也建议拆到这里
    ├── CompletedModal.vue
    └── EvaluationModals.vue    # 多个小弹窗可合并为一个 SFC
```

**路径铁律**：

```text
✅ views/annual-statistics/components/ProcessModal.vue
❌ src/components/ProcessModal.vue           # 除非多页复用
❌ index.vue 内 40+ 行 modal-overlay 块      # 超过阈值且无豁免
```

### 12.2 `index.vue` 与 Modal SFC 职责

| 文件 | 职责 |
|------|------|
| `index.vue` | 列表/工具栏编排；`showXxx` ref；`openXxx()` / `closeXxx()`；`<XxxModal v-model:visible />` 挂载 |
| `components/XxxModal.vue` | 弹窗 template + 表单/表内容 + 弹窗 scoped 样式 + 弹窗内逻辑 |

```vue
<!-- index.vue 目标形态（归档参考） -->
<ProcessModal v-model:visible="showProcess" />
<CompletedModal v-model:visible="showCompleted" />
```

### 12.3 默认规则（convert 阶段）

```text
MSP-PRE（每个含 Modal 的 page task）:
1. 枚举本页全部 Modal 块（无论 React 是否独立文件）
2. 默认目标：views/<feature>/components/<Purpose>Modal.vue
3. index.vue 只保留挂载与状态；禁止在大文件底部堆叠多段 modal-overlay
4. 同页 Modal 策略须一致（禁止无书面理由的半提取）
```

### 12.4 必须拆分（无豁免）

| 条件 | 动作 |
|------|------|
| React 有独立 `*Modal.tsx` / `*Drawer.tsx` | 必须对应 SFC（现有 IST 规则） |
| 内联 Modal 块 template **> 40 行** | 必须拆到 `./components/` |
| Modal 含表单 grid 或内嵌 table（IST 深度 ≥ 2） | 必须拆（HFSS / T1-form 节点） |
| 同页已有 ≥1 个 Modal 在 `components/` | **同页其余 Modal 也必须拆**（禁止半提取） |
| `index.vue` 含 **≥ 2 段** `modal-overlay`（或 `el-dialog`） | 必须拆或合并为 `XxxModals.vue` |

### 12.5 允许保留内联（须在 IST 书面登记豁免）

| 条件 | 示例 |
|------|------|
| 整块 template **≤ 15 行**，纯展示/确认 | 「确定删除？」两行文案 + 两个按钮 |
| 多个相关小弹窗合并进一个 SFC | `EvaluationModals.vue`（新增 + 导入）— **优于** 留 index 内联 |
| 批内书面豁免 + IST 表登记 `inline-exempt` 理由 | 极少见；须用户或 Agent 留痕 |

### 12.6 命名约定

| React 信号 | Vue 文件名 |
|-----------|-----------|
| `showProcessModal` | `ProcessModal.vue` |
| `showCompletedModal` | `CompletedModal.vue` |
| `showWorkflowModal` | `WorkflowModal.vue` |
| 两个相关小弹窗（新增+导入） | `EvaluationModals.vue` |

### 12.7 与 EP-Overlay 的协同

弹窗拆到 `components/` 后，后续 EP-Overlay（`el-dialog` + `el-form`）改造时：

- 只需改对应 `XxxModal.vue`，不必动数百行的 `index.vue`
- **建议实施顺序**：MSP 拆分 → 再 EP-Overlay（拆分优先）

### 12.8 `AnnualStatistics` 优化目标（归档，非立即改码）

```text
index.vue
  ├── WorkflowModal.vue      （已有）
  ├── UploadModal.vue        （已有）
  ├── DataViewModal.vue      （已有）
  ├── ProcessModal.vue       ← 从 index 抽出（IST-02）
  └── CompletedModal.vue     ← 从 index 抽出（IST-03）
```

组织层优化；不改变已通过 ui-parity 的交互语义。IST 清单 `Vue 目标` 列从 `index.vue` 改为对应 SFC 路径。

---

## 13. 拟新增：MSP 门禁（并入 CPG-K / IST）

### 13.1 MSP-PRE（写 template 前）

```text
MSP-PRE:
- [ ] 已枚举本页全部 Modal（rg "Modal|Dialog|fixed inset|modal-overlay" 源+目标）
- [ ] 已填 Modal 落盘表：React 块 → Vue targetFile（默认 ./components/<Name>Modal.vue）
- [ ] 已判定：是否存在同页半提取；若存在须统一策略或书面理由
- [ ] 已判定：是否有合并 SFC 候选（EvaluationModals 模式）
```

### 13.2 MSP-POST（批后）

```text
MSP-POST:
- [ ] ist-inventory「Vue 目标」列无未登记的 index.vue 内联 Modal（豁免行除外）
- [ ] rg 'modal-overlay|class="modal-panel' <page>/index.vue → 0 命中（或仅豁免块 ≤15 行）
- [ ] 同页 Modal 落盘策略一致（全 components/ 或全合并 SFC）
- [ ] index.vue 行数：含 >40 行 Modal 块 → failed
```

### 13.3 拟落盘位置（实施时）

| 产物 | 路径 |
|------|------|
| MSP 分册正文 | `references/convert/modal_split_policy.md`（新建） |
| CPG 索引增行 | `references/convert/convert_parity_gates.md` → 扩 CPG-K 或新增 CPG-N |
| IST 分册 | `references/convert/interaction_subtree_parity.md` §2.3 增补内联 Modal 规则 |
| convert README §3 | 增 MSP 触发条件行（每 P1 页含 Modal） |
| ksp_path_mapping §2.3 | 默认：`views/<feature>/components/` 为页面私有 Modal 标准路径 |
| phases/03-convert | 增反模式：「同页 Modal 半提取」 |

### 13.4 批后 grep（可选脚本化）

```bash
# 某页 index.vue 是否仍含内联弹窗壳（豁免须 IST 登记）
rg 'modal-overlay|class="modal-panel' vue_code/src/views/<feature>/index.vue

# 同页 components 与 index 内联混用（半提取信号）
rg -l 'modal-overlay' vue_code/src/views/<feature>/index.vue \
  && ls vue_code/src/views/<feature>/components/*Modal*.vue
# 两者同时命中 → 须 MSP-POST 书面说明或返工拆分
```

---

## 14. MSP 待办清单（实施阶段再勾选）

> ⚠️ **以下均未开始**。

### 14.1 文档 / 规程

- [ ] 新建 `references/convert/modal_split_policy.md`（MSP 全文）
- [ ] 更新 `interaction_subtree_parity.md`：内联 React Modal 的 Vue 落盘规则
- [ ] 更新 `convert_parity_gates.md`：CPG-PRE/POST 增 MSP 项
- [ ] 更新 `ksp_path_mapping.md` §2.3：页面 `components/` 为 Modal 默认路径
- [ ] 更新 `phases/03-convert.md`：反模式「同页半提取」
- [ ] 更新 `SKILL.md` 返工根因速查：补 MSP 行

### 14.2 代码迁移（单独立项）

- [ ] 试点页：`AnnualStatistics` — 抽出 `ProcessModal.vue`、`CompletedModal.vue`
- [ ] 全库扫描：其余 `index.vue` 含 `modal-overlay` 的页面清单
- [ ] 更新对应 `*-ist-inventory.md` 的 Vue 目标路径
- [ ] build + dev 冒烟（查看流程 / 查看已办 点击路径）

### 14.3 MSP 验收标准（实施后）

| 项 | 标准 |
|----|------|
| 结构 | 含 Modal 的 P1 页：`index.vue` 无未登记的内联 `modal-overlay` 块 |
| 一致性 | 同页 Modal 全在 `./components/` 或合并 SFC，无半提取 |
| IST | `ist-inventory` Vue 目标列指向具体 SFC 路径 |
| 交互 | 原冒烟路径仍通过；ILP 迹线不变 |
| 行数 | `index.vue` 不含 >40 行 Modal template（豁免除外） |

---

## 15. MSP 与现有分册的关系

| 已有分册 | MSP 中的角色 |
|----------|-------------|
| `interaction_subtree_parity.md`（IST/CPG-K） | 扩展：内联 Modal 也须登记 targetFile |
| `ksp_path_mapping.md` | 明确 `views/<feature>/components/` 默认路径 |
| `convert_business_page_styles.md` §7 | 弹窗 Less 化；拆 SFC 后每 Modal 独立 scoped |
| `form_dom_family_parity.md`（拟 FDF） | Modal SFC 是 EP-Overlay 改造单元 |
| `phases/03-convert.md` §子组件挂载 | 父页须 import + 条件渲染所有 Modal |

---

## 16. 全局决策记录

| 日期 | 决策 |
|------|------|
| 2026-06-05 | 采纳 **EP-Overlay** 为推荐折中；表格维持 **TDF native**；**暂不实施** |
| 2026-06-05 | 采纳 **MSP**：React 内联 Modal 默认拆到 `views/<feature>/components/`；禁止同页半提取；**暂不实施** |
| — | 实施顺序建议：**MSP 拆分 → EP-Overlay 改造** |
| — | 实施前须用户确认：MSP 阈值（40 行 / 15 行豁免）是否采纳 |

---

## 17. MSP 参考路径

- 半提取样例：`vue_code/src/views/annual-statistics/index.vue`（141–256 行内联弹窗）
- 已拆分对照：`vue_code/src/views/annual-statistics/components/WorkflowModal.vue`
- 合并 SFC 样例：`vue_code/src/views/branch-manager-evaluation/components/EvaluationModals.vue`
- IST 留痕：`vue_code/proj-context/convert/batch-09-page-AnnualStatistics-ist-inventory.md`
