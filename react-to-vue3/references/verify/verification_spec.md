# 三级验证详细规格说明

> 规格文档版本随 `scripts/ksp-verifier.ts` 演进；脚本当前为 **v3.0.0**。依赖：ksp-spec、ksp-utils。变更摘要见 [changelog.md](changelog.md)。

**v2.0 起的企业级增强**（脚本已实现）：
- CheckpointManager：阶段检查点断点续验
- 增量验证（incrementalVerify）：只验证变更文件
- 安全性验证（verifySecurity）：硬编码密钥、XSS风险扫描
- 兼容性验证（verifyCompatibility）：浏览器API兼容检查
- traceId 全链路追踪 + generateTraceId
- 增强版验证报告（generateEnhancedStageReport）
- validateKspSpec 新增 Store 命名冲突 + layout.name 检查

## 一、语义一致性验证规格

### 1.1 语义模型结构

#### React语义模型（react-semantic-model）
```typescript
interface ReactSemanticModel {
  framework: 'react'
  componentName: string
  filePath: string
  props: ReactPropNode[]
  state: ReactStateNode[]
  methods: ReactMethodNode[]
  lifecycle: ReactLifecycleNode[]
  template: ReactTemplateNode[]
  events: ReactEventNode[]
  imports: ImportNode[]
  exports: ExportNode[]
}

interface ReactPropNode {
  name: string
  type: string
  required: boolean
  defaultValue?: string
  description?: string
}

interface ReactStateNode {
  name: string
  type: string
  initialValue: string
  setter?: string  // useState的setter函数名
  isDerived?: boolean  // useMemo计算属性
  dependencies?: string[]  // useMemo/useCallback依赖项
}

interface ReactMethodNode {
  name: string
  params: { name: string; type: string }[]
  returnType: string
  isAsync: boolean
  isCallback: boolean  // useCallback包裹
}

interface ReactLifecycleNode {
  type: 'useEffect' | 'useLayoutEffect' | 'useMemo' | 'useCallback' | 'useRef' | 'customHook'
  dependencies: string[]
  body: string  // 函数体摘要
  hookName?: string  // 自定义Hook名称
}

interface ReactTemplateNode {
  tag: string
  props: { name: string; value: string; isDynamic: boolean }[]
  children: ReactTemplateNode[]
  conditional?: { type: '&&' | 'ternary'; condition: string }
  loop?: { iterator: string; array: string; key?: string }
}

interface ReactEventNode {
  eventName: string  // onClick, onChange等
  handler: string  // 处理函数名
  element: string  // 绑定元素描述
  isInline: boolean
}
```

#### Vue3语义模型（vue-semantic-model）
```typescript
interface VueSemanticModel {
  framework: 'vue3'
  componentName: string
  filePath: string
  props: VuePropNode[]
  state: VueStateNode[]
  methods: VueMethodNode[]
  lifecycle: VueLifecycleNode[]
  template: VueTemplateNode[]
  events: VueEventNode[]
  imports: ImportNode[]
  exports: ExportNode[]
}

interface VuePropNode {
  name: string
  type: string
  required: boolean
  defaultValue?: string
  description?: string
}

interface VueStateNode {
  name: string
  type: string
  initialValue: string
  isRef: boolean  // ref vs reactive
  isComputed: boolean  // computed属性
  computedDeps?: string[]  // computed依赖项
}

interface VueMethodNode {
  name: string
  params: { name: string; type: string }[]
  returnType: string
  isAsync: boolean
}

interface VueLifecycleNode {
  type: 'onMounted' | 'onUnmounted' | 'onUpdated' | 'watch' | 'watchEffect' | 'provide' | 'inject'
  dependencies?: string[]  // watch的监听源
  body: string
}

interface VueTemplateNode {
  tag: string
  props: { name: string; value: string; isDynamic: boolean; isBinding: boolean }[]
  children: VueTemplateNode[]
  vIf?: string
  vElseIf?: string
  vElse?: boolean
  vFor?: { item: string; list: string; key?: string }
  slot?: string
}

interface VueEventNode {
  eventName: string  // @click, @input等
  handler: string
  element: string
  isInline: boolean
  modifiers?: string[]  // .stop, .prevent等
}
```

### 1.2 语义对比规则

| React概念 | Vue3对应 | 对比规则 |
|-----------|----------|----------|
| props | defineProps | 名称/类型/默认值/required必须一致 |
| useState | ref/reactive | 名称/类型/初始值必须一致 |
| useMemo | computed | 名称/类型/依赖项必须一致 |
| useCallback | 普通函数 | 名称/参数/返回值必须一致（Vue3无需useCallback） |
| useEffect([]) | onMounted | 语义必须等价 |
| useEffect([dep]) | watch(dep, ...) | 依赖项和函数体语义必须等价 |
| useEffect() | watchEffect | 函数体语义必须等价 |
| useRef | ref/shallowRef | 名称/类型/初始值必须一致 |
| JSX onClick | @click | 事件名映射必须正确，处理函数语义等价 |
| JSX onChange | @input/@change | 根据元素类型正确映射 |
| className | :class/class | 类名和绑定逻辑必须等价 |
| style={{}} | :style | 样式对象语义等价 |
| dangerouslySetInnerHTML | v-html | HTML内容必须一致 |
| {condition && <X/>} | v-if | 条件表达式语义等价 |
| {list.map(item => <X/>)} | v-for | 迭代逻辑和key必须等价 |
| <Fragment>/<></> | <template> | 包裹逻辑一致 |

### 1.3 生命周期映射验证

