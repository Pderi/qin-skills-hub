/**
 * Project Initializer - 项目骨架初始化器
 * @version 2.1.0
 * @author KSP AI Team
 *
 * 迁移流水线第一阶段，自动创建符合编码规范的Vue3+TS项目完整骨架。
 * 生成标准目录、配置文件、基础框架文件，无需人工干预。
 *
 * 核心原则：
 * - 100%规范驱动：目录结构、配置模板全部从ksp-spec获取
 * - 零业务代码：只生成纯净标准项目骨架
 * - 强制格式化：所有生成文件对齐Prettier规范
 *
 * 2.1企业级增强：
 * - [修复] initLogs/runtimeConfig从模块级全局改为实例级，解决并发安全问题
 * - [修复] dirStructure返回实际创建的目录而非文件父目录
 * - [修复] vite.config.ts使用import.meta.url替代__dirname（ESM兼容）
 * - [修复] 硬编码"合规管理系统"改为动态projectName
 * - [修复] ksp.config.json自定义依赖/目录/文件功能实际生效
 * - [修复] loadInitConfig支持顶层InitConfig结构
 * - [修复] components/index.ts按PascalCase注册组件
 * - [修复] request.ts中apiCnfig拼写错误→apiConfig
 * - [修复] request.ts中三元表达式res.data !== undefined ? res : res简化
 * - [增强] 新增src/hooks目录（composables）
 * - [增强] 新增.editorconfig文件
 * - [增强] 新增.env.development/.env.production环境变量文件
 * - [增强] package.json新增type-check脚本
 * - [增强] 空目录添加.gitkeep
 * - [增强] store/index.ts类型更精确
 * - [清理] 移除未使用的generateId死代码
 * - [清理] 步骤编号与SKILL.md对齐
 *
 * 依赖：ksp-spec（规范源）、ksp-utils（工具库）、ksp-verifier（验证引擎）
 */

import * as fs from 'fs'
import * as path from 'path'
import { KspValidator } from '../utils/ksp-utils'

// ============================================================================
// 类型定义
// ============================================================================

/** 环境检查结果 */
interface EnvironmentCheck {
  nodeOk: boolean
  nodeVersion: string
  npmOk: boolean
  npmVersion: string
  gitOk: boolean
  gitVersion: string
  allPassed: boolean
  warnings: string[]
}

/** ksp.config.json 自定义模板配置 */
interface InitConfig {
  projectName?: string
  includeDevcontainer?: boolean
  skipGitInit?: boolean
  /** 为 true 时跳过「npm install + vite build」门禁（离线/CI 无网场景）；默认执行以尽早发现骨架错误 */
  skipPostInitInstallBuild?: boolean
  customDependencies?: Record<string, string>
  customDevDependencies?: Record<string, string>
  customDirectories?: string[]
  customFiles?: Array<{ path: string; template: string }>
}

/** 初始化结果（v2.1: 增加 traceId、logs、envCheck） */
interface InitResult {
  success: boolean
  targetPath: string
  dirStructure: string[]
  createdFiles: string[]
  message: string
  /** v2.1: 全链路追踪ID */
  traceId: string
  /** v2.1: 操作日志 */
  logs: string[]
  /** v2.1: 环境检查结果 */
  envCheck?: EnvironmentCheck
  /** v2.1: git是否已初始化 */
  gitInitialized?: boolean
  /** v2.2: npm install + vite build 门禁结果 */
  postInitGate?: { skipped: boolean; passed?: boolean; detail: string }
}

/** 文件生成项 */
interface FileTemplate {
  path: string
  content: string
  description: string
}

/** 初始化器实例状态（解决并发安全） */
interface InitializerState {
  traceId: string
  logs: string[]
  config: InitConfig
  projectName: string
}

// ============================================================================
// 常量：标准目录列表（源自ksp-spec DIRECTORY_SPEC）
// ============================================================================

/**
 * 标准目录列表
 * 数据来源：ksp-spec.getSpecModule('directory').entries
 * 此处保持与ksp-spec完全一致，确保独立可用
 */
const KSP_DIRECTORIES: string[] = [
  'build',
  'public',
  'src',
  'src/api',
  'src/assets',
  'src/components',
  'src/config',
  'src/hooks',
  'src/router',
  'src/store',
  'src/store/modules',
  'src/utils',
  'src/views',
  'src/views/layout',
  'src/views/dashboard',
  'src/ksp-shims',
  'src/svg-icon',
]

/**
 * 标准必需文件列表
 * 数据来源：ksp-spec.getSpecModule('directory').entries.filter(e => e.required)
 */
const KSP_REQUIRED_FILES: string[] = [
  'build/cdn.ts',
  'public/config.js',
  'index.html',
  'vite.config.ts',
  'package.json',
  'tsconfig.json',
  '.prettierrc',
  '.eslintrc.cjs',
  '.gitignore',
  '.editorconfig',
  '.env.development',
  '.env.production',
  'src/vite-env.d.ts',
  'src/api/index.ts',
  'src/assets/base.css',
  'src/components/index.ts',
  'src/config/index.ts',
  'src/router/index.ts',
  'src/router/hooks.ts',
  'src/store/index.ts',
  'src/utils/request.ts',
  'src/utils/index.ts',
  'src/views/layout/index.vue',
  'src/views/layout/header.vue',
  'src/App.vue',
  'src/lib.ts',
  'src/main.ts',
  'src/views/dashboard/index.vue',
  'src/ksp-shims/KspBasePlus.ts',
  'src/ksp-shims/ksaComponents.ts',
]

/** 需要 .gitkeep 的空目录 */
const GITKEEP_DIRS: string[] = [
  'src/svg-icon',
  'src/hooks',
  'src/store/modules',
]

// ============================================================================
// 辅助函数
// ============================================================================

/** 生成 traceId */
function generateTraceId(): string {
  return `ksp-init_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 10)}`
}

/** 格式化时间戳 */
function formatTimestamp(): string {
  return new Date().toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/** 确保目录存在 */
async function ensureDir(dirPath: string): Promise<void> {
  await fs.promises.mkdir(dirPath, { recursive: true })
}

/** 写入文件 */
async function writeFile(filePath: string, content: string): Promise<void> {
  const dir = path.dirname(filePath)
  await ensureDir(dir)
  const norm = filePath.replace(/\\/g, '/')
  const isKspBasePlusShim = norm.includes('ksp-shims/KspBasePlus.ts')
  KspValidator.enforceKspFileCompliance(
    filePath,
    content,
    isKspBasePlusShim ? { excludedRules: ['路由规范'] } : undefined
  )
  await fs.promises.writeFile(filePath, content, 'utf-8')
}

/** 检查路径是否存在 */
async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.promises.access(targetPath)
    return true
  } catch {
    return false
  }
}

