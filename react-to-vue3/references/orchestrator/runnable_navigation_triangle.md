# 可运行导航三角（Runnable Navigation Triangle, RNT）

> 版本: 1.0.0 | 归属: convert / foundation / P1 页批  
> **P0**：Layout 菜单、`router/index.ts`、页面 SFC 三者 **路由名必须同步**；缺一角即 dev 崩溃或主区空白。

---

## 1. 最底层根因（为何 `No match for {"name":"…"}`）

| 层 | 事实 |
|----|------|
| **Vue Router 机制** | `<router-link :to="{ name }">` 在 **组件渲染时** 即调用 `router.resolve()`（计算 `isActive`、href 等），**不要求用户点击** |
| **Layout 批行为** | foundation 批从 React `App.tsx` **一次性复制** 全部 `menuItems`，子项多为 `router-link` + `name: routeKey` |
| **旧 Skill 假设** | 「P1 批后路由增量」「P2-tail 再注册路由」→ 在 batch-01 与 batch-02 之间，**多数 `name` 尚未注册** |
| **触发条件** | 父菜单 **展开**（默认常展开首组）→ 未注册子项出现在 DOM → **立即抛** `Uncaught (in promise) Error: No match for {"name":"…"}` |
| **与「空白主区」区别** | 未注册但 **未渲染** `router-link` 时可能静默；一旦渲染即 **硬错误**，比「点了才空白」更严重 |

**结论**：不是 batch-02 写坏了页面，而是 **「菜单引用全集 routeKey」与「路由表渐进注册」之间的时序悖论**。

---

## 2. 导航三角（三顶点必须闭合）

```text
        ┌─────────────────────────────────────┐
        │  A. layout/index.vue 菜单 to.name   │
        └──────────────┬──────────────────────┘
                       │ 集合相等（见 §3）
        ┌──────────────┴──────────────────────┐
        │  B. router/index.ts 每条 name+path  │
        └──────────────┬──────────────────────┘
                       │ component 指向
        ┌──────────────┴──────────────────────┐
        │  C. views/<feature>/index.vue 或 stub │
        └─────────────────────────────────────┘
```

| 顶点 | 来源 | 闭合时机 |
|------|------|----------|
| **A** | React 侧栏 / `KSP_PATH_MATRIX.md` 路由菜单表 | foundation 批写 Layout 时确定全集 |
| **B** | `src/router/index.ts` 路由表 | **foundation 批末** 须注册 **A 中每一个 name** |
| **C** | 真实页 SFC 或 **占位 stub** | foundation：未迁页用 stub；P1 批：**替换** 对应 stub 为真实页 |

---

## 3. RNR 不变式（Route Name Registry · P0）

**定义**：`RNR = { name | layout 菜单（含二级）引用的 route name }`

**不变式**（foundation 批 `passed` 前必须满足）：

```text
∀ n ∈ RNR  ⇒  ∃ entry ∈ router/index.ts  where entry.name === n
```

| 页面状态 | `component` 指向 | 说明 |
|----------|------------------|------|
| 尚未 convert | `@/views/_stub/index.vue`（或 batch 内等价占位） | **允许**；须 dev 可点、无 console 抛错 |
| 本批 P1 刚完成 | 本批真实 `@/views/<feature>/index.vue` | **替换** stub，勿重复注册新 name |
| P2-tail | 守卫 / 默认重定向 / meta 收敛 | **不是** 首次注册业务 route name 的时机 |

**禁止**：

- foundation 批只注册 `Dashboard`，菜单却引用 8 个 `name`
- 以「assemble / batch-10-tail 会写路由」跳过 foundation RNR
- P1 批只写 `views/*.vue` 不更新 router（→ 主区空白，无抛错但不可运行）

---

## 4. foundation 批执行清单（batch-01 · 固定）

在 `layout/index.vue` 落盘 **之后、请用户确认之前**：