| React | Vue3 | 验证要点 |
|-------|------|----------|
| useEffect(() => {}, []) | onMounted(() => {}) | 空依赖=挂载后执行 |
| useEffect(() => { return cleanup }, []) | onMounted + onUnmounted | 清理函数映射为onUnmounted |
| useEffect(() => {}, [dep]) | watch(dep, () => {}) | 依赖项必须完整映射 |
| useEffect(() => {}) | watchEffect(() => {}) | 无依赖=每次更新后执行 |
| useLayoutEffect(() => {}, []) | onMounted（注意时序差异） | DOM更新后同步执行 |

### 1.4 容差范围

| 差异类型 | 是否允许 | 说明 |
|----------|----------|------|
| 语法写法不同但语义等价 | ✅ 允许 | 如 `function` vs 箭头函数 |
| React的key映射为Vue的:key | ✅ 允许 | 属性名不同但语义相同 |
| Vue额外的`data-v-xxx`属性 | ✅ 允许 | 框架scoped样式特性 |
| React的`className`映射为Vue的`class` | ✅ 允许 | 框架语法差异 |
| React的`onClick`映射为Vue的`@click` | ✅ 允许 | 事件绑定语法差异 |
| 缺失的Props | ❌ 不允许 | 功能缺失 |
| 缺失的State | ❌ 不允许 | 功能缺失 |
| 缺失的方法 | ❌ 不允许 | 功能缺失 |
| 缺失的生命周期对应 | ❌ 不允许 | 功能缺失 |
| 事件处理函数语义不等价 | ❌ 不允许 | 行为差异 |

## 二、规范合规性验证规格

### 2.1 验证分类与标准

| 验证项 | 类别 | 错误级别 | 验证方法 |
|--------|------|----------|----------|
| 单行长度≤120 | 代码风格 | warning | 正则检查 |
| 单引号 | 代码风格 | warning | 正则检查 |
| 无分号 | 代码风格 | warning | 正则检查 |
| 无尾随逗号 | 代码风格 | warning | 正则检查 |
| 组件名PascalCase | 命名规范 | error | KspValidator.validateKspNaming() |
| 变量名camelCase | 命名规范 | error | KspValidator.validateKspNaming() |
| 布尔is/has/should前缀 | 命名规范 | error | KspValidator.validateKspNaming() |
| 常量SCREAMING_SNAKE_CASE | 命名规范 | error | KspValidator.validateKspNaming() |
| 样式类名kebab-case | 命名规范 | error | KspValidator.validateKspNaming() |
| 禁止直接import axios | 技术栈 | error | 正则检查 |
| 禁止createRouter | 技术栈 | error | 正则检查 |
| 禁止篡改内置store | 技术栈 | error | 正则检查 |
| 禁止window.alert/confirm | 技术栈 | error | 正则检查 |
| API文件在src/api/ | 目录结构 | warning | KspValidator.validateKspPath() |
| 组件文件在src/components/ | 目录结构 | warning | KspValidator.validateKspPath() |
| SFC顺序template→script→style | 组件结构 | error | KspValidator.validateSfcStructure() |
| style必须scoped | 组件结构 | error | 正则检查 |
| script必须setup lang="ts" | 组件结构 | warning | 正则检查 |

### 2.2 通过标准

- **强制错误（error）**：必须为0，否则阻断
- **警告（warning）**：不超过3个，超过则阻断
- 自动修复后的重新验证必须也满足此标准

## 三、静态语法与类型验证规格

### 3.1 Vue模板编译验证

验证内容：
- 模板语法正确性（指令、插值、事件绑定）
- 组件引用是否存在
- 插槽使用是否正确
- v-model绑定是否有效

### 3.2 TypeScript类型验证

验证内容：
- 未定义变量
- 类型不匹配
- 缺少必需属性
- 导入路径是否存在
- 导出对象是否正确
- 泛型使用是否正确

### 3.3 依赖引用验证

验证内容：
- import路径是否存在
- 组件是否已注册
- API函数是否已导出
- Store模块是否已创建
- 工具函数是否已导出

### 3.4 通过标准

- 零编译错误
- 零类型错误
- 零未解析的导入

## 四、DOM结构快照验证规格

### 4.1 快照生成规则

1. 渲染组件，生成纯DOM结构（不含框架特定属性）
2. 过滤框架特性属性：
   - React: `data-reactroot`, `data-reactid`
   - Vue: `data-v-xxxxx`, `data-server-rendered`
3. 保留的属性：`class`, `id`, `style`, `src`, `href`, `type`, `placeholder`等标准HTML属性
4. 保留Vue的动态绑定标记（:class, :style等），但不作为差异计算项

### 4.2 差异计算方法

```
差异率 = (差异数 / 总节点数) × 100%

差异数 = 标签差异 + 属性差异 + 层级差异 + 文本差异 + 类名差异
总节点数 = max(React节点数, Vue3节点数)
```

### 4.3 差异分类

| 差异类型 | 权重 | 是否计入差异率 | 说明 |
|----------|------|----------------|------|
| 标签差异 | 1.0 | ✅ | 不同标签名 |
| 属性缺失/多余 | 0.5 | ✅ | 标准HTML属性差异 |
| 文本内容差异 | 0.3 | ✅ | 文本节点内容不同 |
| class顺序差异 | 0.1 | ✅ | 类名相同但顺序不同 |
| Vue框架属性 | 0 | ❌ | data-v-xxx等 |
| React框架属性 | 0 | ❌ | data-reactroot等 |
| 事件绑定语法差异 | 0 | ❌ | onClick vs @click |
| 样式绑定语法差异 | 0 | ❌ | style={{}} vs :style |

### 4.4 通过标准

- 差异率 < 1%
- 无标签级别的结构性差异（标签完全不同）

## 五、阶段级验证详细规格

### 5.1 初始化阶段验证项