/**
 * 安装依赖并执行生产构建，作为初始化门禁（捕获 import 解析、CDN 外置、路由文件缺失等错误）。
 */
async function runPostInitInstallAndBuild(targetPath: string): Promise<{ ok: boolean; detail: string }> {
  const { exec } = await import('child_process')
  const { promisify } = await import('util')
  const execFile = promisify(exec)
  const opts = {
    cwd: targetPath,
    maxBuffer: 20 * 1024 * 1024,
    timeout: 600_000,
    env: { ...process.env, CI: process.env.CI || 'false' },
  }
  try {
    await execFile('npm install', opts)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, detail: `npm install 失败: ${msg}` }
  }
  try {
    await execFile('npx vite build', { ...opts, timeout: 300_000 })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, detail: `vite build 失败: ${msg}` }
  }
  return { ok: true, detail: 'npm install 与 npx vite build 均已通过' }
}

/** 简易版本号比较（x.y.z 格式） */
function compareVersion(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(Number)
  const parts2 = v2.split('.').map(Number)
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const a = parts1[i] || 0
    const b = parts2[i] || 0
    if (a > b) return 1
    if (a < b) return -1
  }
  return 0
}

/** 将文件名转为PascalCase组件名 */
function toPascalCase(str: string): string {
  return str
    .replace(/[-_.](\w)/g, (_, c) => c.toUpperCase())
    .replace(/^(\w)/, (_, c) => c.toUpperCase())
}

// ============================================================================
// v2.1 环境预检
// ============================================================================

/** 最小 Node.js 版本要求 */
const MIN_NODE_VERSION = '18.0.0'
/** 最小 npm 版本要求 */
const MIN_NPM_VERSION = '9.0.0'

/**
 * 检查 Node.js / npm / git 环境
 * 返回详细检测结果，不阻断流程，只报告警告
 */
async function checkEnvironment(): Promise<EnvironmentCheck> {
  const warnings: string[] = []
  let nodeOk = false, npmOk = false, gitOk = false
  let nodeVersion = '未检测', npmVersion = '未检测', gitVersion = '未检测'

  const { exec } = await import('child_process')
  const execAsync = (cmd: string): Promise<string> =>
    new Promise((resolve) => {
      exec(cmd, { timeout: 5000 }, (err, stdout) => {
        if (err) resolve('')
        else resolve(stdout.trim())
      })
    })

  // Node.js
  const nodeOut = await execAsync('node --version')
  if (nodeOut) {
    nodeVersion = nodeOut.replace('v', '')
    nodeOk = compareVersion(nodeVersion, MIN_NODE_VERSION) >= 0
    if (!nodeOk) warnings.push(`Node.js ${nodeVersion} < ${MIN_NODE_VERSION}，建议升级`)
  } else {
    warnings.push('Node.js 未安装')
  }

  // npm
  const npmOut = await execAsync('npm --version')
  if (npmOut) {
    npmVersion = npmOut.replace('v', '')
    npmOk = compareVersion(npmVersion, MIN_NPM_VERSION) >= 0
    if (!npmOk) warnings.push(`npm ${npmVersion} < ${MIN_NPM_VERSION}，建议升级`)
  } else {
    warnings.push('npm 未安装')
  }

  // git
  const gitOut = await execAsync('git --version')
  if (gitOut) {
    gitVersion = gitOut.replace(/git version /i, '').split('\n')[0].trim()
    gitOk = true
  } else {
    warnings.push('git 未安装，跳过仓库初始化')
  }

  return {
    nodeOk, nodeVersion, npmOk, npmVersion, gitOk, gitVersion,
    allPassed: nodeOk && npmOk,
    warnings,
  }
}

// ============================================================================
// v2.1 ksp.config.json 加载
// ============================================================================

const defaultInitConfig: InitConfig = {
  includeDevcontainer: false,
  skipGitInit: false,
}

/**
 * 加载 ksp.config.json
 * 支持两种结构：
 * 1. { "initializer": { ...InitConfig } } — 嵌套结构
 * 2. { ...InitConfig } — 顶层结构（优先）
 */
async function loadInitConfig(targetPath: string): Promise<InitConfig> {
  const configPaths = [
    path.join(targetPath, 'ksp.config.json'),
    path.join(process.cwd(), 'ksp.config.json'),
  ]

  for (const p of configPaths) {
    try {
      if (await pathExists(p)) {
        const content = await fs.promises.readFile(p, 'utf-8')
        const parsed = JSON.parse(content)
        // 优先使用顶层结构，兼容嵌套结构
        const configData = parsed.initializer || parsed
        if (configData && typeof configData === 'object') {
          return { ...defaultInitConfig, ...configData }
        }
      }
    } catch { /* 使用默认配置 */ }
  }

  return { ...defaultInitConfig }
}

// ============================================================================
// v2.1 文档模板
// ============================================================================

function getReadmeTemplate(projectName: string): string {
  return `# ${projectName}

> 基于 Vue3 标准骨架自动生成

## 技术栈

- **Vue** ^3.4.0 — 渐进式JavaScript框架
- **Vue Router** ^4.3.0 — 官方路由管理器
- **Pinia** ^2.1.0 — 直观的状态管理
- **Element Plus** ^2.7.0 — 企业级UI组件库
- **Vite** ^5.4.0 — 下一代前端构建工具
- **TypeScript** ^5.5.0 — JavaScript超集

## 快速开始

\`\`\`bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 类型检查
npm run type-check

# 预览构建结果
npm run preview
\`\`\`

## 初始化门禁（默认）

初始化完成后，流水线会在目标目录执行 **npm install** 与 **npx vite build**，用于尽早发现依赖解析、CDN 外置、路由与 shim 缺失等问题。离线或 CI 无网络时，可在项目根 **ksp.config.json** 顶层或 \`initializer\` 嵌套中设置：

\`\`\`json
{ "skipPostInitInstallBuild": true }
\`\`\`

跳过门禁后，请务必本地执行 \`npm install\` 与 \`npx vite build\` 自检。

## 项目结构

\`\`\`
src/
├── api/           # API接口定义
├── assets/        # 静态资源
├── components/    # 公共组件
├── config/        # 配置文件
├── hooks/         # 组合式函数（composables）
├── ksp-shims/     # 本地 KspBasePlus / ksaComponents 占位（Vite alias）
├── router/        # 路由配置
├── store/         # Pinia状态管理
├── utils/         # 工具函数
└── views/         # 页面视图
    ├── layout/    # 布局组件
    └── dashboard/ # 与路由表示例页
\`\`\`

## 开发规范

本项目严格遵循 **Vue3 编码规范**（与迁移流水线中的 **ksp-spec** 技能一致；规范以任务侧加载的 \`ksp-spec\` 为准），包括：

- 使用 Composition API（\`<script setup lang="ts">\`）
- SFC 顺序：template → script → style
- 单引号、无分号、2空格缩进
- 禁止 any 类型
- 样式使用 Less + Scoped

详见 [CONTRIBUTING.md](./CONTRIBUTING.md)
`
}

