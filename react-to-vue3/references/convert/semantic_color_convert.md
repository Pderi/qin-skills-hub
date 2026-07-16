# Convert 阶段语义色（SCG · CPG-A / CPG-E）

> **总门禁**：[`convert_parity_gates.md`](convert_parity_gates.md)（每批必跑）。  
> 完整反模式表：**`../references/ui-parity/global_shell_parity.md`**。本节为 **Stage 3 写码分册**。

## 写任何业务 SFC 前（P0）

0. **RST 优先**：必读 [`react_source_strict_truth.md`](react_source_strict_truth.md) — 先读**本 task** React Section 全文，摘录本页 `Badge` / `productConfig`；**禁止**未摘录就套用他页 `productLineMap`（SCP-9）。
1. 打开 React `client/src/tailwind-theme.css`，记录 `--primary` / `--secondary`（本项目主色为 **hsl(217 91% 60%) 亮蓝**）。
2. **禁止**在业务组件使用 `#8b5cf6` 或 `layout` 的 `@primary` 紫作为按钮/标签/图表主色。
3. **禁止**用 `el-tag` 的 `type` **猜** React 语义色。仅当 React 该 Section 使用 shadcn `Badge variant` 时，才用 `badgeClass: 'ksp-badge--*'` + `<span class="ksp-badge">`；若 React 为 `productConfig.color` + 图标 → **页内专用 class**（如子账号 `.sub-account-product-tag--*`）。
4. `main.ts` 已引入的 `ksp-global.css` 提供 `--ksp-primary` 与 `.ksp-badge--*`；**勿**在单页重复定义另一套主色。

## 批后 grep 守门（建议）

```bash
# 业务目录不应出现侧栏紫（layout 侧栏除外）
rg "#8b5cf6" vue_test/src/views vue_test/src/components --glob "!**/layout/**"
# 同特性须扫全目录（示例：租户）
rg "#8b5cf6" vue_test/src/components/tenant-list vue_test/src/components/tenant-create vue_test/src/views/tenant-create
# 产品线映射不应再出现 EP type 字段名
rg "type: 'primary'|type: 'success'" vue_test/src --glob "*data.ts"
```

**SCP-8**：`scoped` 与全局主色 class 同元素时，须在 **组件 scoped** 写 `.is-active` / `.is-selected { border-color: var(--ksp-primary); … }`，勿只依赖 `ksp-global` 的 `.ksp-step-circle`。

命中 → 对照 React `Badge`/`Button` 改 `ksp-badge` 或 `--ksp-primary`。

## 与 ui-parity 衔接

convert 阶段即按 SCP 写；ui-parity L4 再验主按钮、蓝标签、分页 active 的 `background-color` 与 React Computed 一致。