| 序号 | 验证项 | 验证方法 | 通过标准 | v3.0深度检查 |
|------|--------|----------|----------|-------------|
| 1 | 目录结构 | 对比标准目录树 | 100%一致 | — |
| 2 | vite.config.ts | 检查CDN配置、代理配置、别名配置 | 所有必要配置项存在且正确 | ✅ 内容深度校验 |
| 3 | tsconfig.json | 检查编译选项、路径别名 | 与标准一致 | ✅ 内容深度校验 |
| 4 | .prettierrc | 检查格式化配置 | 与ksp-spec.getPrettierConfig()一致 | — |
| 5 | main.ts | 检查注册顺序、插件引入 | 与ksp-spec.getMainTsRegistrationOrder()一致 | ✅ 内容深度校验 |
| 6 | router/index.ts | 检查路由表格式 | 符合路由规范 | ✅ 内容深度校验 |
| 7 | package.json | 检查依赖列表 | 所有必需依赖已安装 | ✅ 内容深度校验 |
| 8 | build/cdn.ts | 检查CDN外置配置 | 与ksp-spec一致 | — |

### 5.2 分析阶段验证项

| 序号 | 验证项 | 验证方法 | 通过标准 | v3.0深度检查 |
|------|--------|----------|----------|-------------|
| 1 | 页面扫描完整性 | 对比React源项目路由和页面文件 | 所有页面均已识别 | ✅ 页面数量统计 |
| 2 | 组件扫描完整性 | 对比React源项目组件目录 | 所有组件均已识别 | ✅ 组件数量统计 |
| 3 | API扫描完整性 | 对比React源项目API调用 | 所有API均已识别 | ✅ API数量统计 |
| 4 | 路由扫描完整性 | 对比React源项目路由配置 | 所有路由均已识别 | — |
| 5 | 上下文完整性 | 检查双工程上下文字段 | 所有必要字段已填充 | ✅ 双工程上下文验证 |
| 6 | 任务大小 | 统计每个任务的代码行数 | 100-200行/任务 | — |
| 7 | 依赖关系 | 检查任务间依赖图 | 无循环依赖 | — |
| 8 | 阶段划分 | 检查迁移计划阶段 | 符合5阶段规范 | ✅ 迁移计划内容检查 |
| 9 | 交互分析报告 | 检查INTERACTION_ANALYSIS.md | v3.0新增 | ✅ 9维交互分析完整性 |

### 5.3 转换阶段验证项

| 序号 | 验证项 | 验证方法 | 通过标准 | v3.0深度检查 |
|------|--------|----------|----------|-------------|
| 1 | 组件转换完成率 | 统计已转换组件数/总组件数 | 100% | — |
| 2 | 组件验证通过率 | 查询组件级验证报告 | 100%通过 | — |
| 3 | 导入导出关系 | 解析import/export语句 | 所有引用可解析 | ✅ 导入导出链深度验证 |
| 4 | 文件命名规范 | KspValidator.validateKspNaming() | 所有文件名符合规范 | — |
| 5 | 功能完整性 | 对比React源功能列表 | 零缺失功能 | ✅ 组件注册内容验证 |

### 5.4 修复阶段验证项（v3.0新增）

| 序号 | 验证项 | 验证方法 | 通过标准 |
|------|--------|----------|----------|
| 1 | 修复后文件重验 | 对修复后文件重新执行autoFixViolations→verifyComponent | 修复后文件全部通过 |
| 2 | 修复覆盖率 | 已修复问题数/总问题数 | ≥95% |
| 3 | 无回归 | 修复后原通过项仍通过 | 零回归 |

### 5.5 组装阶段验证项

| 序号 | 验证项 | 验证方法 | 通过标准 | v3.0深度检查 |
|------|--------|----------|----------|-------------|
| 1 | 路由配置完整性 | 对比迁移计划和实际路由表 | 所有页面已添加路由 | ✅ 路由内容深度验证 |
| 2 | API接口完整性 | 对比源API和目标API文件 | 所有接口已生成 | ✅ API类型定义完整性 |
| 3 | Store模块完整性 | 对比源状态和目标Store | 所有状态已配置 | ✅ Store模块内容验证 |
| 4 | 全局组件注册 | 检查components/index.ts | 所有公共组件已注册 | ✅ 组件注册内容验证 |
| 5 | 全局样式整合 | 检查样式文件导入 | 无缺失、无冲突 | — |
| 6 | 路由-组件映射 | 验证每条路由对应的组件存在 | v3.0新增 | ✅ 路由组件映射验证 |

### 5.6 验证阶段验证项（自举）

| 序号 | 验证项 | 验证方法 | 通过标准 |
|------|--------|----------|----------|
| 1 | 验证工具逻辑 | 运行内置测试用例 | 所有测试通过 |
| 2 | 报告完整性 | 检查报告必填字段 | 所有字段已填写 |
| 3 | 问题分类 | 交叉验证问题分类 | 分类无错误 |

## 六、端到端验证详细规格

### 6.1 生产构建验证

| 检查项 | 标准 | 失败处理 |
|--------|------|----------|
| `npm run build`执行 | 退出码0 | 阻断，检查构建错误 |
| dist/index.html存在 | 文件存在 | 阻断，检查构建配置 |
| 单JS文件大小 | ≤500KB | 警告，检查代码分割 |
| 总产物大小 | ≤5MB | 警告，检查CDN外置 |
| CDN资源可访问 | HTTP 200 | 警告，检查CDN URL |

### 6.2 运行时自动化验证

| 检查项 | 标准 | 失败处理 |
|--------|------|----------|
| dev server启动 | 30秒内就绪 | 阻断，检查启动配置 |
| 页面HTTP状态码 | 全部200 | 阻断，检查路由配置 |
| 控制台错误 | 零Vue/React错误 | 阻断，检查运行时问题 |
| 控制台警告 | ≤10个 | 警告 |
| 基础交互 | 按钮/链接可点击 | 阻断，检查事件绑定 |