function getChangelogTemplate(projectName: string): string {
  const today = new Date().toISOString().split('T')[0]
  return `# ${projectName} 更新日志

## [0.1.0] - ${today}

### 新增
- 基于 Vue3 标准骨架初始化项目
- 标准目录结构：api/components/config/hooks/router/store/utils/views
- Element Plus 组件库集成
- Pinia 状态管理
- Axios 请求封装
- CDN 外部依赖配置
- ESLint + Prettier 代码规范

### 待办
- 从 React 源项目迁移业务页面和组件
`
}

function getContributingTemplate(projectName: string): string {
  return `# ${projectName} 贡献指南

## 编码规范

本项目通过 KSP（KSP Standard Pattern）迁移流水线从 React 项目自动生成。
所有代码必须遵循以下规范：

### 强制规则

1. **SFC 结构顺序**：\`<template>\` → \`<script setup lang="ts">\` → \`<style lang="less" scoped>\`
2. **使用 Composition API**：禁止 Options API
3. **TypeScript 严格模式**：禁止 \`any\`，所有 props 用 \`defineProps<T>()\`
4. **命名规范**：
   - 组件文件：PascalCase（如 \`UserProfile.vue\`）
   - 目录：kebab-case（如 \`user-profile/\`）
   - composable 函数：\`useXxx\` 前缀
5. **导入顺序**：vue → vue-router → pinia → third-party → @/alias → relative → type
6. **样式**：\`<style lang="less" scoped>\`，类名 kebab-case

### Prettier 配置

\`\`\`json
{
  "printWidth": 120,
  "singleQuote": true,
  "semi": false,
  "trailingComma": "none",
  "tabWidth": 2
}
\`\`\`

### 提交规范

- \`feat:\` 新功能
- \`fix:\` 修复
- \`refactor:\` 重构
- \`style:\` 样式调整
- \`docs:\` 文档更新

### 参考资源

- [Vue 3 文档](https://cn.vuejs.org/)
- [Element Plus 文档](https://element-plus.org/)
- [Pinia 文档](https://pinia.vuejs.org/zh/)
`
}

// ============================================================================
// v2.1 Git 初始化
// ============================================================================

/**
 * 初始化 git 仓库并创建首次提交
 */
async function initGitRepo(targetPath: string, projectName: string, skipGitInit: boolean): Promise<{ success: boolean; message: string }> {
  if (skipGitInit) {
    return { success: true, message: 'Git 初始化已跳过（配置）' }
  }

  const { exec } = await import('child_process')
  const execAsync = (cmd: string): Promise<{ stdout: string; stderr: string }> =>
    new Promise((resolve, reject) => {
      exec(cmd, { cwd: targetPath, timeout: 10000 }, (err, stdout, stderr) => {
        if (err) reject(new Error(stderr || err.message))
        else resolve({ stdout: stdout.trim(), stderr: stderr.trim() })
      })
    })

  try {
    // git init
    await execAsync('git init')

    // 首次提交
    await execAsync('git add -A')
    await execAsync(`git commit -m "chore: Vue3 项目初始化 - ${projectName}" --no-verify`)

    return { success: true, message: 'Git 仓库已初始化并创建首次提交' }
  } catch (e) {
    return { success: false, message: `Git 初始化失败: ${(e as Error).message}` }
  }
}

// ============================================================================
// 文件模板内容（v2.1: 动态projectName替换硬编码标题）
// ============================================================================

function getPackageJsonTemplate(projectName: string, config: InitConfig): string {
  const deps: Record<string, string> = {
    vue: '^3.4.0',
    'vue-router': '^4.3.0',
    pinia: '^2.1.0',
    'element-plus': '^2.7.0',
    '@element-plus/icons-vue': '^2.3.0',
    axios: '^1.7.0',
    dayjs: '^1.11.0',
  }
  const devDeps: Record<string, string> = {
    '@vitejs/plugin-vue': '^5.0.0',
    vite: '^5.4.0',
    'vite-plugin-external': '^4.0.0',
    'vite-plugin-html': '^3.2.0',
    'vite-plugin-svg-icons': '^2.0.0',
    typescript: '^5.5.0',
    'vue-tsc': '^2.0.0',
    less: '^4.2.0',
    '@types/node': '^20.0.0',
    eslint: '^8.57.0',
    '@vue/eslint-config-typescript': '^13.0.0',
    '@vue/eslint-config-prettier': '^9.0.0',
    'eslint-plugin-vue': '^9.27.0',
    prettier: '^3.3.0',
  }
  // 合并自定义依赖
  if (config.customDependencies) {
    Object.assign(deps, config.customDependencies)
  }
  if (config.customDevDependencies) {
    Object.assign(devDeps, config.customDevDependencies)
  }

  return JSON.stringify({
    name: projectName,
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
      'type-check': 'vue-tsc --noEmit',
      lint: 'eslint . --ext .vue,.js,.jsx,.cjs,.mjs,.ts,.tsx,.cts,.mts --fix --ignore-path .gitignore',
      format: 'prettier --write src/',
    },
    dependencies: deps,
    devDependencies: devDeps,
  }, null, 2)
}

function getViteConfigTemplate(): string {
  return `import { defineConfig, loadEnv, type PluginOption } from 'vite'
import vue from '@vitejs/plugin-vue'
import vitePluginExternal from 'vite-plugin-external'
import { createHtmlPlugin } from 'vite-plugin-html'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import { fileURLToPath, URL } from 'node:url'
import cdn from './build/cdn'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd())
  /** 开发态走 node_modules + HMR；勿注入 vue.global.prod，否则会缺 __VUE_HMR_RUNTIME__ 白屏 */
  const useCdn = command === 'build'

  const plugins: PluginOption[] = [vue()]
  if (useCdn) {
    plugins.push(vitePluginExternal({ externals: cdn.externals }))
  }
  plugins.push(
    createHtmlPlugin({
      inject: {
        data: {
          cdnJs: useCdn ? cdn.js : [],
          cdnCss: useCdn ? cdn.css : []
        }
      }
    }),
    createSvgIconsPlugin({
      symbolId: 'icon-[name]',
      iconDirs: [fileURLToPath(new URL('./src/svg-icon', import.meta.url))]
    })
  )

  return {
    base: './',
    plugins,
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        KspBasePlus: fileURLToPath(new URL('./src/ksp-shims/KspBasePlus.ts', import.meta.url)),
        ksaComponents: fileURLToPath(new URL('./src/ksp-shims/ksaComponents.ts', import.meta.url))
      }
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL || 'http://localhost:8080',
          changeOrigin: true
        }
      }
    }
  }
})
`
}