1. 从 `analyze/KSP_PATH_MATRIX.md`「路由菜单映射」或 React `App.tsx` `menuItems` 提取 **全部** `routeKey` → 写入 `RNR` 列表（可附在 `T-FOUNDATION-parity.md`）。
2. 对 `RNR` 中每个 `name`：
   - 若尚无真实页 → 在 `router/index.ts` 注册，`path` 与矩阵一致，`component` → stub；
   - 若 init 已有 `Dashboard` 等占位 → 保留或合并，**不得** 与菜单 `name` 不一致。
3. **自检**（Agent 必须执行，不可只写 build）：
   ```text
   npm run dev
   → 展开每一组含 router-link 的父菜单
   → 控制台无 "No match for"
   → 逐一点击每个二级菜单：URL 变化 + 主区有内容（stub 或真实页）
   ```
4. `T-FOUNDATION-parity.md` 增加 **RNR 表**：| name | path | component | stub/real |
5. `fidelityOverall` 增加 **`rnr-ok`**（与 `typography-base-ok` 并列，foundation 批必含）。

---

## 5. P1 页批执行清单（增量 = 替换 stub）

P1 批 **路由增量** 的准确含义：

| 步骤 | 动作 |
|------|------|
| 1 | 写真实 `views/<feature>/index.vue` + IST 子组件 |
| 2 | 在 `router/index.ts` 把该 `name` 的 `component` 从 `stub` **改为** 真实 import |
| 3 | 核对 `layout` 菜单 `to.name` 与矩阵一致（通常 batch-01 已对齐，仅抽检） |
| 4 | dev：从侧栏进入本页，非 stub 文案 |

**禁止**：P1 批新增第二个同名路由；禁止只写 SFC 不改 router。

---

## 6. P2-tail 边界（纠正旧表述）

| P2-tail **负责** | P2-tail **不负责** |
|------------------|-------------------|
| `router/hooks.ts` 守卫、登录态 | 首次注册 layout 菜单引用的 `name` |
| 默认重定向、`meta.title` 收敛 | 用「tail 才写路由」解释 foundation 未注册 |
| API 模块、`config.js` 对齐 | 替代 foundation RNR stub |

若 analyze 有独立 `type: route` task，其内容是 **守卫/表结构整理**，不是推迟 RNR。

---

## 7. 占位 stub 约定（推荐）

| 项 | 约定 |
|----|------|
| 路径 | `src/views/_stub/index.vue`（单文件复用） |
| 展示 | 显示 `route.name` +「迁移中」文案即可 |
| 样式 | 最小 `el-card`，勿仿业务页 |
| 生命周期 | 对应 P1 批 `passed` 后 **删除对该 name 的 stub 引用**（文件可保留供其他 name 共用） |

init 骨架可选预置 `_stub` + 空 `RNR`；**foundation 批负责填满 RNR**。

---

## 8. 批后验收对照

| 症状 | 根因 | 对策 |
|------|------|------|
| `No match for {"name":"X"}` | A 有 X，B 无 X | foundation 补 stub 路由 |
| 点击菜单 URL 不变 | R10：`router-link custom`+`prevent` | `convert_layout_shell_checklist` §6.1 |
| URL 变、主区空白 | C 缺失或 router 未指向 SFC | P1 批改 router `component` |
| build 过、dev 一点就红 | 未做 §4.3 dev 展开菜单自检 | foundation/P1 批后必跑 |

---

## 9. 关联文档

- [`convert_batch_workflow.md`](convert_batch_workflow.md) §5.1（foundation）、§5 步骤 3.3（P1）
- [`convert_layout_shell_checklist.md`](../convert/convert_layout_shell_checklist.md) §6.4（R12）
- [`convert_parity_gates.md`](../convert/convert_parity_gates.md) **CPG-L / RNR**
- [`ksp_path_mapping.md`](../convert/ksp_path_mapping.md) §3 矩阵菜单表