### 6.3 视觉对比验证（可选）

| 检查项 | 标准 | 说明 |
|--------|------|------|
| 截图生成 | 每个页面2张（React+Vue3） | 1920x1080分辨率 |
| 像素差异率 | <1% | 使用pixelmatch库 |
| 最大允许差异 | 单页面<3% | 超过则需人工确认 |

## 七、自动修复规格

### 7.1 可自动修复项

| 修复类型 | 触发条件 | 修复策略 | 修复后验证 |
|----------|----------|----------|------------|
| 命名不规范 | KspValidator.validateKspNaming()返回error | getKspNamingFunction(context)修正 | 重新验证命名 |
| 格式不规范 | KspValidator.validateKspCode()返回warning | Formatter.formatCode()格式化 | 重新验证代码 |
| SFC顺序错误 | validateSfcStructure()返回顺序error | 重排为template→script→style | 重新验证SFC结构 |
| 缺少scoped | style标签缺少scoped属性 | 添加scoped属性 | 重新验证SFC结构 |
| 缺少lang="less" | style标签缺少lang属性 | 添加lang="less" | 重新验证SFC结构 |
| 缺少lang="ts" | script标签缺少lang属性 | 添加lang="ts" | 重新验证SFC结构 |
| 简单类型不匹配 | 语义模型对比发现类型差异 | 根据语义模型调整类型声明 | 重新验证语义 |

### 7.2 不可自动修复项（阻断项）

| 阻断类型 | 说明 | 处理方式 |
|----------|------|----------|
| 缺失Props | Vue3组件缺少React中的某个Prop | 阻断，人工添加 |
| 缺失State | Vue3组件缺少React中的某个State | 阻断，人工添加 |
| 缺失方法 | Vue3组件缺少React中的某个方法 | 阻断，人工添加 |
| 缺失生命周期 | Vue3组件缺少React中的某个生命周期对应 | 阻断，人工添加 |
| DOM结构差异过大 | 差异率≥1% | 阻断，人工检查模板 |
| 编译错误 | TypeScript或Vue模板编译失败 | 阻断，人工修复 |
| 禁止的API使用 | 直接import axios/createRouter等 | 阻断，人工替换 |

### 7.3 自动修复流程

```
1. 执行验证 → 发现违规项
2. 分类：可自动修复 vs 不可自动修复
3. 对可自动修复项执行修复
4. 记录修复操作到日志
5. 重新执行验证
6. 若仍有不可自动修复项 → 阻断
7. 若全部通过 → 继续
```

## 八、回滚规格

### 8.1 组件级回滚

| 操作 | 实现 |
|------|------|
| 备份 | 转换前复制到 `.migration-backup/components/{componentName}_{timestamp}/` |
| 日志 | 写入 `.migration-logs/{componentName}_{timestamp}.json` |
| 回滚 | 从备份目录恢复原始文件 |
| 重试 | 删除Vue3文件，重新执行转换+验证 |

### 8.2 阶段级回滚

| 操作 | 实现 |
|------|------|
| Git提交 | `git add -A && git commit -m "stage({stageName}): verified at {timestamp}"` |
| 回滚 | `git reset --hard {stageCommitHash}` |
| 重启 | 从指定阶段重新执行 |

### 8.3 全项目回滚

| 操作 | 实现 |
|------|------|
| 备份 | 转换前复制整个项目到 `.migration-backup/project_{timestamp}/` |
| 回滚 | 从备份目录恢复整个项目 |
| 保留 | 所有中间文件/日志保留在 `.migration-backup/` 和 `.migration-logs/` |

## 九、v3.0 深度映射验证规格

### 9.1 交互逻辑映射验证（verifyInteractionMapping）

验证 React 事件处理器到 Vue 事件绑定的完整映射。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `onClick` | `@click` | 事件名映射正确，处理函数存在 |
| `onChange` | `@input`/`@change` | 根据元素类型（input/select/textarea）映射 |
| `onSubmit` | `@submit.prevent` | 含preventDefault映射 |
| `onFocus`/`onBlur` | `@focus`/`@blur` | 直接映射 |
| `onKeyDown`/`onKeyUp` | `@keydown`/`@keyup` | 直接映射，key修饰符检查 |
| `onMouseEnter`/`onMouseLeave` | `@mouseenter`/`@mouseleave` | 直接映射 |
| 自定义Handler | `@custom-event` | 函数名→事件名映射 |

**通过标准**：`mappedInteractions / totalInteractions = 100%`，unmappedInteractions 为空。

### 9.2 响应式状态映射验证（verifyReactiveStateMapping）

验证 React useState/useReducer 到 Vue3 ref/reactive 的正确转换。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `useState(initial)` | `ref(initial)` | 名称、类型、初始值一致 |
| `useReducer(reducer, init)` | `reactive({...})` + 自定义方法 | 状态结构和方法语义等价 |
| `useMemo(fn, deps)` | `computed(fn)` | 计算逻辑和依赖一致 |
| `useRef(val)` | `ref(val)` / `shallowRef(val)` | 名称、类型、初始值一致 |

**通过标准**：`mappedStates / totalStates = 100%`，unmappedStates 为空。

### 9.3 生命周期映射深度验证（verifyLifecycleMappingDeep）

验证 useEffect 的依赖项到 Vue3 watch 的精确映射。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `useEffect(fn, [])` | `onMounted(fn)` | 空依赖=挂载 |
| `useEffect(fn, [dep])` | `watch(dep, fn)` | 依赖项精确匹配 |
| `useEffect(fn)` | `watchEffect(fn)` | 无依赖=每次更新 |
| `useEffect(() => { return cleanup }, deps)` | `watch(deps, (..., onCleanup) => { onCleanup(cleanup) })` | cleanup函数映射 |
| `useLayoutEffect(fn, [])` | `onMounted(fn)` | 注意同步时序差异 |