function getTsconfigJsonTemplate(): string {
  return JSON.stringify({
    compilerOptions: {
      target: 'ES2020',
      useDefineForClassFields: true,
      module: 'ESNext',
      lib: ['ES2020', 'DOM', 'DOM.Iterable'],
      skipLibCheck: true,
      moduleResolution: 'bundler',
      allowImportingTsExtensions: true,
      isolatedModules: true,
      moduleDetection: 'force',
      noEmit: true,
      jsx: 'preserve',
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noFallthroughCasesInSwitch: true,
      paths: { '@/*': ['./src/*'], KspBasePlus: ['./src/ksp-shims/KspBasePlus.ts'], ksaComponents: ['./src/ksp-shims/ksaComponents.ts'] },
      types: ['vite/client', 'node'],
    },
    include: [
      'src/**/*.ts',
      'src/**/*.tsx',
      'src/**/*.vue',
      'src/vite-env.d.ts',
      'vite.config.ts',
      'build/**/*.ts',
    ],
  }, null, 2)
}

function getPrettierrcTemplate(): string {
  return JSON.stringify({
    printWidth: 120,
    singleQuote: true,
    semi: false,
    trailingComma: 'none',
    arrowParens: 'avoid',
    tabWidth: 2,
    useTabs: false,
    endOfLine: 'lf',
  }, null, 2)
}

function getEslintrcTemplate(): string {
  return `/* eslint-env node */
module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2021: true
  },
  extends: [
    'eslint:recommended',
    'plugin:vue/vue3-recommended',
    '@vue/eslint-config-typescript',
    '@vue/eslint-config-prettier/skip-formatting'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  rules: {
    'vue/multi-word-component-names': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off'
  }
}
`
}

function getEditorconfigTemplate(): string {
  return `root = true

[*]
charset = utf-8
indent_style = space
indent_size = 2
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
`
}

function getGitignoreTemplate(): string {
  return `# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
.DS_Store

# Local env files
.env.local
.env.*.local

# Editor directories and files
.idea
.vscode
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# Build output
dist
dist-ssr

# Auto-generated
*.local
src/svg-icon/*/iconfont.js
`
}

function getEnvDevelopmentTemplate(): string {
  return `# 开发环境变量
VITE_API_BASE_URL=http://localhost:8080
`
}

function getEnvProductionTemplate(): string {
  return `# 生产环境变量
VITE_API_BASE_URL=
`
}

function getIndexHtmlTemplate(projectName: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/config.js"></script>
    <% for (var i in cdnCss) { %>
    <link rel="stylesheet" href="<%= cdnCss[i] %>" />
    <% } %>
    <title>${projectName}</title>
  </head>
  <body>
    <div id="app"></div>
    <% for (var i in cdnJs) { %>
    <script src="<%= cdnJs[i] %>"></script>
    <% } %>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`
}

function getMainTsTemplate(): string {
  return `import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import App from './App.vue'
import { registerComponents } from './components'
import KspBasePlus from 'KspBasePlus'
import ksaComponents from 'ksaComponents'
import lib from './lib'
import { initRouterHooks } from './router/hooks'

dayjs.locale('zh-cn')

const app = createApp(App)

app.use(ElementPlus, { locale: zhCn })

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

registerComponents(app)

app.use(KspBasePlus, lib)
app.use(ksaComponents)

KspBasePlus.init().then(() => {
  app.mount('#app')
  initRouterHooks()
})
`
}

function getLibTsTemplate(): string {
  return `import routers from './router'
import store from './store'

export default {
  routers,
  store
}
`
}

function getKspShimKspBasePlusTemplate(): string {
  return `import type { App, Plugin } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory, type RouteRecordRaw, type Router } from 'vue-router'

type KspRouteEntry = {
  path: string
  name: string
  component: RouteRecordRaw['component']
}

type KspRouterTable = Record<string, KspRouteEntry> & { layout: KspRouteEntry }

function buildRoutes(routers: KspRouterTable): RouteRecordRaw[] {
  const layout = routers.layout
  const childPairs = Object.entries(routers).filter(([key]) => key !== 'layout')
  const children: RouteRecordRaw[] = childPairs.map(([, r]) => ({
    path: r.path.replace(/^\\/+/, ''),
    name: r.name,
    component: r.component
  })) as RouteRecordRaw[]
  const first = children[0]
  const defaultRedirect = first?.name
    ? { name: first.name as string }
    : first?.path
      ? first.path
      : { path: 'dashboard' }

  return [
    { path: '/', redirect: layout.path },
    {
      path: layout.path,
      name: layout.name,
      component: layout.component,
      children: [{ path: '', redirect: defaultRedirect }, ...children]
    }
  ]
}

/** 在 install 之后由 createRouter 赋值，供 router/hooks 等同模块引用 */
export let router = null as unknown as Router

const KspBasePlus: Plugin & { init(): Promise<void> } = {
  install(app: App, lib: { routers: KspRouterTable; store: Record<string, unknown> }) {
    const pinia = createPinia()
    app.use(pinia)
    const routes = buildRoutes(lib.routers)
    router = createRouter({
      history: createWebHistory(import.meta.env.BASE_URL),
      routes
    })
    app.use(router)
    void lib.store
  },
  init() {
    return Promise.resolve()
  }
}

export default KspBasePlus

/** 与真实 KspBasePlus 签名对齐；本地骨架无预置业务 store 时返回空对象。 */
export function useStore(_id: string): Record<string, unknown> {
  void _id
  return {}
}
`
}

function getKspShimKsaComponentsTemplate(): string {
  return `import type { App, Plugin } from 'vue'

/**
 * 本地开发占位：业务组件库由宿主/CDN 的 ksaComponents 提供。
 * 生产联调请改为真实制品或保留此空插件以保证注册顺序不变。
 */
const ksaComponents: Plugin = {
  install(_app: App) {
    // 无全局注册；真实环境由 ksaComponents 注入
  }
}

