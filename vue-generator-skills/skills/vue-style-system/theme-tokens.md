# Theme Tokens（v1.2）

## theme-a（蓝灰科技）

```css
:root[data-theme='theme-a'] {
  --color-bg-page: #f9fafb;
  --color-bg-card: #ffffff;
  --color-bg-query-card: #f8faff;
  --color-bg-table-card: #fcfdff;
  --color-primary: #4f46e5;
  --color-primary-hover: #4338ca;
  --color-text-main: #111827;
  --color-text-sub: #4b5563;
  --color-text-muted: #6b7280;
  --color-border: #e5e7eb;
  --color-table-header: #f8fafc;
  --color-status-success-bg: #dcfce7;
  --color-status-success-text: #166534;
  --color-status-neutral-bg: #f3f4f6;
  --color-status-neutral-text: #4b5563;
  --color-status-warning-bg: #fef9c3;
  --color-status-warning-text: #854d0e;
  --color-status-danger-bg: #fee2e2;
  --color-status-danger-text: #991b1b;
  --color-alert-red-bg: #fee2e2;
  --color-alert-red-text: #991b1b;
  --color-alert-red-border: #fca5a5;
  --color-alert-orange-bg: #ffedd5;
  --color-alert-orange-text: #9a3412;
  --color-alert-orange-border: #fdba74;
  --color-alert-yellow-bg: #fef9c3;
  --color-alert-yellow-text: #854d0e;
  --color-alert-yellow-border: #fde047;
  --shadow-card: 0 1px 4px rgba(17, 24, 39, 0.04);
}
```

## theme-b（米白红金）

```css
:root[data-theme='theme-b'] {
  --color-bg-page: #f6f3ed;
  --color-bg-card: #ffffff;
  --color-bg-query-card: #faf8f4;
  --color-bg-table-card: #fdfcfa;
  --color-primary: #b7231f;
  --color-primary-hover: #9a1e1a;
  --color-primary-soft: #f8e8e5;
  --color-text-main: #2d2a26;
  --color-text-sub: #7a746d;
  --color-text-muted: #a39d96;
  --color-border: rgba(76, 61, 40, 0.14);
  --color-table-header: #f5f2ec;
  --color-status-success-bg: #dcfce7;
  --color-status-success-text: #166534;
  --color-status-neutral-bg: #f3f4f6;
  --color-status-neutral-text: #4b5563;
  --color-status-warning-bg: #fef9c3;
  --color-status-warning-text: #854d0e;
  --color-status-danger-bg: #fee2e2;
  --color-status-danger-text: #991b1b;
  --color-alert-red-bg: #fee2e2;
  --color-alert-red-text: #991b1b;
  --color-alert-red-border: #fca5a5;
  --color-alert-orange-bg: #ffedd5;
  --color-alert-orange-text: #9a3412;
  --color-alert-orange-border: #fdba74;
  --color-alert-yellow-bg: #fef9c3;
  --color-alert-yellow-text: #854d0e;
  --color-alert-yellow-border: #fde047;
  --shadow-card: 0 1px 6px rgba(76, 61, 40, 0.08);
}
```

> theme-b 在 theme-a 基础上覆盖主色、背景、文字、边框、阴影，状态色和告警色保持一致以确保可读性。

## 通用尺寸 Token

```css
:root {
  --space-page: 16px;
  --space-block: 16px;
  --space-card-inner: 14px;
  --radius-card: 12px;
  --radius-control: 8px;
  --height-control: 32px;
  --height-control-lg: 36px;
  --font-title: 18px;
  --font-body: 13px;
  --font-sub: 12px;
}
```