**通过标准**：`mappedLifecycles / totalLifecycles = 100%`，unmappedLifecycles 为空。

### 9.4 条件渲染映射验证（verifyConditionalRenderMapping）

验证 React 条件渲染到 Vue3 v-if/v-else 的正确转换。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `{cond && <X/>}` | `<X v-if="cond"/>` | 条件表达式语义等价 |
| `{cond ? <A/> : <B/>}` | `<A v-if="cond"/><B v-else/>` | 三元表达式完整映射 |
| `{cond ? <A/> : null}` | `<A v-if="cond"/>` | null分支映射为v-if |
| 嵌套条件 | v-if + v-else-if | 层级和逻辑完整 |

**通过标准**：`mappedConditionals / totalConditionals = 100%`，unmappedConditionals 为空。

### 9.5 列表渲染映射验证（verifyListRenderMapping）

验证 React .map() 到 Vue3 v-for 的正确转换。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `list.map(item => <X key={item.id}/>)` | `<X v-for="item in list" :key="item.id"/>` | 迭代逻辑和key完整映射 |
| `list.map((item, idx) => ...)` | `<X v-for="(item, idx) in list">` | 索引变量映射 |
| 嵌套.map() | 嵌套v-for | 层级完整 |

**通过标准**：`mappedLists / totalLists = 100%`，unmappedLists 为空，所有 v-for 必须有 :key。

### 9.6 v-model映射验证（verifyVModelMapping）

验证 React 受控组件到 Vue3 v-model 的正确转换。

| React模式 | Vue3目标 | 验证规则 |
|-----------|----------|----------|
| `<input value={v} onChange={fn}/>` | `<input v-model="v"/>` | 双向绑定映射 |
| `<input checked={v} onChange={fn}/>` | `<input v-model="v"/>` | checkbox映射 |
| `<select value={v} onChange={fn}/>` | `<select v-model="v"/>` | 下拉选择映射 |
| `<textarea value={v} onChange={fn}/>` | `<textarea v-model="v"/>` | 文本域映射 |

**通过标准**：`mappedVModels / totalControlled = 100%`，unmappedVModels 为空。

### 9.7 组件注册验证（verifyComponentRegistration）

验证 Vue3 组件中使用的子组件是否已正确注册。

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| 模板中使用PascalCase组件 | components选项或`<script setup>`导入中存在 | 100%注册 |
| 全局组件 | app.component()注册 | 仅验证引用 |
| 异步组件 | defineAsyncComponent | 导入路径可解析 |

**通过标准**：unregisteredComponents 为空。

### 9.8 样式隔离验证（verifyStyleIsolation）

验证 Vue3 组件样式隔离（scoped）覆盖率。

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| `<style scoped>` | 所有style标签应有scoped | 100% scoped |
| 未scoped样式 | 检测潜在样式泄漏 | 零泄漏风险 |
| CSS Module | 检测module属性使用 | 正确使用 |

**通过标准**：unscopedStyleBlocks = 0，potentialLeaks 为空。

### 9.9 导入导出链验证（verifyImportExportChain）

验证 Vue3 组件的导入路径可解析性和导出链完整性。

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| import路径 | 解析为项目内实际文件或node_modules | 100%可解析 |
| 具名导入 | export中存在对应specifier | 100%匹配 |
| 默认导入 | export default存在 | 100%匹配 |
| 类型导入 | type-only import路径可解析 | 100%可解析 |

**通过标准**：unresolvedImports 为空。

## 十、v3.0 L3 深度项目验证规格

### 10.1 路由-组件映射验证（verifyRouteComponentMapping）

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| 路由配置解析 | 解析router/index.ts所有路由记录 | 全部解析 |
| 组件文件存在 | lazy import路径对应文件存在 | 100%存在 |
| 组件可导入 | import()目标模块有default导出 | 100%可导入 |
| 嵌套路由 | children路由组件验证 | 全部验证 |

**通过标准**：unresolvedRoutes 为空。

### 10.2 API类型定义完整性验证（verifyApiTypeDefinitions）

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| API函数数量 | 扫描src/api/目录所有导出函数 | 全部识别 |
| 类型定义匹配 | 每个API函数有对应TypeScript类型 | 100%有类型 |
| 请求/响应类型 | Request/Response类型定义存在 | 100%定义 |
| 导出完整性 | 类型正确导出供使用 | 100%导出 |

**通过标准**：undefinedApis 为空。

### 10.3 组件依赖图验证（verifyComponentDependencyGraph）

| 检查项 | 验证规则 | 通过标准 |
|--------|----------|----------|
| 依赖关系构建 | 解析views/和components/的import | 全部构建 |
| 循环依赖检测 | DFS检测环 | 零循环依赖 |
| 缺失依赖 | import目标文件存在 | 零缺失 |
| 跨层级引用 | views→components→utils合法 | 符合编码规范 |

**通过标准**：circularDependencies 为空，missingDependencies 为空。

### 10.4 verifyProjectStatic v3.0 增强集成

`verifyProjectStatic` v3.0 在原有 TypeScript编译 + ESLint 检查基础上，自动集成：
1. `verifyRouteComponentMapping` — 路由-组件映射验证
2. `verifyApiTypeDefinitions` — API类型定义完整性验证
3. `verifyComponentDependencyGraph` — 组件依赖图验证

`passed` 条件增加：`depGraphResult.passed`（无循环依赖和缺失依赖）。

## 十一、v3.0 深度验证报告规格

### 11.1 深度组件验证报告（generateDeepComponentReport）