export default ksaComponents
`
}

function getRouterIndexTemplate(): string {
  return `export default {
  layout: {
    path: '/main',
    name: 'main',
    component: () => import('@/views/layout/index.vue')
  },
  Dashboard: {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/dashboard/index.vue')
  }
}
`
}

function getRouterHooksTemplate(): string {
  return `import { router } from 'KspBasePlus'

export function initRouterHooks() {
  router.beforeEach((to, _from, next) => {
    // 路由守卫逻辑
    next()
  })
}
`
}

function getStoreIndexTemplate(): string {
  return `import type { Definition } from 'pinia'

const storeModules = import.meta.glob('./modules/*.ts', { eager: true })

const modules: Record<string, Definition<Record<string, unknown>, Record<string, (...args: unknown[]) => unknown>, Record<string, unknown>>> = {}

for (const filePath in storeModules) {
  const moduleName = filePath.replace(/^\\.\\/modules\\/(.*)\\.\\w+$/, '$1')
  const moduleDefault = (storeModules[filePath] as Record<string, unknown>).default
  if (moduleDefault) {
    modules[moduleName] = moduleDefault as Definition<Record<string, unknown>, Record<string, (...args: unknown[]) => unknown>, Record<string, unknown>>
  }
}

export default modules
`
}

function getRequestTsTemplate(): string {
  return `import axios from 'axios'
import { ElMessage } from 'element-plus'

const SUCCESS_CODE = ['000000']

const service = axios.create({
  baseURL: window.tplSysConfig?.serviceApi || '/api',
  timeout: 30000
})

service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = \`Bearer \${token}\`
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data
    if (SUCCESS_CODE.includes(res.code)) {
      return res
    }
    const showError = (response.config as Record<string, unknown>)?.apiConfig
      ? !((response.config as { apiConfig: { showError: boolean } }).apiConfig.showError === false)
      : true
    if (showError) {
      ElMessage.error(res.message || '请求失败')
    }
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  error => {
    if (error.response?.status === 401) {
      const gotoUrl = window.tplSysConfig?.gotoUrl || '/login'
      window.location.href = gotoUrl
      return Promise.reject(error)
    }
    ElMessage.error(error.message || '网络异常')
    return Promise.reject(error)
  }
)

export default service
`
}

function getUtilsIndexTemplate(): string {
  return `export function parseTime(time: Date | string | number, format?: string): string {
  if (!time) return ''
  const d = new Date(time)
  const formatObj: Record<string, number> = {
    y: d.getFullYear(),
    m: d.getMonth() + 1,
    d: d.getDate(),
    h: d.getHours(),
    i: d.getMinutes(),
    s: d.getSeconds()
  }
  const fmt = format || '{y}-{m}-{d} {h}:{i}:{s}'
  return fmt.replace(/\\{([ymdhis])+\\}/g, (result, key) => {
    const value = formatObj[key]
    return value < 10 ? \`0\${value}\` : String(value)
  })
}

export function debounce<T extends (...args: unknown[]) => unknown>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout> | null = null
  return ((...args: unknown[]) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }) as T
}

export function getUrlParam(name: string): string | null {
  const url = new URL(window.location.href)
  return url.searchParams.get(name)
}
`
}

function getApiIndexTemplate(): string {
  return `const api = {
  serviceApi: window.tplSysConfig?.serviceApi || '/api',
  serviceAuth: window.tplSysConfig?.serviceAuth || '/auth',
  serviceFlow: window.tplSysConfig?.serviceFlow || '/flow',
  serviceFile: window.tplSysConfig?.serviceFile || '/file'
}

export interface ApiResponse<T = unknown> {
  code: string
  message: string
  data: T
}

export interface PageResult<T = unknown> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

export default api
`
}

function getConfigIndexTemplate(projectName: string): string {
  return `const config: Record<string, Record<string, string>> = {
  development: {
    baseUrl: 'http://localhost:3000',
    baseApi: '/api',
    title: '${projectName}'
  },
  staging: {
    baseUrl: '',
    baseApi: '/api',
    title: '${projectName}(测试)'
  },
  production: {
    baseUrl: '',
    baseApi: '/api',
    title: '${projectName}'
  }
}

export default config[import.meta.env.MODE] || config.development
`
}

function getComponentsIndexTemplate(): string {
  return `import type { App } from 'vue'

const components = import.meta.glob('./*.vue', { eager: true })

function toPascalCase(str: string): string {
  return str
    .replace(/[-_.](\\w)/g, (_, c) => c.toUpperCase())
    .replace(/^(\\w)/, (_, c) => c.toUpperCase())
}

export function registerComponents(app: App): void {
  for (const filePath in components) {
    const fileName = filePath.replace(/^\\.\\/(.*)\\.\\w+$/, '$1')
    const componentName = toPascalCase(fileName)
    const component = (components[filePath] as Record<string, unknown>).default
    if (component) {
      app.component(componentName, component as ReturnType<ObjectConstructor['constructor']>)
    }
  }
}
`
}

function getAppVueTemplate(): string {
  return `<template>
  <router-view />
</template>

<script setup lang="ts">
// 根组件
</script>

<style lang="less" scoped>
@import '@/assets/base.css';
</style>
`
}

function getLayoutIndexTemplate(): string {
  return `<template>
  <div class="layout-container">
    <div class="layout-header">
      <layout-header />
    </div>
    <div class="layout-main">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import LayoutHeader from './header.vue'
</script>

<style lang="less" scoped>
.layout-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.layout-header {
  flex-shrink: 0;
}

.layout-main {
  flex: 1;
  overflow: auto;
  padding: 16px;
}
</style>
`
}

function getLayoutHeaderTemplate(projectName: string): string {
  return `<template>
  <div class="layout-header-inner">
    <span class="title">${projectName}</span>
  </div>
</template>

<script setup lang="ts">
// 布局头部
</script>

<style lang="less" scoped>
.layout-header-inner {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid #e8e8e8;

  .title {
    font-size: 18px;
    font-weight: 600;
  }
}
</style>
`
}

function getDashboardIndexTemplate(): string {
  return `<template>
  <div class="page-dashboard">
    <el-card shadow="never">
      <template #header>
        <span>Dashboard</span>
      </template>
      <p>Vue3 骨架已就绪，可在此替换为业务首页。</p>
    </el-card>
  </div>
</template>

<script setup lang="ts">
// 示例首页（与 router/index.ts 中 Dashboard 路由对应）
</script>

<style lang="less" scoped>
.page-dashboard {
  max-width: 960px;
}
</style>
`
}

