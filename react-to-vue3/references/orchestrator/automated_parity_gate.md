# 自动化像素门禁（AUTOPARITY）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [automated_parity_gate.md]

# 自动化像素门禁（AUTOPARITY）— 减少人工目视

> **定位**：针对「ui-parity 需反复人工关涉」的**通用根因**，把可机器验证的项前移到 **convert + ui-parity 每包必跑**；仅把**无法静态证明**的项列为「可选人工抽检」。  
> **目标**：**默认**不以「请 dev 目视」作为 ui-parity 单页闭合依据；以 `check:parity` + 登记册为准。  
> **v2.8**：AUTOPARITY **默认开启**；仅当用户关闭或 `KSP_AUTOPARITY=0` 时恢复每页目视。

---

## 默认策略（P0 · 智能体必读）

| 项 | 约定 |
|----|------|
| **默认** | `uiParityOps.autoparity === true`（`.migration-state.json` 缺省同 true） |
| **页间** | **G∧F∧ILP** 闭合 + **AV-ILP** + `check:parity` 通过 → L4=✅ → 自动下一页 |
| **阶段间** | convert→ui-parity、ui-parity→fix 等仍用总控 **门禁回复模板** + 用户确认 |
| **关闭** | 「每页目视」「关闭 AUTOPARITY」或 `KSP_AUTOPARITY=0` |
| **续作** | 只需 `@ react-to-vue3` + 断点路径，**不必**重复 AUTOPARITY 口令 |

---

## 根因 → 自动化对策（一一对应）

| 通用根因 | 自动化对策 | 人工仅何时需要 |
|----------|------------|----------------|
| convert / ui-parity **两阶段标准分裂** | P1 批 **禁止**仅 `structure-ok`；convert 批后必跑 CPG-POST grep + `check:parity` | 无（除非脚本失败且 3 轮未修） |
| **组件族不可同构**（F 层） | React 源信号 **自动派生**族检：`lucide-react`→禁 EP 装饰图标；`ui/table`→禁 `<el-table`；ECharts→须 `vue-echarts`；`framer-motion`→须 CSS 动效 | 仅 G 层 LCP 比例等登记 `visualUncertain` |
| **RST 偏离**（摘要/臆造 UI） | 每包 RST + **`component-stack.md`**；登记册仅路径/RST 结构项 | 新业务控件无 registry 路径时补登记 |
| **G 层纸面闭合** | L4 框体表须 **React/Vue Computed 列**（[`g_layer_computed_closure.md`](../references/ui-parity/g_layer_computed_closure.md) v4.25）；`check:parity` **不管** gap/padding | GCC 采样须在 layout 路由；LCP 仍 `visualUncertain` |
| **全局样式叠加** | 每 3 页或 ui-parity 阶段末跑 `check:theme`（若存在） | assemble 后整站壳层一次抽检 |
| **ICM 图标/运行时** | 自动 ICM + grep `icon:` 无 import | 无 |
| **仅几何层通过** | 反模式 L4-13：`component-stack` 未 ✅ 不得标 L4 | 无 |
| **分册当必改 / 跨族套规则** | **SFO + PFG**（[`structure_first_ops_parity.md`](../ui-parity/structure_first_ops_parity.md) v4.30）；PGN **仅族 B**；一轮 **单页** OPS | 用户「更不像」→ 回滚 + incident 留痕 |
| **对话无视觉记忆** | 真值在 **registry + React 路径 + 脚本输出**，不靠聊天记忆 | 无 |

---

## 启用 / 关闭

| 方式 | 行为 |
|------|------|
| **（默认）** 进入 ui-parity / 续作断点 | **AUTOPARITY 开**；智能体须跑 `check:parity` |
| `proj-context/.migration-state.json` → `uiParityOps.autoparity: true` | 断点显式记录（推荐） |
| 环境变量未设或 `KSP_AUTOPARITY=1` | 同默认开 |
| 用户「每页目视」「关闭 AUTOPARITY」或 `KSP_AUTOPARITY=0` | 恢复 OPS 目视模板；须在 state 写 `autoparity: false` |

**与 `HUMAN_GATE_PENDING` 关系**：