报告结构：
```
# 深度组件验证报告：{componentName}
## 基础验证
  - 语义一致性：{passed/failed}，差异项数：{n}
  - 规范合规：{passed/failed}，违规数：{n}
  - 静态语法：{passed/failed}，错误数：{n}
  - DOM结构：{passed/failed}，差异率：{x}%
## 深度映射验证
  - 交互逻辑映射：{mapped}/{total}，未映射：{list}
  - 响应式状态映射：{mapped}/{total}，未映射：{list}
  - 生命周期映射：{mapped}/{total}，未映射：{list}
  - 条件渲染映射：{mapped}/{total}，未映射：{list}
  - 列表渲染映射：{mapped}/{total}，未映射：{list}
  - v-model映射：{mapped}/{total}，未映射：{list}
  - 组件注册：{registered}/{used}，未注册：{list}
  - 样式隔离：{scoped}/{total}，泄漏：{list}
  - 导入导出链：{resolved}/{total}，未解析：{list}
## 总体评估
  - 结论：{PASSED/FAILED}
```

### 11.2 深度阶段验证报告（generateDeepStageReport）

报告结构：
```
# 深度阶段验证报告：{stageName}阶段（v3.0）
## 基础验证项
  - {基础check列表与结果}
## 深度内容验证（v3.0）
  - {深度check列表与结果}
## 详情
  - {各检查项详细输出}
## 总体评估
  - 通过率：{passed}/{total}
  - 结论：{PASSED/FAILED}
```


---

## [verify/verification_spec.md]

# Verifier 变更记录

与 [scripts/ksp-verifier.ts](../scripts/ksp-verifier.ts) 头部版本注释对齐。

## v3.0.0

- **L1 深度映射验证**（9项新增）：
  - `verifyInteractionMapping`：React事件处理器→Vue事件绑定完整映射验证
  - `verifyReactiveStateMapping`：useState/useReducer→ref/reactive正确性验证
  - `verifyLifecycleMappingDeep`：useEffect deps→watch deps精确匹配验证
  - `verifyConditionalRenderMapping`：条件渲染（`{cond && <X/>}` → `v-if`）映射验证
  - `verifyListRenderMapping`：`.map()` → `v-for :key` 映射验证
  - `verifyVModelMapping`：受控组件→v-model转换验证
  - `verifyComponentRegistration`：子组件注册完整性验证
  - `verifyStyleIsolation`：`<style scoped>`覆盖率和样式泄漏检测
  - `verifyImportExportChain`：import路径解析和export链路验证
- **`verifyComponentDeep`**：一键执行基础L1 + 9项深度映射验证，返回 `DeepComponentVerifyReport`
- **L2 深度内容验证增强**：
  - `verifyInitStage`：vite.config.ts/tsconfig.json/main.ts/router/index.ts/package.json **内容**深度校验
  - `verifyAnalyzeStage`：页面/组件/API数量统计、双工程上下文验证、交互分析报告检查、迁移计划内容检查
  - `verifyTransformStage`：导入导出链验证、组件注册内容验证
  - `verifyFixStage`：修复后文件重新验证
  - `verifyAssembleStage`：路由内容验证、路由-组件映射、组件注册内容、Store模块内容、API类型定义完整性
- **L3 深度项目验证**（3项新增）：
  - `verifyRouteComponentMapping`：路由-组件映射验证
  - `verifyApiTypeDefinitions`：API类型定义完整性验证
  - `verifyComponentDependencyGraph`：组件依赖图验证（循环依赖、缺失依赖）
- **`verifyProjectStatic` v3.0**：集成路由映射/API类型/依赖图三项深度检查
- **深度报告**：
  - `generateDeepComponentReport`：深度组件验证报告
  - `generateDeepStageReport`：深度阶段验证报告
- **新增类型导出**：`InteractionMappingResult`, `ReactiveStateMappingResult`, `LifecycleMappingDeepResult`, `ConditionalRenderMappingResult`, `ListRenderMappingResult`, `VModelMappingResult`, `ComponentRegistrationResult`, `StyleIsolationResult`, `ImportExportChainResult`, `DeepComponentVerifyReport`, `RouteComponentMappingResult`, `ApiTypeDefResult`, `DependencyGraphResult`, `DeepStageVerifyReport`, `InitConfigVerifyResult`

## v2.2.2

- **`StageType`** 增加 **`修复`**，与 `ksp-migrate-manager` 总控「转换 → **修复** → 组装」顺序一致。
- 新增 **`verifyFixStage`**（并由 `verifyStage('修复', …)` 调度）：校验 `targetPath/proj-context/manual-fix-list.md` 是否存在且其中 **🔴 阻断性** 计数为 0；导出 `verifyFixStage`。
- **`CheckpointManager.getLatestCompletedStage` / `getNextStage`** 的阶段序列插入 **`修复`**。

## v2.2.1

- 导出 **`installVerifierVisualDeps`**：在含 `package.json` 的目录执行 `npm install` 三件套 + 可选 `playwright install chromium`。
- **`verifyProject` / `runProjectVisualCompare`**：支持 **`autoInstallVisualDeps`**、**`visualDepsInstallRoot`**、**`autoInstallPlaywrightBrowsers`**、**`visualDepsNpmTimeoutMs`**；自动安装后仍解析失败时视觉项 **`passed: false`**（与未开启自动安装时的「仅跳过」区分）。

## v2.2