function getBaseCssTemplate(): string {
  return `*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  width: 100%;
  height: 100%;
}
`
}

function getCdnTsTemplate(): string {
  return `/** 仅用于 vite build；dev 见 vite.config.ts useCdn（勿注入 vue.global.prod + HMR） */
const cdn = {
  externals: {
    vue: 'Vue',
    'vue-router': 'VueRouter',
    // Pinia 不设为 external：CDN IIFE 依赖全局 VueDemi，且与 import { createPinia } 外置映射易白屏；由 Vite 从 node_modules 打包更稳
    axios: 'axios',
    'element-plus': 'ElementPlus',
    dayjs: 'dayjs'
  },
  js: [
    'https://cdn.jsdelivr.net/npm/vue@3.4.0/dist/vue.global.prod.min.js',
    'https://cdn.jsdelivr.net/npm/vue-router@4.3.0/dist/vue-router.global.prod.min.js',
    'https://cdn.jsdelivr.net/npm/axios@1.7.0/dist/axios.min.js',
    'https://cdn.jsdelivr.net/npm/element-plus@2.7.0/dist/index.full.min.js',
    'https://cdn.jsdelivr.net/npm/dayjs@1.11.0/dayjs.min.js'
  ],
  css: [
    'https://cdn.jsdelivr.net/npm/element-plus@2.7.0/dist/index.css'
  ]
}

export default cdn
`
}

function getConfigJsTemplate(projectName: string): string {
  return `window.sysConfig = function (key) {
  var config = {
    baseUrl: '',
    cacheKey: 'ksp_cache',
    server: '',
    setting: {
      layout: 'left',
      theme: 'light',
      defaultMenu: { name: 'Dashboard', path: '/dashboard' }
    }
  }
  return config[key]
}

window.tplSysConfig = {
  serviceApi: '/api',
  serviceAuth: '/auth',
  serviceFlow: '/flow',
  serviceFile: '/file',
  gotoUrl: '/login'
}

window.loginBg = []
`
}

function getViteEnvDtsTemplate(): string {
  return `/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  sysConfig: (key: string) => string | Record<string, unknown>
  tplSysConfig: {
    serviceApi: string
    serviceAuth: string
    serviceFlow: string
    serviceFile: string
    gotoUrl: string
  }
  loginBg: string[]
}
`
}

// ============================================================================
// 核心功能
// ============================================================================

/**
 * 获取标准目录列表（从ksp-spec读取）
 * @returns 目录路径数组
 */
function getKspDirectoryList(): string[] {
  return [...KSP_DIRECTORIES]
}

/**
 * 获取必需文件列表（从ksp-spec读取）
 * @returns 文件路径数组
 */
function getKspRequiredFiles(): string[] {
  return [...KSP_REQUIRED_FILES]
}

/**
 * 创建标准目录结构
 * @param targetPath - 目标项目根路径
 * @param config - 自定义配置（customDirectories合并到标准目录）
 * @returns 创建的目录路径列表
 */
async function createKspDirectories(targetPath: string, config: InitConfig): Promise<string[]> {
  const createdDirs: string[] = []
  const allDirs = [...KSP_DIRECTORIES]
  // 合并自定义目录
  if (config.customDirectories) {
    for (const dir of config.customDirectories) {
      if (!allDirs.includes(dir)) {
        allDirs.push(dir)
      }
    }
  }

  for (const dir of allDirs) {
    const fullPath = path.join(targetPath, dir)
    if (!await pathExists(fullPath)) {
      await ensureDir(fullPath)
      createdDirs.push(dir)
    }
  }

  // 为空目录添加 .gitkeep
  for (const dir of GITKEEP_DIRS) {
    const gitkeepPath = path.join(targetPath, dir, '.gitkeep')
    if (!await pathExists(gitkeepPath)) {
      await writeFile(gitkeepPath, '')
    }
  }
  // 自定义空目录也需要 .gitkeep（叶子目录）
  if (config.customDirectories) {
    for (const dir of config.customDirectories) {
      const gitkeepPath = path.join(targetPath, dir, '.gitkeep')
      if (!await pathExists(gitkeepPath)) {
        await writeFile(gitkeepPath, '')
      }
    }
  }

  return createdDirs
}

/**
 * 生成配置文件
 * @param targetPath - 目标项目根路径
 * @param projectName - 项目名称
 * @param config - 自定义配置
 * @returns 创建的文件路径列表
 */
async function generateConfigFiles(targetPath: string, projectName: string, config: InitConfig): Promise<string[]> {
  const createdFiles: string[] = []

  const configFiles: FileTemplate[] = [
    { path: 'package.json', content: getPackageJsonTemplate(projectName, config), description: '项目配置' },
    { path: 'vite.config.ts', content: getViteConfigTemplate(), description: 'Vite构建配置' },
    { path: 'tsconfig.json', content: getTsconfigJsonTemplate(), description: 'TypeScript配置' },
    { path: '.prettierrc', content: getPrettierrcTemplate(), description: 'Prettier格式化配置' },
    { path: '.eslintrc.cjs', content: getEslintrcTemplate(), description: 'ESLint代码检查配置' },
    { path: '.editorconfig', content: getEditorconfigTemplate(), description: '编辑器配置' },
    { path: '.gitignore', content: getGitignoreTemplate(), description: 'Git忽略配置' },
    { path: '.env.development', content: getEnvDevelopmentTemplate(), description: '开发环境变量' },
    { path: '.env.production', content: getEnvProductionTemplate(), description: '生产环境变量' },
    { path: 'index.html', content: getIndexHtmlTemplate(projectName), description: 'HTML入口' },
  ]

  for (const file of configFiles) {
    const fullPath = path.join(targetPath, file.path)
    await writeFile(fullPath, file.content)
    createdFiles.push(file.path)
  }

  return createdFiles
}

/**
 * 生成框架基础文件
 * @param targetPath - 目标项目根路径
 * @param projectName - 项目名称
 * @param config - 自定义配置
 * @returns 创建的文件路径列表
 */
