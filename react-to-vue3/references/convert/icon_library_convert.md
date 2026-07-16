# Convert 阶段图标库（ICG · CPG-B）

> **总门禁**：[`convert_parity_gates.md`](convert_parity_gates.md)。  
> 全文：**`../references/ui-parity/global_shell_parity.md`**

## 写码规则（P0）

1. React `import { Eye, ... } from 'lucide-react'` → Vue **`components/icons/LucideIcon.vue`**（`:name`）或已登记的 Lucide SFC，**禁止** `import { View } from '@element-plus/icons-vue'`。
2. `el-button :icon="X"` 仅当 X 已与 React 同形确认；否则用默认插槽 `<el-icon><LucideEye /></el-icon>`。
3. 操作列 ghost 按钮加 `class="ksp-action-icon-btn"`（`ksp-global.css`）。

## 批后 grep

```bash
rg ":icon=\"View\"|import \\{ View" vue_test/src --glob "*.vue"
rg "MoreFilled" vue_test/src/components/tenant-list
```

命中 tenant-list / 平台页 → 改为 Lucide SFC。
