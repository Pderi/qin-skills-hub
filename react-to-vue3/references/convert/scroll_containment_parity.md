# 滚动归属契约（Scroll Containment Parity, SCC）

> **适用**：Layout 壳、任意「侧栏 + 主区」后台布局；React 使用 shadcn `Sidebar` / Ant Design `Layout` / MUI `Drawer` 等组件库壳时 **必读**。

## 通用底层原因（不只「侧栏跟着滚」）

迁移壳层时，模型常只复制 **可见 DOM 树**（`aside` + `main`、flex、颜色、宽度），却忽略 **谁持有滚动条**（scroll owner）。

| 层级 | 含义 | 漏迁移时的典型后果 |
|------|------|-------------------|
| **几何** | 宽高、flex 方向、间距 | 看起来「结构对了」 |
| **滚动归属** | `overflow` 落在哪一层；`fixed`/`sticky`/`h-svh` | **document 滚动** → 侧栏/顶栏一起动 |
| **滚动复位** | 路由切换滚谁：`window` vs 主区容器 | 切页后主区不在顶部 |

React 本项目的真值（`components/ui/sidebar.tsx`）：

- 外层：`flex min-h-svh`
- 侧栏容器：`fixed inset-y-0 h-svh`（**不参与文档流纵向滚动**）
- 主区：占满剩余宽度，内容在 **主区内部** 滚动

Vue 若只写：

```less
.ksp-shell { display: flex; min-height: 100vh; }
.ksp-main__body { overflow: auto; }
```

当业务页总高度 **超过视口** 时，`min-height` 允许壳层 **继续长高** → 溢出落到 `html/body` → 用户拖 **窗口滚动条** 时 **整页（含侧栏）一起移动**。这不是「侧栏没写 position:fixed」单点问题，而是 **未建立滚动边界链**。

## 反模式（禁止）

| # | 反模式 | 为何错 |
|---|--------|--------|
| 1 | 壳层仅 `min-height: 100vh`，无 `height` + `overflow: hidden` | 文档成为默认滚动容器 |
| 2 | 主区 `overflow: auto` 但父级无 `min-height: 0` | flex 子项无法收缩，overflow 不生效 |
| 3 | 路由切换 `window.scrollTo(0,0)` | 主区在滚、window 不滚时无效；且强化 document 滚动习惯 |
| 4 | 侧栏 `position: fixed` 但未给主区 `margin-left` / 未留 gap | 主区被侧栏遮挡（本仓库用 flex 列宽，不用 fixed 亦可，但须 SCC 闭合） |
| 5 | 只抄 React JSX 标签名，不读组件库源码里的 `fixed`/`h-svh`/`SidebarProvider` | 丢失滚动契约 |

## 标准落盘（无 Tailwind · flex 方案）

与 `fixed + margin` 等价、实现更简单的 **视口锁定 flex 方案**（`views/layout/index.vue`）：

```less
.ksp-shell {
  display: flex;
  height: 100vh;
  max-height: 100vh;
  overflow: hidden; /* 禁止文档级滚动 */
}
.ksp-sidebar {
  flex-shrink: 0;
  height: 100%;
  overflow: hidden; /* 侧栏自身不跟主区滚 */
}
.ksp-sidebar__nav {
  flex: 1;
  overflow-y: auto; /* 仅菜单过长时侧栏内部滚 */
}
.ksp-main {
  flex: 1;
  min-width: 0;
  min-height: 0; /* flex 子项可收缩 — SCC 关键 */
  overflow: hidden;
}
.ksp-main__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto; /* 唯一主内容滚动条 */
}
```

脚本：

```ts
const mainBodyRef = ref<HTMLElement | null>(null)
watch(() => route.path, () => mainBodyRef.value?.scrollTo(0, 0))
```

## 转换前检查（P0）

- [ ] 已读 React Layout **及其 UI 库壳组件**（如 `sidebar.tsx`）中的 `fixed` / `sticky` / `h-svh` / `overflow`
- [ ] 已明确 **主滚动容器** 选择器（如 `.ksp-main__body`）
- [ ] 已禁止壳层使用仅 `min-height` 而无 `overflow: hidden` 的「假全屏」

## 批后验收

- [ ] `npm run dev`：主区内容拉高后，拖 **主区右侧** 滚动条，**侧栏不动**
- [ ] 窗口最右侧 **无** 整页滚动条（或拖动窗口滚动条时侧栏不应移动）
- [ ] 切换路由后，**主区**回顶（非仅 window）

## 与 ui-parity 边界

- **Stage 3（convert）**：必须闭合 SCC；属壳层结构，不是「后续 ui-parity 再修」
- **Stage 4**：仅做间距/颜色时 **不得** 拆掉 `overflow: hidden` 链