async function generateFrameworkFiles(targetPath: string, projectName: string, config: InitConfig): Promise<string[]> {
  const createdFiles: string[] = []

  const frameworkFiles: FileTemplate[] = [
    { path: 'src/main.ts', content: getMainTsTemplate(), description: '应用入口（注册顺序遵循ksp-spec §10）' },
    { path: 'src/ksp-shims/KspBasePlus.ts', content: getKspShimKspBasePlusTemplate(), description: '本地开发 KspBasePlus 占位（路由+Pinia）' },
    { path: 'src/ksp-shims/ksaComponents.ts', content: getKspShimKsaComponentsTemplate(), description: '本地开发 ksaComponents 空插件' },
    { path: 'src/lib.ts', content: getLibTsTemplate(), description: 'KSP注入配置' },
    { path: 'src/App.vue', content: getAppVueTemplate(), description: '根组件' },
    { path: 'src/router/index.ts', content: getRouterIndexTemplate(), description: '路由表' },
    { path: 'src/router/hooks.ts', content: getRouterHooksTemplate(), description: '路由守卫' },
    { path: 'src/store/index.ts', content: getStoreIndexTemplate(), description: 'Store聚合' },
    { path: 'src/utils/request.ts', content: getRequestTsTemplate(), description: 'Axios封装' },
    { path: 'src/utils/index.ts', content: getUtilsIndexTemplate(), description: '通用工具函数' },
    { path: 'src/api/index.ts', content: getApiIndexTemplate(), description: 'API前缀+类型定义' },
    { path: 'src/config/index.ts', content: getConfigIndexTemplate(projectName), description: '构建时配置' },
    { path: 'src/components/index.ts', content: getComponentsIndexTemplate(), description: '全局组件注册' },
    { path: 'src/vite-env.d.ts', content: getViteEnvDtsTemplate(), description: 'TypeScript环境声明' },
    { path: 'src/assets/base.css', content: getBaseCssTemplate(), description: '全局基础样式' },
    { path: 'src/views/layout/index.vue', content: getLayoutIndexTemplate(), description: '布局壳' },
    { path: 'src/views/layout/header.vue', content: getLayoutHeaderTemplate(projectName), description: '布局头部' },
    { path: 'src/views/dashboard/index.vue', content: getDashboardIndexTemplate(), description: '示例Dashboard页' },
    { path: 'build/cdn.ts', content: getCdnTsTemplate(), description: 'CDN externals清单' },
    { path: 'public/config.js', content: getConfigJsTemplate(projectName), description: '运行时配置' },
  ]

  for (const file of frameworkFiles) {
    const fullPath = path.join(targetPath, file.path)
    await writeFile(fullPath, file.content)
    createdFiles.push(file.path)
  }

  // 生成自定义文件
  if (config.customFiles) {
    for (const customFile of config.customFiles) {
      const fullPath = path.join(targetPath, customFile.path)
      await writeFile(fullPath, customFile.template)
      createdFiles.push(customFile.path)
    }
  }

  return createdFiles
}

// ============================================================================
// 主入口
// ============================================================================

/**
 * 初始化标准项目骨架（v2.2：构建门禁 + tsconfig 单根 + KSP shim 固化）
 *
 * 执行步骤（与 SKILL.md 对齐）：
 * 0. 环境预检
 * 0.5 加载 ksp.config.json 自定义配置
 * 1. 读取 ksp-spec 规范
 * 2. 创建 标准目录结构
 * 3. 生成配置文件（package.json / vite.config.ts / tsconfig.json / …）
 * 4. 生成框架基础文件（含 ksp-shims、dashboard 与路由表一致）
 * 4b. 默认 npm install + npx vite build 门禁（可 skipPostInitInstallBuild 跳过）
 * 5. 生成 README.md / CHANGELOG.md / CONTRIBUTING.md
 * 6. Git 初始化 + 首次提交
 * 7. 输出初始化结果 + 写入日志
 * 8. 执行 ksp-verifier 阶段验证（由流水线调用方触发）
 *
 * @param targetPath - 目标项目根目录路径
 * @param projectName - 项目名称（默认取目录名，也可通过 ksp.config.json 指定）
 * @returns 初始化结果
 */