- **视觉对比落地**：`verifyProject` 在传入 `reactProjectPath` 且可解析 `playwright` + `pixelmatch` + `pngjs` 时，双端 `vite dev`、Playwright 固定视口截图、像素差异率判定（默认阈值与 `DOM_DIFF_THRESHOLD` 一致，默认路由 `['/']`）；产出 `migration-screenshots/react|vue|diff/`。
- 新增导出 **`verifyProjectVisual`**；`VisualVerifyResult` 增加可选 **`pages`** 逐路由明细。
- `ProjectVerifyOptions` 扩展：`reactDevPort`、`vueDevPort`、`visualRoutes`、`visualDiffThresholdPercent`、视口与导航超时等。
- 未安装依赖或未配置 `reactProjectPath`：不阻断 `verifyProject` 总通过（跳过或说明）；依赖缺失说明见 [visual_setup.md](visual_setup.md)。
- 本技能目录增加 [package.json](../package.json) 便于 `npm install` 安装可选依赖。
- `http` 就绪探测回调参数类型收窄为 `IncomingMessage`。

## v2.1

- 修复 `validateKspSpec` 中 defineProps / defineEmits 检测（regex，含空格场景）。
- 修复 `verifyInitStage` 缺少 `src/hooks`、`src/svg-icon` 目录检查（对齐 ksp-spec v2.1）。
- 修复 `autoFixViolations`：Props/Emits 类型修复逻辑；SFC 重排不丢失块间内容。
- `CheckpointManager`：同步 fs 方法改为异步。
- 支持 `KspConfig`（`excludedRules` / `customRules`，对齐 ksp-utils v2.1）。
- `verifyStage` 组件统计改为查询验证日志，不仅检查文件存在。
- 改进 `verifyAssembleStage` API 完整性检查、`verifyProjectRuntime` 服务就绪轮询、`verifySecurity` 排除测试目录、`incrementalVerify` 增加静态语法检查。
- import axios 检测修复（区分 default import 与命名导入）。
- 版本与 ksp-utils v2.1 对齐。

## v2.0（企业级基线）

- `CheckpointManager`：阶段检查点、断点续验。
- `incrementalVerify`：仅验证变更文件。
- `verifySecurity` / `verifyCompatibility`：安全与兼容性扩展。
- 报告增强：`traceId`、`generateEnhancedStageReport` 等。
- `validateKspSpec`：Store 命名冲突、`layout.name` 等检查扩展。
- 统一 `KspSkillResult` 风格返回（见脚本类型与注释）。

---

## [verify/verification_spec.md]

# 三级验证报告模板定义

配套：[人工门禁展示规范](human_gate.md) · [版本变更](changelog.md)

## 一、组件级验证报告模板

```plain
# 组件验证报告：{componentName}.vue
转换版本：{version}
转换时间：{timestamp}
验证耗时：{costTime}秒

## 1. 语义一致性验证：{semanticStatus}（{matchedNodes}/{totalNodes}节点匹配）
{semanticDetails}
- Props验证：{propsMatched}/{propsTotal}匹配{propsDiff}
- State验证：{stateMatched}/{stateTotal}匹配{stateDiff}
- 方法验证：{methodsMatched}/{methodsTotal}匹配{methodsDiff}
- 生命周期验证：{lifecycleMatched}/{lifecycleTotal}匹配{lifecycleDiff}
- 模板节点验证：{templateMatched}/{templateTotal}匹配{templateDiff}
- 事件绑定验证：{eventsMatched}/{eventsTotal}匹配{eventsDiff}

## 2. 规范合规性验证：{specStatus}（{forbiddenErrors}强制错误，{warnings}警告）
{specDetails}
{#each violation}
- [{severity}] {rule}：{message}（第{line}行）→ 建议：{suggestion}
{/each}

## 3. 静态语法与类型验证：{syntaxStatus}（{errors}错误）
{syntaxDetails}
{#each error}
- 第{line}行第{column}列：{errorDescription}（{errorCode}）
{/each}

## 4. DOM结构快照验证：{domStatus}（差异率{diffRate}%）
{domDetails}
- React节点数：{reactNodeCount}
- Vue3节点数：{vueNodeCount}
- 属性差异：{attrDiffCount}处
- 层级差异：{levelDiffCount}处
- 样式类名差异：{classDiffCount}处

## 自动修复记录
{#each autoFix}
- [{fixType}] {original} → {fixed}（修复{fixResult}）
{/each}

## 验证结论
{conclusion}
{#if blocked}
❌ 验证被阻断：{blockReason}
需要人工介入修复以下问题：
{#each blockIssue}
- {issue}
{/each}
{/if}
```

### 语义一致性验证明细格式

```plain
Props验证：
✅ userId: string（匹配）
✅ userName: string（匹配）
✅ isVisible: boolean = false（匹配）
❌ onDelete: (id: string) => void（缺失）

State验证：
✅ loading: boolean = false（匹配）
❌ currentPage: number（初始值不匹配：React=1, Vue=0）

方法验证：
✅ handleDelete(id: string): void（匹配）
✅ loadData(): Promise<void>（匹配）
❌ formatName(name: string): string（缺失）

生命周期验证：
✅ componentDidMount → onMounted（匹配）
❌ useEffect([userId]) → 缺失对应的watch

模板节点验证：
✅ <div class="page-wrap">（匹配）
✅ <el-table :data="list">（匹配）
❌ <el-button @click="handleAdd">（React中为onClick）

事件绑定验证：
✅ onClick → @click（匹配）
❌ onChange → 缺失对应@input/@change
```

## 二、阶段级验证报告模板

### 初始化阶段

```plain
# 阶段验证报告：初始化阶段
执行时间：{timestamp}

## 校验项
✅ 项目目录结构：{status}（{matchCount}/{totalCount}项与标准一致）
❌ 配置文件完整性：{status}（{missingFiles}个缺失）
  - 缺失：{missingFileList}
✅ 框架基础代码：{status}（main.ts/router/index.ts/lib.ts均符合规范）
✅ 依赖配置：{status}（package.json包含所有必需依赖）

总耗时：{costTime}
警告数：{warningCount}
```

### 分析阶段