- **阶段 3→4、4→5、全阶段闭合**：仍须用户 **@ `react-to-vue3`** + 明确口令（流程级，不取消）。
- **OPS 页与页之间**：AUTOPARITY 下 **禁止** 每页都「请目视」；**脚本 + CPG 全过** → 直接更新 GAP/OPS 日志并 **自动推进下一页**。

---

## 每页必跑（智能体，AUTOPARITY 硬顺序）

在 `{targetPath}` 根目录执行：

```bash
npm run build
npm run type-check
npm run check:parity -- --page <PageKey>
```

1. **失败** → 同轮修 Vue/React 对照项，**最多 3 次**；仍失败则写入 `ui-parity/PARITY_GATE_FAILURES.md` 并停在该页（**不**标 L4=✅）。
2. **通过** → 更新 `UI_REACT_PARITY_GAP.md` 该页 **L4=✅**、`OPS_ROUND_LOG.md`、`validation-report-ui-parity.md`「当前单页包」结论为 **自动门禁通过**。
3. **推进** → 读取 registry `backlog` 或 `UI_PARITY_REWORK_PLAN` 下一页，**无需**等待用户「单页通过」口令（除非用户显式要求每页确认）。

### 智能体批前仍须（不可脚本替代）

- 读 React **全文**（RST）
- 填 **`component-stack.md`**（F 层）+ **L4 框体表**（G 层）+ ILP 清单 + **`ilp-verify-report.md`**（AV-ILP）
- CPG-PRE / CPG-POST 勾选（convert 批）

---

## 登记册

路径：`{targetPath}/proj-context/ui-parity/PAGE_PARITY_REGISTRY.json`

- 每页：`reactDirs`、`vueDirs`、页专属 `forbidVuePatterns` / `requireVuePatterns`（RST 结构项）
- **族规则**：`ksp-parity-gate.mts` 从 **React blob 自动派生**（ICM/TDF/CEP/MOP），**禁止**为每页堆砌 Lucide 名列表
- 新页首次 OPS：智能体**必须**追加路径条目后再跑 `check:parity`

脚本实现：`{targetPath}/scripts/ksp-parity-gate.mts`（见 `package.json` → `check:parity`）

权威双维模型：`../references/ui-parity/l4_dual_layer_closure.md`

---

## `visualUncertain`（仅 G 层附加，F 层不豁免）

| 类型 | 处理 |
|------|------|
| ECharts / 双列图表 **LCP 比例** | G 层留痕 `*-layout-contract.md`；**F 层 CEP 仍须** vue-echarts |
| 复杂 grid 外框等高 | G 层 LCP 检查项；**F/TDF/ICM 不减免** |
| `opacity-0` + `group-hover` 操作列 | Vue 须 `opacity >= 0.35` 或 hover 规则与 React 一致 |
| 侧栏 SNP / 全站壳 F.18 | 独立 Layout 包 |

**禁止**：因 `visualUncertain` 跳过 **F 层** `component-stack` 或自动族检。

未登记为 `visualUncertain` 的页面，**不得**以「目视」为由拖延 L4=✅。

---

## 对话模板（AUTOPARITY 单页结束，替代「请目视」）

> **P0 · 用户引导（UPG）**：对话 **首屏** 须贴 [`ui_parity_user_guide.md`](../ui-parity/ui_parity_user_guide.md) §4 **👤 本轮你需要做什么**（N/Total、A/B/C 档位、3 条目视项）；**禁止**仅贴 check:parity 日志。队列见 `UI_PARITY_PAGE_QUEUE.md`。

