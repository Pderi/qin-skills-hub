# 图表引擎对齐（Chart Engine Parity, CEP)

## 规则（P0）

| React 使用 | Vue 必须 |
|------------|----------|
| `echarts-for-react` / `ReactECharts` | `vue-echarts` + **同源 ECharts `option`** |
| `recharts` | `vue-echarts` 或 `recharts` 等价（须同数据结构） |
| **`framer-motion` 柱/列表**（如 `ProductUsageSection`） | **MOP**：CSS transition/keyframes + hover，见 [`global_shell_parity.md`](global_shell_parity.md) |

**禁止**：手写 SVG/polyline 冒充闭合 L4（记反模式 **L4-1**）。

**禁止**：把「大盘柱图无 tooltip」误判为「要接 ECharts」——先读 React 是否 `motion` 而非 `echarts`。

## 迁移步骤

1. 从 React 组件 **复制 `option` 对象**（含 `grid`、`series`、`tooltip`）。
2. 高度：使用 React `style={{ height: 'Npx' }}` 的 **N**（如 TrendChart `280px`）。
3. 颜色：保留 React `hsl(...)` / `productConfig.*.color` 字面量。
4. 在 `<Page>-l4-frame-table.md` 记录：图表区 height、grid.top/bottom。

## 依赖

目标工程须安装（与源 major 对齐）：

```bash
npm install echarts vue-echarts
```

`main.ts` 或组件内：`import VChart from 'vue-echarts'` + `import { use } from 'echarts/core'` 按需注册。

## 验收

- [ ] 折线 smooth、area gradient、symbolSize 6 与源 option 一致
- [ ] tooltip `trigger: 'axis'` 可触发（**dev 实测**，写入 `<Page>-interaction-checklist.md`）
- [ ] 图例区：若 React `legend.show: false` 且 header 有圆点图例，Vue 须同样布局
- [ ] 高度与 React `style.height` 一致（如 280px / 320px）
- [ ] **禁止** div 柱 / 静态 SVG 闭合 L4（L4-1、ILP-3）
