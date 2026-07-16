# P2-layout / Layout 壳转换检查清单（vue_v3 教训固化）

> **适用**：`batch-*-layout`、`T002`/`Layout.tsx` → `src/views/layout/index.vue` 及同类壳任务。  
> **目标**：侧栏/顶栏在 **Stage 3 批后** 即与 React 源码视觉接近，不依赖「后续 UI 组件 batch」补救壳层样式。

---

## 1. 失误根因摘要（为何用户觉得「样式差很多」）

| # | 根因类别 | 具体表现 | 责任阶段 |
|---|----------|----------|----------|
| R1 | **批次范围误解** | 用户用「整页」对比，但 batch-01 仅 Layout；右侧仍是 init 占位 Dashboard | 编排沟通 + 批后说明 |
| R2 | **图标栈错配** | React `lucide-react` 线型图标 → 误用 `@element-plus/icons-vue` 实心图标 | convert（Layout） |
| R3 | **Flex 布局抄错** | 一级菜单复用 `justify-between`，图标与文字被拉到两端；仅「带 Chevron 的父级」才应 space-between | convert（Layout） |
| R4 | **Tailwind 未落地** | 目标工程无 Tailwind 时删掉 `className`，未按 `UI_PARITY_BASELINE` 换算为 px/Less | convert（Layout） |
| R5 | **双壳叠套** | 保留 init 的 `header.vue` + 顶栏布局，与 React 侧栏+`Outlet` 结构不一致 | convert（Layout） |
| R6 | **内联样式/交互丢失** | `onMouseEnter`/`onMouseLeave` 改背景、`linear-gradient` 激活态未完整迁移 | convert（Layout） |
| R9 | **侧栏 hover 用 JS 写 style** | 路由切换后 `el.style.background` 残留；与 `.is-active` 白字叠成「灰底白字」、多项同时高亮假象 | convert（Layout）批后修 |
| R10 | **`router-link custom` + `prevent` 导航** | `href="#"` + `@click.prevent="navigate"` 在部分环境不触发 `navigate` → **侧栏完全点不动** | convert（Layout）热修 |
| R11 | **滚动归属未迁移（SCC）** | 只抄 `flex`+`min-h-screen`，未读 shadcn `Sidebar` 的 `fixed inset-y-0 h-svh`；壳层随 **document** 滚动 → **侧栏跟着动** | convert（Layout）；见 **`scroll_containment_parity.md`** |
| R12 | **路由名未注册（RNR）** | Layout 菜单 `router-link :to="{ name }"` 引用 **全部** routeKey，但 foundation 批 router 只注册 Dashboard → 父菜单展开即 **`No match for {"name":"…"}`**（渲染期抛错，非点击才触发） | convert（Layout + router）；见 **`runnable_navigation_triangle.md`** |
| R7 | **工具链误用** | 调用已移除的 `convertComponent()` 或 PowerShell 非 UTF-8 写文件导致中文损坏 | 智能体执行方式 |
| R8 | **批后验收缺失** | 未按「仅侧栏」对照 React 截图/源码即请用户确认 | convert 批后门禁 |

**结论**：R2–R6 属于 **Layout 批应一次做对**；R1/R8 属于 **流程与验收**；R7 属于 **执行纪律**。

---

## 2. 转换前（强制）

- [ ] 已读 **`convert_parity_gates.md`（CPG-C、CPG-S）** 与 ui-parity **`layout_shell_color_parity.md`（LSC）** — 侧栏 active/Logo 用 `--ksp-primary` 蓝，禁止 `#8b5cf6` 导航高亮
- [ ] 已读 **`spacing_shell_system.md`** + `analyze/SPACING_TOKEN_MAP.md` — Layout/页壳 spacing 用 CSS 变量
- [ ] 已读 `proj-context/analyze/UI_PARITY_BASELINE.md` 中 **Layout** 节（字号/间距/颜色/渐变）
- [ ] 已读 `INTERACTION_ANALYSIS.md` §Layout（`toggleMenu`、子菜单展开）
- [ ] 已读 React `Layout.tsx` **全文**（含 `menuItems`、inline style、hover 处理器）
- [ ] 已确认目标 **无 Tailwind** 时走 §3「无 Tailwind 换算」分支（勿假设「保留 class 即可」）
- [ ] 将向用户说明：**本批只交付壳层**；主内容区变化需等对应 **page batch**

---

## 3. 无 Tailwind 时的样式策略（P0）

初始化骨架通常 **未安装 Tailwind**。React 源若大量使用 `className="..."`：