```markdown
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 阶段 4 · 第 **{N}/{Total}** 页 · **{中文名}**（{PageKey}）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

### 👤 本轮你需要做什么

| 项 | 内容 |
|----|------|
| **进度** | 第 **{N}/{Total}** 页 · **{中文名}** |
| **dev** | `{dev 路由}`（菜单：{侧栏路径}） |
| **模式** | AUTOPARITY **开** |
| **你的动作** | **{A 无需操作 / B 建议抽检 / C 须确认}** — {一句理由} |

{若为 B：列 3 条具体目视项，如「① 页头与 React 间距 ② 表头 th 加粗 ③ 筛选区按钮高度」}

---

**Agent 自证（可略读）**

- 结论：**{通过 / 未通过}**（`npm run check:parity -- --page {PageKey}`）
- AV-ILP：{passed / failed} · uncertain=**{k}** · 报告：`{ilp-verify-report 路径}`
- 阻断项：{无 / 列表}
- 留痕：`UI_REACT_PARITY_GAP` L4=✅ · `OPS_ROUND_LOG.md`

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏸️ 你怎么回复

| 情况 | 回复 |
|------|------|
| **A 无需操作**（默认） | **不必回复** → Agent 自动做 **#{N+1} {NextPageKey}** |
| 发现某交互不对 | **`ILP-xx 有问题：…`** |
| 整页样式不对 | **`重做 #{N}：…`** |
| 想每页亲自确认 | **`关闭 AUTOPARITY`** |
| 全页 ✅ 后进 fix | **`ui-parity 全页闭合，进 fix`** |

📌 队列：`proj-context/ui-parity/UI_PARITY_PAGE_QUEUE.md` · 细则：[`ui_parity_user_guide.md`](../ui-parity/ui_parity_user_guide.md)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### 阶段 4 开场白（进入 ui-parity 时 **首条** 必发）

见 [`ui_parity_user_guide.md`](../ui-parity/ui_parity_user_guide.md) §6：生成/展示 `UI_PARITY_PAGE_QUEUE.md` + 模式说明 + dev 入口 + 「默认无需每页回复」。

---

## 维护

- 新增禁止/必现 pattern → 同步 **registry** + 本文件 + `ksp-ui-react-parity` RST-STRUCT 节
- 调整 `ksp-parity-gate.mts` 规则 → 同步 `ksp-verifier` / `ksp-migrate-manager` 阶段表说明

---

## [runnable_navigation_triangle.md]

# 可运行导航三角（Runnable Navigation Triangle）

> 版本: 1.0.0 | 归属: 阶段 3 convert（P1 页批强制）+ 阶段 6 assemble 全量闭合  
> **通用根因文档**：解释「菜单能点、主区空白」类问题的底层逻辑，不限于单页。

---

## 1. 现象与误判

| 用户感受 | 常见误判 |
|----------|----------|
| 侧栏高亮/URL 变为 `/main/archive`，主区空白 | 「页面没转换好」→ 去改 SFC 样式/逻辑 |
| `npm run build` 通过 | 「路由没问题」→ 实际未注册该子路由 |
| `views/contract-archive/index.vue` 已存在 | 「本批 convert 已完成」→ 仅完成三角之一 |

**真相**：Vue Router 在父级 `layout` 下无匹配子路由时，`<router-view>` **静默不渲染**，不报错、不 fail build。

---

## 2. 通用底层逻辑（流水线结构裂缝）

迁移把「导航可达」拆在 **多个阶段、多个文件**，且 **无编译期联结**：

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────────────┐
│  A. 菜单入口     │     │  B. 路由表            │     │  C. 页面视图             │
│  layout 菜单 to  │ ──► │  router/index.ts     │ ──► │  views/<feature>/index  │
│  /main/{path}    │     │  子 path + component │     │  .vue                   │
└─────────────────┘     └──────────────────────┘     └─────────────────────────┘
        │                          │                            │
   常在 batch-01              矩阵标 T-R-ROUTES              各 P1 page batch
   layout 批写入             「assemble 阶段」                 逐批落盘
   且常含「全站菜单」          init 仅 Dashboard              与 B 无自动同步