```plain
# 阶段验证报告：分析阶段
执行时间：{timestamp}

## 校验项
✅ 源项目扫描完整性：{status}（{pageCount}页面/{componentCount}组件/{apiCount}API/{routeCount}路由已识别）
✅ 双工程上下文完整性：{status}（{contextFields}/{totalFields}项已填充）
✅ 任务拆分合理性：{status}（{taskCount}个任务，平均{avgLines}行/任务）
  - 任务大小分布：{sizeDistribution}
  - 依赖关系：{dependencyStatus}
✅ 迁移计划可行性：{status}（{stageCount}个阶段，优先级正确）

总耗时：{costTime}
警告数：{warningCount}
```

### 转换阶段

```plain
# 阶段验证报告：转换阶段
执行时间：{timestamp}

## 校验项
✅ 组件转换完成率：{status}（{completedCount}/{totalCount}组件已转换）
✅ 组件级验证通过率：{status}（{passedCount}/{totalCount}组件验证通过）
✅ 导入导出关系验证：{status}（{importErrors}个导入错误）
✅ 命名规范验证：{status}（{namingErrors}个命名不规范）
✅ 文件/功能完整性：{status}（{missingFiles}个缺失文件，{missingFunctions}个缺失功能）

## 组件转换统计
总转换耗时：{totalCostTime}分{avgCostTime}秒
平均每个组件耗时：{avgPerComponent}秒
总警告数：{totalWarnings}个

## 未通过组件
{#each failedComponent}
- {componentName}：{failReason}
{/each}
```

### 组装阶段

```plain
# 阶段验证报告：组装阶段
执行时间：{timestamp}

## 校验项
✅ 路由配置完整性：{status}（{routeCount}个路由，{missingRoutes}个缺失）
✅ API接口完整性：{status}（{apiCount}个接口，{missingApis}个缺失）
✅ 状态管理完整性：{status}（{storeModules}个模块已配置）
✅ 全局组件注册：{status}（{globalComponents}个组件已注册）
✅ 全局样式整合：{status}（{styleFiles}个样式文件已整合，{conflicts}个冲突）

总耗时：{costTime}
警告数：{warningCount}
```

### 验证阶段（自举验证）

```plain
# 阶段验证报告：验证阶段（自举）
执行时间：{timestamp}

## 校验项
✅ 验证工具逻辑正确性：{status}（{testCases}/{totalTestCases}测试用例通过）
✅ 验证报告完整性：{status}（{reportFields}/{totalFields}项已填写）
✅ 问题记录分类正确性：{status}（{classifiedIssues}/{totalIssues}项已正确分类）

总耗时：{costTime}
```

## 三、全项目验证报告模板

```plain
# 全项目验证报告
项目路径：{projectPath}
验证时间：{timestamp}

## 1. 全项目静态验证：{staticStatus}
- TypeScript编译：{tscStatus}（{tsErrors}个错误）
- ESLint检查：{eslintStatus}（{eslintErrors}个强制错误，{eslintWarnings}个警告）
- 路由-组件映射：{routeMappingStatus}（{missingMappings}个缺失映射）
- API类型定义：{apiTypeDefStatus}（{missingTypeDefs}个缺失定义）

## 2. 生产构建验证：{buildStatus}
- 构建状态：{buildResult}
- 构建耗时：{buildTime}秒
- dist目录产物：{distStatus}
  - JS文件数：{jsFileCount}个
  - 最大JS文件：{maxJsSize}KB（限制500KB）
  - 总产物大小：{totalSize}MB（限制5MB）
- CDN依赖：{cdnStatus}（{cdnCount}个依赖，{failedCdn}个不可访问）

## 3. 运行时自动化验证：{runtimeStatus}
- 开发服务器：{serverStatus}（端口{port}）
- 页面加载：{pageLoadStatus}（{successPages}/{totalPages}页面正常加载）
- HTTP状态码：{httpStatus}（{failedPages}个非200页面）
- 控制台错误：{consoleStatus}（{consoleErrors}个错误）
- 截图保存：{screenshotStatus}（{screenshotCount}张截图保存至./migration-screenshots/）
- 冒烟测试：{smokeStatus}（{passedTests}/{totalTests}测试通过）

## 4. 视觉对比验证：{visualStatus}（可选）
- React项目启动：{reactServerStatus}
- Vue3项目启动：{vueServerStatus}
- 截图对比：{compareStatus}（{comparedPages}个页面已对比）
- 平均差异率：{avgDiffRate}%
- 最大差异率：{maxDiffRate}%（页面：{maxDiffPage}）

## 总结
总验证耗时：{totalCostTime}分{totalCostSeconds}秒
人工验收预计耗时：{estimatedManualMinutes}分钟

需要人工关注的问题：
{#each manualAttentionItem}
{i}. {description}
{/each}
```

## 四、报告文件存储规范

| 报告类型 | 存储路径 | 命名规则 |
|----------|----------|----------|
| 组件级报告 | `./migration-reports/components/` | `{componentName}_v{version}_{timestamp}.md` |
| 阶段级报告 | `./migration-reports/stages/` | `{stageName}_v{version}_{timestamp}.md` |
| 全项目报告 | `./migration-reports/` | `project_v{version}_{timestamp}.md` |
| 运行时截图 | `./migration-screenshots/` | `{pageName}_{timestamp}.png` |
| 视觉对比 | `./migration-screenshots/diff/` | `{pageName}_diff_{timestamp}.png` |

## 五、版本记录与追溯格式

每个验证报告末尾附带版本追溯信息：

```plain
---
转换版本：{version}
验证引擎版本：{verifierVersion}
ksp-spec版本：{specVersion}
ksp-utils版本：{utilsVersion}
Git提交：{gitCommit}
验证时间：{verifyTimestamp}
验证耗时：{costTime}ms
自动修复数：{autoFixCount}
人工介入数：{manualInterventionCount}
---
```
