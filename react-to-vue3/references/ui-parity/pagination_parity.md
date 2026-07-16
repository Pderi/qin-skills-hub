# 分页族对齐（Pagination Parity · PGN）

> **适用范围（P0）**：**仅 React 族 B** — shadcn 底栏 `@/components/ui/pagination` + 自定义 Button 页码。**不适用于** antd `Table` **表内集成** `pagination={{...}}`（族 A）；族 A 见 [`structure_first_ops_parity.md`](structure_first_ops_parity.md) **PFG**。  
> **F 层族**：React shadcn `@/components/ui/pagination` vs Vue `el-pagination`。  
> **根本问题**：EP 的 **`background`** 属性给每个页码加灰底，总宽度与视觉重量远大于 React **ghost 透明 + 仅 active primary**（`PaginationLink` `h-8 w-8` + `gap-1`）。

---

## 1. React 真值（shadcn）

| 项 | 值 |
|----|-----|
| 容器 | `PaginationContent` **`gap-1`** → 4px |
| 页码/箭头 | **`h-8 w-8 p-0`** → 32×32 |
| 非激活 | **ghost**，透明底，`hover:bg-accent` |
| 激活 | **`bg-primary text-primary-foreground`** |
| 省略 | `PaginationEllipsis` **32×32** |

**禁止**对照 Element Plus 文档默认皮直接 `background`。

---

## 2. Vue 误用与修复

| 误用 | 后果 | 修复 |
|------|------|------|
| `<el-pagination background>` | 非激活灰块、行更宽更厚 | **去掉 `background`** |
| 仅 `:deep` 改 32px 仍留 background | 灰底仍在 | **PGN-1**：去 prop + **`.ksp-pagination-ghost`** |
| 用 `el-pagination` 默认间距 | 大于 React gap-1 | `:deep` 或全局类压 **margin/gap 4px** |

### 推荐落盘

```vue
<el-pagination
  class="ksp-pagination-ghost tenant-pagination__pager"
  layout="prev, pager, next"
  ...
/>
```

**禁止** `background` prop（除非 React 源明确实心分页——本项目无此模式）。

---

## 3. 与 GLU / 双维闭合

- 属 **F 层 PGN**；`:deep` 只改尺寸 **不能**替代去 `background`（见 [`global_local_utility_parity.md`](global_local_utility_parity.md) GLU-4）。
- `check:parity` 自动规则：React 含 `ui/pagination` 且 Vue `el-pagination` 带 `background` → **FAIL**。

---

## 4. L4 必填行（含 ui/pagination 的页）

| 框体 | React Computed | Vue Computed |
|------|----------------|--------------|
| 页码钮 32×32 | height/width **32px** | `.el-pager li` **32px** |
| 非激活 background | **transparent** | **transparent**（非 #f4f4f5 灰块） |
|  pager 项间距 | gap **4px** 量级 | li margin ≤ **4px** |
| 激活色 | primary 蓝 | `--ksp-primary` |

---

## 5. 反模式

| ID | 反模式 |
|----|--------|
| PGN-1 | `background` + `:deep` 改尺寸即标 L4 ✅ |
| PGN-2 | 用 `el-pagination` 默认「每页条数」layout 替代 React 右侧独立 `Select`（结构不一致时） |
| PGN-3 | 未读 `PaginationSection.tsx` 全文件只迁 props |

---

## 6. 批前清单

- [ ] RST 已读 `PaginationSection` / 等价 Section
- [ ] Vue **无** `el-pagination` `background`
- [ ] 已套 **`.ksp-pagination-ghost`** 或等价 ghost 样式
- [ ] L4 含非激活 **background-color: transparent** Computed
