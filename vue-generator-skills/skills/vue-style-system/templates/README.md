# vue-style-system templates

本目录提供“统一风格”的最小模板资产，建议按以下优先级复用：

1. 先落 `theme-tokens.css.tpl`（统一 token）
2. 再落 `dashboard-shell.vue.tpl`（统一骨架）
3. 最后按业务扩展内容区

## 模板清单

- `theme-tokens.css.tpl`：A/B 主题变量
- `dashboard-shell.vue.tpl`：看板骨架（header/nav/content + kpi/panel）

## 注意事项

- 结构可扩展，但区块顺序不改。
- 颜色统一引用 token，不直接写 hex 到业务页面。