```

### 2.1 为什么容易裂

1. **职责错位**：分析矩阵把 `router/index.ts` 标为 **assemble**，智能体在 convert 只写 `views/**`，默认「阶段 6 再补路由」。  
2. **菜单超前**：layout 批往往按 React `Layout` **一次性**写出全部 `menuItems.to`，早于各页 convert。  
3. **验收假象**：`build` 只校验 **已注册** 的 `import()` 路径存在，**不**校验「每个菜单 `to` 都有路由子项」。  
4. **React 对照缺失**：React 里 `routes.tsx` 与页面同仓；Vue 侧是 **表驱动** `export default { Dashboard, … }`，易被遗忘。

### 2.2 不变式（必须同时成立）

对任意可点击菜单项，设 `to = /main` + `childPath`：

| 顶点 | 不变式 |
|------|--------|
| **A 菜单** | `layout` 中 `to` 与 `KSP_PATH_MATRIX` 路由 path 一致 |
| **B 路由** | `router/index.ts` 存在键（PascalCase），`path` 为 `childPath`（可带前导 `/`），`component` 动态 import 指向审定 `targetFile` |
| **C 视图** | `targetFile` 存在且为页面根 SFC（非仅 composable/data） |

**缺 B** → 典型「空白主区」；**缺 C** → 路由 404/动态 import 失败（build 可能失败）；**A 与 B path 不一致** → 高亮错/永远不匹配。

---

## 3. 阶段归属（纠正默认假设）

| 阶段 | 对三角的职责 |
|------|----------------|
| **3 convert · P1 页批** | 完成 **B + C**（本批页）；**禁止** 仅写 C 等 assemble |
| **3 convert · layout 批** | 完成 **A**（全站菜单骨架）；须注明「未 convert 的菜单点击可能空白」 |
| **4 ui-parity** | **不** 补路由；仅版式 |
| **6 assemble** | **全量** 核对 B 与矩阵、与 A 闭合；**不能** 作为 P1 批唯一注册时机 |

---

## 4. P1 页批强制门禁（convert 步骤 3.3）

每个 P1 page batch **标记 passed 前**：

1. 读 `analyze/KSP_PATH_MATRIX.md` 本 task 的 **路由 path + 路由键**。  
2. 在 `src/router/index.ts` **增量** 增加条目（与 Dashboard 同结构）。  
3. 核对 `views/layout/index.vue` 中对应项 `to === '/main' + path`（`path` 去前导 `/` 后与 `buildRoutes` 子 path 一致）。  
4. **运行时**：`npm run dev` → 点击该菜单 → 主区出现本页根节点（如 `.page-contract-archive`），非空白。  
5. 在 `convert-notes/batch-XX-*.md` 记录：路由键、path、全路径、自测结果。

### 4.1 批后核对命令（智能体执行）

在 `{targetPath}` 下：

```bash
# 示例：检查 /archive 是否在路由表出现
rg "archive|ContractArchive" src/router/index.ts
rg "/archive|/main/archive" src/views/layout/index.vue
```

### 4.2 禁止项

- ❌ 「assemble 会写路由」而本批不写 `router/index.ts`  
- ❌ 仅以 `npm run build` 作为「可打开页面」依据  
- ❌ layout 批后要求用户验收未 convert 页面的主区内容  

---

## 5. 与 migrate-task / 矩阵的契约

| 产物 | 用途 |
|------|------|
| `KSP_PATH_MATRIX.md` §「路由键」 | B 的键名、path、component 路径 **唯一真值** |
| `migrate-task.md` `targetFile` | C 的路径 |
| `INTERACTION_ANALYSIS.md` | 路由跳转、侧栏高亮逻辑（L1） |

新增页面时：**先查矩阵行 → 写 C → 写 B → 确认 A 已指向**。

---

## 6. 侧栏壳与路由切换（layout 专项）

与 **三角 B（主区空白）** 独立的两类 layout 回归：

### 6.1 花屏：灰底 + 白字、多项像选中

**现象**：点击菜单后侧栏多项发灰、某一项「白字浅底」；主区可能已切换但侧栏像坏掉。

**根因**：layout 用 **JS 内联改 `background`** 做 hover，路由跳转时 `mouseleave` 未必触发 → 灰底残留；与 `.is-active { color:#fff }` 叠加。

**修复**：CSS `:hover:not(.is-active)`；禁止 mouseenter 改 style。见 `convert_layout_shell_checklist.md` §6.1。

### 6.2 完全点不动

**现象**：侧栏一级/子菜单点击无任何反应（URL 不变、主区不变）。

**根因**：为修 §6.1 误用 **`router-link custom` + `<a href="#">` + `@click.prevent="navigate"`**；`preventDefault` 后 `navigate` 未执行或与 KspBasePlus 路由实例不兼容。

**修复**：改回 **标准 `router-link`**（无 `custom`），激活态用 `isLinkActive(to)`（`normalizePath(route.path) === normalizePath(to)`）。

**批后门禁（layout 热修或 P1 页批后均适用）**：

1. `npm run dev` → 连点 ≥3 个已注册路由的一级菜单 → URL 与主区均变化。  
2. 任意时刻侧栏 **仅一项** 渐变激活；无白字灰底、无多项永久灰底。  
3. 未 convert 的菜单允许主区空白（三角 B），但 **已注册项必须可点**。

**修复归属**：`views/layout/index.vue`（batch-01-layout 或 hotfix）；留痕 `proj-context/convert/convert-notes/layout-nav-hover-hotfix.md`。

---

## 7. 维护

变更 路由约定或 `KspBasePlus.buildRoutes` 行为时，同步：

- `references/convert_batch_workflow.md` §5 步骤 3.3  
- `ksp-atomic-converter/SKILL.md` 缺陷表  
- `phases/00-orchestrator.md` 阶段 3 禁止行为  
- `ksp-intelligent-analyzer`：analyze 阶段在矩阵中注明「P1 批须增量注册路由」

---

## [ui_parity_config_module_runtime_guard.md]

# ui-parity — 配置模块运行时门禁（ICM 数据层 · P0 阻断）

> **事故锚点（2026-05-25）**：`SubAccounts` OPS 后 `sub-account-data.ts` 写成 `icon: Monitor` 却未导入 → 进入 `/main/sub-accounts` 时 `ReferenceError: Monitor is not defined`，Vue Router 报 `uncaught error during route navigation`，**整页无法打开**。  
> **教训**：阶段 4 重心是 TCP/SPP，但 **`*-data.ts` / 顶层 config Record 的图标引用错误** 属于 **P0 可用性阻断**，优先级高于「字号差 2px」。

---

## 根因链（须写入排障记忆）

| 环节 | 发生了什么 |
|------|------------|
| **1. 局部 ICM 替换** | 将 `productLineConfig` 部分 key 的图标改为 Lucide，但 `live_monitor.icon` 仍写裸标识符 `Monitor`（误以为与 EP 同名即可） |
| **2. 模块顶层求值** | `export const productLineConfig = { … icon: Monitor … }` 在 **import 该模块时** 即执行；`Monitor` 未绑定 → 同步抛 `ReferenceError` |
| **3. 路由级联失败** | 业务页 chunk 加载失败 → Router navigation 中断 → 用户感知为「子账号管理点不开」 |
| **4. 验证缺口** | 仅 `npm run build` **不能**替代「打开该 dev 路由」；且 Vite 可能不跑 `vue-tsc`，未导入符号有时直到 **运行时** 才暴露 |
| **5. 次要：HMR 缓存** | dev 未重启时可能仍执行旧模块；**以源码 grep + 路由冒烟为准**，不单凭「我改过了」 |

---

## 高风险文件模式（改前识别）

下列任一出现且本轮动过 `icon` / `icon:` 字段，**必须**走本节门禁：

- `{page}-data.ts`、`productLineConfig`、`productOptions`、`statusConfig` 等 **顶层 export 对象**
- `Record<ProductLine, { icon: Component; … }>`
- 表格/弹窗共用的 **静态配置数组**（非 `<script setup>` 内局部变量）

**相对低风险**：仅在 `.vue` 的 `<script setup>` 内 `import LucideXxx` 后直接用 — 仍须 build，但不易出现「半改 config 对象」。

---

## 硬门禁（智能体 · OPS 每包必做）

### A. 改码规则

| 规则 | 说明 |
|------|------|
| **A1 禁止裸 EP 名** | 不得出现 `icon: Monitor`、`icon: Edit` 等 **无同文件 import** 的标识符 |
| **A2 Lucide 成对** | 使用 `import LucideMonitorIcon from '@/components/icons/LucideMonitor.vue'`，对象内写 `icon: LucideMonitorIcon`（import 名与引用名一致，避免复制粘贴留 `Monitor`） |
| **A3 Record 一次改齐** | 同一 `productLineConfig` / `productOptions` **所有 key** 的 `icon` 同轮改完，禁止「只改 compliance_qa、漏改 live_monitor」 |
| **A4 仍用 EP 时** | 必须 `import { Monitor } from '@element-plus/icons-vue'`，与模板里 `<el-icon><Monitor /></el-icon>` 同源 |

### B. 改后验证（缺一不可）

| 步骤 | 命令 / 动作 | 阻断条件 |
|:----:|-------------|----------|
| **B1** | 在本文件内：每个 `icon: Xxx` 能在同文件 `import` 中找到 `Xxx` | 任一不匹配 → 禁止提交门禁 |
| **B2** | `npm run build`（`{targetPath}` 根目录） | exit ≠ 0 |
| **B3** | **dev 路由冒烟**：`npm run dev` 下浏览器打开该页 **dev 路由**（来自 GAP / `UI_PARITY_REWORK_PLAN` / `migrate-task`） | 控制台出现 `ReferenceError` / `is not defined` / Router uncaught navigation |
| **B4** | （可选）`npx vue-tsc --noEmit` 若项目已配置 | 有 TS「Cannot find name」 |

**禁止**：仅 B2 通过即向用户发起「请目视」；**B3 未做不得** 宣称「页面可访问」。

### B1 快速自检（智能体可执行）

在 `{targetPath}` 下对刚改过的 `*-data.ts`：

- 列出所有 `icon:\s*([A-Za-z0-9_]+)`
- 确认每个捕获组均出现在同文件 `import` 行（`import Xxx` 或 `import { Xxx }`）

---

## 留痕（OPS / 报告）

| 产物 | 写法 |
|------|------|
| `OPS_ROUND_LOG.md` | 像素列后附 **`路由冒烟 ✅`** 或 **`路由冒烟 ❌（Monitor…）`** |
| `validation-report-ui-parity.md` · 当前单页包 | 增加一行：**运行时** · 配置模块 · dev 路由已打开无 ReferenceError |
| 对话门禁 | 若曾发生此类事故，修复后明确写：**「已修复 *-data.ts 未导入图标，请硬刷新 / 重启 dev 后再目视」** |

---

## 与阶段 4 优先级的关系

| 层级 | 内容 |
|------|------|
| **P0 阻断** | 本文件：路由可加载、无 ReferenceError |
| **P0 重心** | TCP / SPP / CHC / BCP（见 `ui_parity_phase4_pixel_focus.md`） |
| **P2** | ICM 形貌（Lucide path）；**不得**用 P2 替换 P0 运行时检查 |

---

## 关联文档

- ICM 总则：`../references/ui-parity/global_shell_parity.md` §「配置模块」
- OPS 步骤：`../references/ui-parity/ui_parity_one_page_pack.md` §验证
- 对话模板：`ops_page_gate_template.md`
- 布局归因（现象「点菜单白屏/进不去」）：`phases/00-orchestrator.md` 布局矩阵可增「ReferenceError in *-data.ts → ui-parity ICM 数据层」

---

## [ui_parity_phase4_pixel_focus.md]

# 阶段 4 ui-parity — 重心：像素级对齐（P0）

> **用户约定**：阶段 4 的**主要价值**是 **字体、字号、行高、间距（gap/padding/margin）、控件几何高度** 等与 React 源码 **可度量的像素一致**；不是「大概像」、不是只做图标/配色替换。

## 优先级（智能体每页必守）

| 优先级 | 契约 | 度量什么 | 必读分册 |
|:------:|------|----------|----------|
| **P0** | **TCP** | `font-family`、`font-size`、`line-height`、`font-weight`；无 `text-*` = **16px base** | `visual_contracts_parity.md` |
| **P0** | **SPP** | 页根 `gap`、区块 `gap`、`Card` padding、块内 `space-y`/工具栏 `gap` | `visual_contracts_parity.md` |
| **P0** | **CHC** | 输入/下拉与按钮 **同高同圆角**（常见 40px / 8px） | `visual_contracts_parity.md` |
| **P0** | **BCP** | 工具栏按钮几何（**先读 React 该钮**；非一律 40px） | `visual_contracts_parity.md` §F |
| **P0** | **TDF** | shadcn 表 → **原生 `<table>`**；th **40px** / td **8px** | `table_dom_family_parity.md` |
| **P0** | **F 族层** | React **原语栈**与 Vue 一致（ICM/TDF/CEP/MOP/CHC 族） | `l4_dual_layer_closure.md` + `component-stack.md` |
| **P1** | **LCP** | 双列图表外框等高、SVG/图表 **定高**（非仅色值） | `visual_contracts_parity.md` |
| **P1** | **SNP** | 侧栏一级 **16px**、二级 **14px** | `sidebar_nav_typography_parity.md` |
| **P2** | **SCP** | 语义色 | 不得 **替代** G 层验收；**F 未闭合仍不得 L4=✅** |
| **P0** | **ILP** | 点击/搜索/导出/Tab 切换 | 与 G/F **并列**必要条件 |

## 单页 OPS 包 — 必交付「像素摘要」（对话 + 留痕）

每轮结束，**除**页面名与路由外，**必须**列出本页闭合的像素项（示例）：

```markdown
### 本轮像素闭合（对照 React class → px）

| 维度 | 节点 | React | Vue 落盘 | 状态 |
|------|------|-------|----------|:----:|
| TCP | 页标题 h1 | text-2xl 24px/600 | `.ksp-page-title` | ✅ |
| SPP | 页根 gap | gap-6 → 24px | `.xxx-page { gap: 24px }` | ✅ |
| SPP | 卡 padding | p-6 → 24px | `--body-p6` | ✅ |
| CHC | 导出钮 | outline h-10 40px | `ksp-btn-outline` | ✅ |
```

写入位置（至少一处）：

- 对话门禁（`ops_page_gate_template.md`）
- `ui-parity/<Page>-l4-frame-table.md`（框体表 **必填** TCP 两行 + SPP 四行）
- `OPS_ROUND_LOG.md` 的「像素摘要」列

## 禁止（偏离像素重心）

| 禁止 | 应做 |
|------|------|
| 只换 Lucide/改 `el-tag type` 即标 L4 ✅ | 同屏 Computed 核对 **字号与间距** |
| shadcn 源用 `el-table` + 多轮 `:deep` 仍差 | **TDF**：换原生 `<table>`（SubAccounts R7c） |
| 全站 40px 钮对比 React **36px** default 钮 | **BCP-F**：页内摘录 `min-h-9` |
| 只写「待目视」不列改了哪些 **px** | 列出 TCP/SPP/CHC 对照行 |
| 在 ui-parity 新增业务按钮/表格列 | **回 convert** |
| 阶段 4 闭合标准 = 「能点开」 | 闭合标准 = **GAP 表 L4=✅** 且框体表 TCP+SPP **无 ⏸** |
| 只跑 `npm run build` 不打开 dev 路由 | **P0**：`*-data.ts` 未导入 `icon: Monitor` 等可导致 Router 整页崩溃；见 [`ui_parity_config_module_runtime_guard.md`](ui_parity_config_module_runtime_guard.md) |
| ICM 只改 config 里部分 key，留裸 EP 名 | 同一 `productLineConfig` **一次改齐** + import 与 `icon:` 符号同名 |

## 与 convert 分工（不变）

- **convert**：结构 + 首批 TCP/SPP（`convert-notes/*-tcp-spp.md`）
- **ui-parity**：**复测 Computed**，修 convert 遗留的字号/间距/高度债，**禁止**用「应回 convert」逃避明显 px 偏差

## 阶段 4 闭合定义（重申）

`UI_REACT_PARITY_GAP.md` 每页 **L4=✅** 当且仅当：

1. **`component-stack.md`**：F 层命中信号均为 ✅（或 N/A 有 grep 依据）；
2. **`*-l4-frame-table.md`**：**TCP ≥2 行、SPP 四行** 均为 ✅（或注明系统差异）；
3. **ILP 清单**无 🔴 阻断；
4. **`check:parity`** 通过（含 React 自动派生的 F 层子集）。

`visualUncertain` 仅追加 **G 层 LCP** 留痕，**不**减免 1 或 4。

