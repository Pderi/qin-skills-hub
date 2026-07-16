# 视觉对比验证（Playwright + 像素 diff）

## 依赖

在以下**任一**目录安装相同三件套后，`verifyProject` / `verifyProjectVisual` 会自动从该目录的 `node_modules` 解析（按顺序尝试：Vue 项目根 → React 项目根 → `ksp-verifier` 本目录）：

```bash
npm install playwright pixelmatch pngjs
```

首次使用 Playwright 需安装 Chromium（体积较大，建议在 CI 缓存）：

```bash
npx playwright install chromium
```

或在 `ksp-verifier` 目录：

```bash
npm run install-browsers
```

## 通过 Skill / 脚本自动安装（可选）

导出函数 **`installVerifierVisualDeps(opts?)`**：在指定目录（默认 `ksp-verifier` 技能根，须已有 `package.json`）执行：

1. `npm install playwright pixelmatch pngjs --save`
2. 默认再执行 `npx playwright install chromium`（可用 `installPlaywrightBrowsers: false` 跳过）

或在 **`verifyProject`** / **`verifyProjectVisual`** 的 options 里设置：

| 选项 | 说明 |
|------|------|
| `autoInstallVisualDeps: true` | 首次解析不到三件套时，在 `visualDepsInstallRoot`（默认 ksp-verifier 根）自动执行上述安装并重试解析 |
| `visualDepsInstallRoot` | 自定义安装目录（须含 `package.json`） |
| `autoInstallPlaywrightBrowsers: false` | 仅 npm 包，不下载 Chromium（需环境已有浏览器或后续手动安装） |
| `visualDepsNpmTimeoutMs` | npm 超时，默认 `300000` |

**注意**：自动安装会改磁盘上的 `package.json` / `package-lock.json`、下载浏览器，需网络与 npm 权限；CI 中请显式开启并缓存。若自动安装后仍解析失败，`verifyProject` 会将视觉项标为 **未通过**（`passed: false`），以便与「未尝试自动安装时仅跳过」区分。

## 调用方式

在 `verifyProject(vueProjectPath, options)` 中传入：

| 选项 | 说明 |
|------|------|
| `reactProjectPath` | 源 React 项目根路径（与 `package.json` 同级） |
| `reactDevPort` | React 侧 dev 端口，默认 `5174` |
| `vueDevPort` | Vue 侧 dev 端口；未传时使用 `runtimePort`，再否则 `5173` |
| `visualRoutes` | 要对比的路由路径列表，默认 `['/']` |
| `visualDiffThresholdPercent` | 单页通过阈值（差异像素占比 %），默认 `1`（与 DOM 阈值一致） |
| `visualViewportWidth` / `visualViewportHeight` | 视口，默认 `1280` × `720` |
| `visualNavigationTimeoutMs` | 导航超时，默认 `45000` |
| `skipVisual: true` | 完全跳过视觉步骤 |
| `autoInstallVisualDeps` | 为 `true` 时，缺失依赖则在 `visualDepsInstallRoot`（默认 ksp-verifier 技能根）自动 `npm install` 并重试；失败则视觉项 `passed: false` |
| `visualDepsInstallRoot` | 自定义安装目录（须含 `package.json`），默认 ksp-verifier 技能根 |
| `autoInstallPlaywrightBrowsers` | 设为 `false` 可跳过 `playwright install chromium` |
| `visualDepsNpmTimeoutMs` | npm 安装超时（毫秒），默认 `300000` |

未配置 `reactProjectPath` 且未 `skipVisual` 时，仍会生成「已跳过自动视觉对比」的说明性结果，不阻断总通过（与此前占位语义一致）。

也可单独调用 **`installVerifierVisualDeps()`** 或 **`verifyProjectVisual(...)`**。

## 产出

截图与差异图写入 Vue 项目根下：

- `migration-screenshots/react/{route}.png`
- `migration-screenshots/vue/{route}.png`
- `migration-screenshots/diff/{route}_diff.png`（红色标出差异区域）

路由中的 `/` 会编码为文件名安全片段。

## 判定

对每一路由：使用 `pixelmatch` 在固定视口截图上计算差异像素占比；**低于阈值**则该页通过。全部路由通过则视觉总项为通过；`avgDiffRate` / `maxDiffRate` 为各页差异率均值与最大值。