1. **禁止** 删除全部 class 后只写粗糙 Less 占位。
2. **必须** 对照 `UI_PARITY_BASELINE.md` 或 `analyze/SPACING_TOKEN_MAP.md` 及下表，将关键 class **换算为 px** 写入 scoped Less 或 **全局 `--ksp-*` 变量**（页壳 padding **禁止**写 scoped，见 SSS）。

| React (Tailwind) | 落盘 |
|------------------|------|
| `w-64` | `width: 256px`（侧栏） |
| `px-6` | `padding-left/right: 24px` |
| `py-3` / `py-2.5` | `12px` / `10px` |
| `mx-2` | `margin-left/right: 8px` |
| `gap-3` | `gap: 12px` |
| `pl-14` | `padding-left: 56px`（子菜单） |
| `rounded-lg` | `border-radius: 8px` |
| `text-lg` / `text-sm` / `text-xs` | `18/14/12px` + 对应 line-height |
| `size-5` / `size-4` | 图标 `20px` / `16px` |

3. 若项目已配置 Tailwind：可 `className` → `class` **逐字保留**（见主 SKILL「像素级对齐」）。

---

## 4. 图标（P0）

| 规则 | 说明 |
|------|------|
| **与源一致** | React 使用 `lucide-react` → Vue 使用 **`@lucide/vue`**（同名组件），**禁止**在 Layout/壳层改用 Element Plus 图标代替 |
| **尺寸** | `size-5` → 20px；`size-4` → 16px；`stroke-width` 与源一致（通常 2） |
| **注册** | `import { LayoutDashboard, ... } from '@lucide/vue'`，template 用 `<component :is="icon" />` 或直接组件标签 |

业务页若统一 Element Plus 须在 **页面 batch** 单独约定；**壳层仍以 React 源图标库为准**。

---

## 5. 结构与 DOM（P0）

| 规则 | 说明 |
|------|------|
| **整文件替换** | **覆盖** `src/views/layout/index.vue`，勿在 init 的 `header + router-view` 外包一层 |
| **单壳** | 侧栏 `aside` + `main` 内仅 `<router-view />`，与 React `aside` + `<Outlet />` 同构 |
| **一级菜单** | `display: flex; justify-content: flex-start; gap: 12px`（图标+文字） |
| **父级可折叠项** | `justify-content: space-between`（左侧图标+文字，右侧 Chevron） |
| **子菜单** | `padding-left: 56px`；激活背景 `rgba(229, 231, 235, 1)`；**无**圆角（`border-radius: 0`） |
| **激活顶栏项** | 渐变 `linear-gradient(135deg, #8B5CF6 0%, #0077B6 100%)` + 可选左边框 3px |
| **毛玻璃侧栏** | `background: rgba(255,255,255,0.5)` + `backdrop-filter: blur(10px)` + `-webkit-backdrop-filter` |

---

## 6. 交互与文案（P0）

- [ ] `expandedMenus` 默认含「参数维护」（与 React `useState(new Set(["参数维护"]))` 一致）
- [ ] `toggleMenu` 行为与 React 一致
- [ ] 路由高亮：`useRoute()` + `pathname` 等价逻辑（含子路径 `startsWith`）
- [ ] 中文文案 UTF-8 落盘：`writeFileSafe` / Node `utf8`；**禁止** PowerShell 默认编码批量改中文文件
- [ ] hover 背景 `rgba(51, 52, 61, 0.05)` 在非激活态生效

### 6.1 侧栏菜单状态（P0 — 禁止 JS 改 style）

| 规则 | 说明 |
|------|------|
| **禁止** | `@mouseenter` / `@mouseleave` 里写 `e.currentTarget.style.background`（路由跳转时 mouseleave 常丢失，样式残留） |
| **必须** | 非激活 hover 用 Less：`.nav-item:hover:not(.is-active) { background: rgba(51,52,61,.05); }` |
| **激活态** | 仅用 class（`is-active` / `is-parent-active`），与 hover 选择器互斥（`:not(.is-active)`） |
| **导航方式** | **禁止** `router-link custom` + 内层 `<a href="#">` + `@click.prevent="navigate"`（易导致点击无反应） |
| **高亮判定** | **必须** 标准 `<router-link :to="..." :class="{ 'is-active': isLinkActive(to) }">`；`isLinkActive` 用 `useRoute().path` 与 `to` **normalize 后精确相等**（子路径用 `matchesPath` / `hasActiveChild`） |
| **批后** | `npm run dev` 连点 3 个一级菜单：URL 变化、主区有内容、任意时刻 **仅一项** 渐变激活；无「白字灰底」、无多项永久灰底 |