async function initKspProject(targetPath: string, projectName?: string): Promise<InitResult> {
  // 实例级状态（解决并发安全）
  const state: InitializerState = {
    traceId: generateTraceId(),
    logs: [],
    config: { ...defaultInitConfig },
    projectName: projectName || path.basename(targetPath),
  }
  const addLog = (msg: string): void => {
    const ts = new Date().toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    state.logs.push(`[${ts}] ${msg}`)
  }

  addLog(`开始项目初始化，traceId: ${state.traceId}`)
  addLog(`目标路径: ${targetPath}`)

  const timestamp = formatTimestamp()

  // ===== 0. 环境预检 =====
  addLog('[0/8] 环境预检...')
  const envCheck = await checkEnvironment()
  if (envCheck.warnings.length > 0) {
    addLog(`环境警告: ${envCheck.warnings.join('; ')}`)
  }
  addLog(`Node: ${envCheck.nodeVersion}(${envCheck.nodeOk ? '✓' : '✗'}) npm: ${envCheck.npmVersion}(${envCheck.npmOk ? '✓' : '✗'}) git: ${envCheck.gitVersion}(${envCheck.gitOk ? '✓' : '✗'})`)

  // ===== 0.5 加载 ksp.config.json =====
  addLog('[0.5/8] 加载自定义配置...')
  state.config = await loadInitConfig(targetPath)
  // ksp.config.json 中 projectName 优先级高于参数
  if (state.config.projectName) {
    state.projectName = state.config.projectName
  }
  addLog(`项目名称: ${state.projectName}`)

  // 检查目标路径
  if (await pathExists(targetPath)) {
    const stat = await fs.promises.stat(targetPath)
    if (!stat.isDirectory()) {
      return {
        success: false,
        targetPath,
        dirStructure: [],
        createdFiles: [],
        message: `目标路径不是目录：${targetPath}`,
        traceId: state.traceId,
        logs: [...state.logs],
        envCheck,
      }
    }
    const files = await fs.promises.readdir(targetPath)
    const migrationOnly =
      files.length === 1 && files[0] === 'proj-context'
    if (files.length > 0 && !migrationOnly) {
      return {
        success: false,
        targetPath,
        dirStructure: [],
        createdFiles: [],
        message: `目标目录已存在且非空：${targetPath}，请清空后重试`,
        traceId: state.traceId,
        logs: [...state.logs],
        envCheck,
      }
    }
  }

  // ===== 1. 读取ksp-spec规范 =====
  addLog('[1/8] 读取编码规范（目录/技术栈/代码风格）...')
  // 实际执行时由AI读取ksp-spec并动态获取规范
  addLog(`标准目录: ${KSP_DIRECTORIES.length}个, 必需文件: ${KSP_REQUIRED_FILES.length}个`)

  // ===== 2. 创建目录结构 =====
  addLog('[2/8] 创建 标准目录结构...')
  const createdDirs = await createKspDirectories(targetPath, state.config)
  addLog(`创建 ${createdDirs.length} 个目录`)

  // ===== 3. 生成配置文件 =====
  addLog('[3/8] 生成配置文件...')
  const configFiles = await generateConfigFiles(targetPath, state.projectName, state.config)
  addLog(`生成 ${configFiles.length} 个配置文件`)

  // ===== 4. 生成框架基础文件 =====
  addLog('[4/8] 生成框架基础文件...')
  const frameworkFiles = await generateFrameworkFiles(targetPath, state.projectName, state.config)
  addLog(`生成 ${frameworkFiles.length} 个基础框架文件`)

  let postInitGate: NonNullable<InitResult['postInitGate']> = { skipped: true, detail: '未运行' }
  if (state.config.skipPostInitInstallBuild) {
    postInitGate = { skipped: true, detail: '已在 ksp.config.json 设置 skipPostInitInstallBuild' }
    addLog('[4b/8] 已跳过安装与构建门禁（配置）')
  } else if (!envCheck.npmOk) {
    postInitGate = { skipped: true, detail: 'npm 不可用，跳过门禁' }
    addLog('[4b/8] 跳过构建门禁（npm 不可用）')
  } else {
    addLog('[4b/8] npm install + vite build 门禁...')
    const smoke = await runPostInitInstallAndBuild(targetPath)
    postInitGate = { skipped: false, passed: smoke.ok, detail: smoke.detail }
    if (!smoke.ok) {
      addLog(`门禁失败: ${smoke.detail}`)
      return {
        success: false,
        targetPath,
        dirStructure: createdDirs,
        createdFiles: [...configFiles, ...frameworkFiles],
        message: `初始化失败：${smoke.detail}`,
        traceId: state.traceId,
        logs: [...state.logs],
        envCheck,
        gitInitialized: false,
        postInitGate,
      }
    }
    addLog('门禁通过')
  }

  // ===== 5. 生成 README/CHANGELOG/CONTRIBUTING =====
  addLog('[5/8] 生成项目文档...')
  const docFiles: string[] = []
  const readmePath = path.join(targetPath, 'README.md')
  if (!await pathExists(readmePath)) {
    await writeFile(readmePath, getReadmeTemplate(state.projectName))
    docFiles.push('README.md')
  }
  const changelogPath = path.join(targetPath, 'CHANGELOG.md')
  if (!await pathExists(changelogPath)) {
    await writeFile(changelogPath, getChangelogTemplate(state.projectName))
    docFiles.push('CHANGELOG.md')
  }
  const contributingPath = path.join(targetPath, 'CONTRIBUTING.md')
  if (!await pathExists(contributingPath)) {
    await writeFile(contributingPath, getContributingTemplate(state.projectName))
    docFiles.push('CONTRIBUTING.md')
  }
  addLog(`生成 ${docFiles.length} 个文档文件`)

  // ===== 6. Git 初始化 =====
  addLog('[6/8] Git 仓库初始化...')
  let gitInitialized = false
  if (envCheck.gitOk && !state.config.skipGitInit) {
    const gitResult = await initGitRepo(targetPath, state.projectName, state.config.skipGitInit || false)
    gitInitialized = gitResult.success
    addLog(gitResult.message)
  } else {
    addLog('Git 不可用或已跳过，跳过仓库初始化')
  }

  // ===== 7. 输出初始化结果 + 写入日志 =====
  addLog('[7/8] 生成初始化日志...')
  const allCreatedFiles = [...configFiles, ...frameworkFiles, ...docFiles]

  // 生成初始化日志
  const logContent = [
    `# 目标项目初始化日志`,
    `traceId: ${state.traceId}`,
    `项目名称：${state.projectName}`,
    `目标路径：${targetPath}`,
    `初始化时间：${timestamp}`,
    ``,
    `## 环境检查`,
    `Node.js: ${envCheck.nodeVersion} (${envCheck.nodeOk ? '✓' : '✗'})`,
    `npm: ${envCheck.npmVersion} (${envCheck.npmOk ? '✓' : '✗'})`,
    `git: ${envCheck.gitVersion} (${envCheck.gitOk ? '✓' : '✗'})`,
    ...(envCheck.warnings.length > 0 ? [`\n环境警告:`, ...envCheck.warnings.map(w => `  - ${w}`)] : []),
    ``,
    `## 创建的目录 (${createdDirs.length}个)`,
    ...createdDirs.map(d => `  - ${d}`),
    ``,
    `## 创建的文件 (${allCreatedFiles.length}个)`,
    ...allCreatedFiles.map(f => `  - ${f}`),
    ``,
    `## Git 初始化`,
    gitInitialized ? '✓ 已初始化并创建首次提交' : '✗ 未初始化',
    ``,
    `## 构建门禁`,
    postInitGate.skipped ? `跳过: ${postInitGate.detail}` : `通过: ${postInitGate.detail}`,
    ``,
    `## 下一步`,
    postInitGate.skipped || !postInitGate.passed
      ? `1. 执行 npm install && npx vite build 自检\n2. 执行 ksp-verifier verifyStage('初始化') 验证项目结构\n3. 确认验证报告后进入分析阶段`
      : `1. 执行 npm run dev 启动开发\n2. 执行 ksp-verifier verifyStage('初始化') 验证项目结构\n3. 确认验证报告后进入分析阶段`,
  ].join('\n')

  const logDir = path.join(targetPath, '.migration-logs')
  await ensureDir(logDir)
  await writeFile(path.join(logDir, `init_${state.traceId}.log`), logContent)

  addLog('[8/8] 初始化完成，等待ksp-verifier阶段验证')

  return {
    success: true,
    targetPath,
    dirStructure: createdDirs,  // 修复：返回实际创建的目录列表
    createdFiles: allCreatedFiles,
    message: `项目骨架初始化完成：${state.projectName}，共创建${createdDirs.length}个目录和${allCreatedFiles.length}个文件`,
    traceId: state.traceId,
    logs: [...state.logs],
    envCheck,
    gitInitialized,
    postInitGate,
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 类型
  type InitResult,
  type FileTemplate,
  type EnvironmentCheck,
  type InitConfig,
  type InitializerState,
  // 核心API
  initKspProject,
  createKspDirectories,
  generateConfigFiles,
  generateFrameworkFiles,
  getKspDirectoryList,
  getKspRequiredFiles,
  // v2.1 企业级增强
  generateTraceId,
  checkEnvironment,
  loadInitConfig,
  initGitRepo,
  getReadmeTemplate,
  getChangelogTemplate,
  getContributingTemplate,
  // 常量
  KSP_DIRECTORIES,
  KSP_REQUIRED_FILES,
}