### 6.2 侧栏排版（P0 — SNP · 必读 TCP 子契约）

> **必读**：`../references/ui-parity/global_shell_parity.md`

| 规则 | 说明 |
|------|------|
| **一级菜单** | `.nav-label` → `--text-base`（16px）+ `--leading-base`；React **无** `text-sm` |
| **二级子菜单** | `.nav-child-label` → `--text-sm`（14px）+ `--leading-sm` |
| **禁止** | `.nav-item` / `.nav-child` 共用 `font-size: 14px` |
| **字栈** | 侧栏根加 `.ksp-tcp-sans`（对齐 React 默认 sans） |
| **批后** | DevTools：`.nav-label` **16px**、`.nav-child-label` **14px** |

落盘记录：`proj-context/ui-parity/layout-sidebar-tcp.md`。

### 6.3 滚动归属（P0 — SCC · 必读）

> **必读**：[`scroll_containment_parity.md`](scroll_containment_parity.md)

| 规则 | 说明 |
|------|------|
| **读源** | React `sidebar.tsx`：`fixed inset-y-0 h-svh` + `sidebar-gap`；不是「侧栏 div 在 flex 里」这么简单 |
| **壳层** | `.ksp-shell` → `height: 100vh` + `overflow: hidden`（**禁止**仅 `min-height: 100vh`） |
| **主区** | `.ksp-main` → `min-height: 0` + `overflow: hidden`；`.ksp-main__body` → **唯一** `overflow-y: auto` |
| **侧栏** | `height: 100%` + `overflow: hidden`；仅 `.ksp-sidebar__nav` 可 `overflow-y: auto` |
| **路由** | `mainBodyRef.scrollTo(0,0)`；**禁止**仅 `window.scrollTo` |
| **批后** | 拖主区滚动条时侧栏不动；窗口级滚动条不应带动侧栏 |

### 6.4 路由名注册（P0 — RNR · 必读）

> **必读**：[`../orchestrator/runnable_navigation_triangle.md`](../orchestrator/runnable_navigation_triangle.md)

| 规则 | 说明 |
|------|------|
| **读矩阵** | 从 `KSP_PATH_MATRIX.md` 路由菜单表提取 layout 将引用的 **全部** `routeKey` → `RNR` 集合 |
| **foundation 必注册** | `∀ n ∈ RNR` 须在 `router/index.ts` 存在 `name: n`；未迁页 → `component: stub`（`views/_stub/index.vue`） |
| **禁止** | 菜单引用 8 个 name、router 只注册 1 个；「P2-tail / assemble 再写路由」 |
| **批后** | dev 下 **展开** 每一组父菜单 → 控制台无 `No match for`；逐一点二级项 URL+主区有内容 |
| **留痕** | `T-FOUNDATION-parity.md` 附 RNR 表；`fidelityOverall` 含 **`rnr-ok`** |

P1 页批：将该 `name` 的 stub **替换** 为真实 `views/<feature>/index.vue`（见 RNT §5）。

---

## 7. 批后验收（请用户确认前必做）

智能体在对话中须说明：

1. **本批范围**：仅侧栏壳；右侧主区是否为占位页。
2. **对照项**：图标线型、菜单块 padding、激活渐变、侧栏宽度 256px、子菜单缩进、**SNP 一级 16px / 二级 14px**。
3. **建议用户**：`npm run dev` 硬刷新后 **只评侧栏**。

自检：

- [ ] `npx vite build` 通过
- [ ] `scanForGarbledText` 对 `layout/index.vue` 通过
- [ ] 无 `motion`/错误标签；SFC 顺序 template → script → style
- [ ] **SCC**：主区滚动时侧栏固定；`scroll_containment_parity.md` 清单已满足
- [ ] **RNR**：`router/index.ts` 已注册菜单引用的 **全部** `name`（未迁页为 stub）；dev 展开菜单无 `No match for`
- [ ] 更新 `convert-notes/T002-parity.md`（或对应 taskId）
- [ ] `CONVERT_BATCH_PROGRESS.md` 记录 `garbledScan: pass`

---

## 8. 与阶段 4 的边界

| Stage 3（本批）必须完成 | Stage 4 ui-parity 补强 |
|-------------------------|-------------------------|
| 侧栏结构、图标、间距、渐变、hover | 整应用壳 F.18、与业务页叠套检查 |
| 对照 React `Layout.tsx` | 对照 `UI_PARITY_TASKS` L3/L4 |
| 无双壳 | `UI_SHELL_INTEGRATION_CHECK.md` |

**禁止** 以「ui-parity 会修」为由在 Layout 批省略 §3–§6。
