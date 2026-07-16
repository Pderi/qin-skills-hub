/**
 * Atomic Converter v4.0 — AI驱动的原子级React组件转换工具层
 *
 * 【架构变更 v3.x → v4.0】
 *   v3.x: 脚本正则 → 自动生成Vue代码 → 门禁失败 → 降低阈值 → "通过"
 *   v4.0: 脚本AST提取结构化数据 → AI理解语义 → AI手写Vue代码 → 严格验证
 *
 * 本脚本的角色：确定性工具层（不是转换器本身）
 *   - AST解析：从React组件提取结构化信息（Props/State/Hooks/Imports/JSX原文）
 *   - 常量映射表：Ant Design→Element Plus、React事件→Vue事件等
 *   - 文件IO：UTF-8安全读写
 *   - 乱码扫描：U+FFFD / ???? / 异常HTML实体
 *   - SFC自校验：结构完整性、CSS-in-JS残留、JSX残留、编码规范
 *   - 分批计划：从migrate-task.md生成CONVERT_BATCH_PLAN.md/进度跟踪
 *   - 代码格式化：基础KSP格式化
 *
 * 注意：本脚本不再包含任何"自动转换"逻辑。
 * JSX→Vue Template、CSS-in-JS→Less、Hook→Composition API 等语义转换，
 * 均由AI智能体理解源代码后手工完成。
 */

import * as fs from 'fs'
import * as path from 'path'

// ============================================================================
// Babel AST解析器加载（可选依赖，缺失时回退正则模式）
// ============================================================================

let babelParser: typeof import('@babel/parser') | null = null
let babelTraverse: typeof import('@babel/traverse') | null = null
let babelTypes: typeof import('@babel/types') | null = null
let astParserAvailable = false

try {
  babelParser = require('@babel/parser')
  babelTraverse = require('@babel/traverse')
  babelTypes = require('@babel/types')
  astParserAvailable = true
} catch {
  astParserAvailable = false
}

// ============================================================================
// 类型定义
// ============================================================================

/** React语义模型（AST解析产物，供AI理解用） */
interface ReactSemanticModel {
  componentName: string
  filePath: string
  props: PropDefinition[]
  state: StateDefinition[]
  hooks: HookDefinition[]
  eventHandlers: EventHandler[]
  template: TemplateNode[]
  styles: StyleDefinition[]
  imports: ImportDefinition[]
  exports: ExportDefinition[]
  isClassComponent: boolean
  /** React return JSX原文（最重要的参考信息之一） */
  rawTemplate: string
  /** React组件源码全文 */
  rawSource: string
}

interface PropDefinition {
  name: string
  type: string
  required: boolean
  defaultValue: string | null
  description: string | null
}

interface StateDefinition {
  name: string
  type: 'useState' | 'useReducer' | 'useRef' | 'useContext'
  valueType: string
  initialValue: string
  setterName: string | null
  contextName: string | null
}

interface HookDefinition {
  type: 'useEffect' | 'useLayoutEffect' | 'useCallback' | 'useMemo' | 'useRef' | 'useContext' | 'custom'
  name: string
  dependencies: string[]
  body: string
  cleanup: string | null
  rawCode: string
}

interface EventHandler {
  name: string
  eventType: string
  parameters: string[]
  body: string
}

interface TemplateNode {
  type: 'element' | 'component' | 'text' | 'expression' | 'conditional' | 'list'
  tagName: string
  attributes: AttributeDefinition[]
  children: TemplateNode[]
  content: string | null
  condition: string | null
  listExpression: string | null
  listVariable: string | null
}

interface StyleDefinition {
  type: 'inline' | 'css-modules' | 'css-in-js' | 'imported' | 'global'
  content: string
  source: string | null
  module: string | null
  styledComponentName?: string
  styledHtmlTag?: string
  hasPropsRef?: boolean
}

interface ImportDefinition {
  source: string
  specifiers: string[]
  isDefault: boolean
  isTypeOnly: boolean
}

interface ExportDefinition {
  name: string
  type: 'default' | 'named'
  isTypeOnly: boolean
}

interface AttributeDefinition {
  name: string
  value: string
  isDynamic: boolean
  isEvent: boolean
}

/** Vue3 SFC自校验结果 */
interface SelfValidateResult {
  passed: boolean
  errors: string[]
  warnings: string[]
}

/** 乱码扫描结果 */
interface GarbledTextResult {
  clean: boolean
  issues: GarbledTextIssue[]
}

interface GarbledTextIssue {
  line: number
  column: number
  context: string
  reason: string
}

/** 分批计划 */
interface BatchPlan {
  project: string
  sourcePath: string
  targetPath: string
  generatedAt: string
  totalBatches: number
  totalTasks: number
  batches: BatchDefinition[]
}

interface BatchDefinition {
  batchId: string
  tier: string
  name: string
  taskIds: string[]
  taskCount: number
  dependsOnBatches: string[]
  sources: string[]
  targets: string[]
  /** v1.1 P0 动态批量：本批权重总和（预算 ≤5） */
  batchWeight?: number
  /** simple=全 light；mixed=含 medium；heavy=含 heavy(5) */
  p0Profile?: 'simple' | 'mixed' | 'heavy'
  /** taskId → { weight, profile, reason } */
  taskWeightDetails?: Array<{ taskId: string; weight: number; profile: string; reason: string }>
}

const P0_BATCH_BUDGET = 5

type P0Weight = 1 | 2 | 5
type P0Profile = 'light' | 'medium' | 'heavy'

interface P0WeightEstimate {
  weight: P0Weight
  profile: P0Profile
  reason: string
}

function resolveReactSourceRoot(migrateContent: string, projContextPath: string): string | null {
  const m = migrateContent.match(/sourcePath:\s*(\S+)/i)
  if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  const analyzeDir = path.join(projContextPath, 'analyze')
  const parent = path.dirname(projContextPath)
  for (const candidate of [parent, path.dirname(parent)]) {
    const marker = path.join(candidate, 'package.json')
    if (fs.existsSync(marker)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(marker, 'utf-8')) as { dependencies?: Record<string, unknown> }
        if (pkg.dependencies?.react) return candidate
      } catch {
        /* ignore */
      }
    }
  }
  return null
}

function estimateP0Weight(
  task: { sourceFile: string; name: string; priority: string },
  reactRoot: string | null
): P0WeightEstimate {
  const src = task.sourceFile.toLowerCase()
  const name = task.name.toLowerCase()
  let lineCount = 0
  if (reactRoot) {
    const full = path.join(reactRoot, task.sourceFile.replace(/^\//, ''))
    if (fs.existsSync(full)) {
      lineCount = fs.readFileSync(full, 'utf-8').split(/\r?\n/).length
    }
  }
  const hasModal = /dialog|modal|drawer/.test(src) || /dialog|modal|drawer/.test(name)
  const hasForm = /form|editor|wizard/.test(src) || /form|editor|wizard/.test(name)
  const isHigh = task.priority === 'high'

  if (lineCount > 400 || (lineCount > 250 && hasModal) || (hasForm && lineCount > 300) || isHigh) {
    return { weight: 5, profile: 'heavy', reason: `lines≈${lineCount}, modal/form/high-risk` }
  }
  if (lineCount >= 150 || hasModal || hasForm) {
    return { weight: 2, profile: 'medium', reason: `lines≈${lineCount}${hasModal ? ', modal' : ''}${hasForm ? ', form' : ''}` }
  }
  return { weight: 1, profile: 'light', reason: `lines≈${lineCount || 'unknown'}` }
}

function packP0TasksIntoBatches(
  p0Tasks: Array<{
    id: string
    type: string
    sourceFile: string
    targetFile: string
    dependencies: string[]
    priority: string
    name: string
  }>,
  reactRoot: string | null,
  startBatchNum: number
): { batches: BatchDefinition[]; nextBatchNum: number } {
  const batches: BatchDefinition[] = []
  let batchNum = startBatchNum
  let current: typeof p0Tasks = []
  let currentWeight = 0
  let currentDetails: BatchDefinition['taskWeightDetails'] = []

  const flush = (): void => {
    if (current.length === 0) return
    const profiles = currentDetails!.map(d => d.profile)
    const p0Profile: BatchDefinition['p0Profile'] = profiles.every(p => p === 'light')
      ? 'simple'
      : profiles.some(p => p === 'heavy')
        ? 'heavy'
        : 'mixed'
    const slugBase = current[0].name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '') || 'components'
    const simpleTag = p0Profile === 'simple' && current.length >= 4 ? '-simple' : ''
    batches.push({
      batchId: `batch-${String(batchNum).padStart(2, '0')}-p0${simpleTag}-${slugBase.toLowerCase().slice(0, 24)}`,
      tier: 'P0',
      name: `公共组件-${batchNum - startBatchNum + 1}`,
      taskIds: current.map(t => t.id),
      taskCount: current.length,
      dependsOnBatches: [],
      sources: current.map(t => t.sourceFile),
      targets: current.map(t => t.targetFile),
      batchWeight: currentWeight,
      p0Profile,
      taskWeightDetails: [...currentDetails!],
    })
    batchNum++
    current = []
    currentWeight = 0
    currentDetails = []
  }

  for (const task of p0Tasks) {
    const est = estimateP0Weight(task, reactRoot)
    const w = est.weight
    if (w === 5 && current.length > 0) flush()
    if (currentWeight + w > P0_BATCH_BUDGET && current.length > 0) flush()
    current.push(task)
    currentWeight += w
    currentDetails!.push({ taskId: task.id, weight: w, profile: est.profile, reason: est.reason })
    if (w === 5) flush()
  }
  flush()
  return { batches, nextBatchNum: batchNum }
}

/** 单个任务转换结果 */
interface TaskResult {
  taskId: string
  sourceFile: string
  targetFile: string
  status: 'passed' | 'failed'
  garbledScanPassed: boolean
  errors: string[]
}

// ============================================================================
// 常量映射表（AI转换时必须参考）
// ============================================================================

/** 标准Prettier配置 */
const KSP_PRETTIER_CONFIG = {
  printWidth: 120,
  singleQuote: true,
  semi: false,
  trailingComma: 'none' as const,
  arrowParens: 'avoid' as const,
  tabWidth: 2,
  useTabs: false,
  endOfLine: 'lf' as const,
}

/** 规范导入顺序 */
const KSP_IMPORT_ORDER = ['vue', 'vue-router', 'pinia', 'third-party', 'ksp-global', 'alias', 'relative', 'type'] as const

/** 禁止API替换映射 */
const KSP_BANNED_API_MAP: Record<string, string> = {
  "import axios from 'axios'": "import request from '@/utils/request'",
  'window.alert': 'ElMessage.warning',
  'window.confirm': 'ElMessageBox.confirm',
  'createRouter': '// 路由表使用export default {}格式',
}

/** React→Vue事件映射 */
const REACT_VUE_EVENT_MAP: Record<string, string> = {
  onClick: 'click', onChange: 'change', onSubmit: 'submit',
  onFocus: 'focus', onBlur: 'blur', onInput: 'input',
  onKeyUp: 'keyup', onKeyDown: 'keydown', onKeyPress: 'keypress',
  onMouseEnter: 'mouseenter', onMouseLeave: 'mouseleave',
  onDoubleClick: 'dblclick', onScroll: 'scroll', onResize: 'resize',
  onDragStart: 'dragstart', onDragEnd: 'dragend',
  onDragOver: 'dragover', onDrop: 'drop',
}

/** React Hook → Vue3映射（供AI参考） */
const REACT_HOOK_VUE_MAP: Record<string, string> = {
  useState: 'ref/reactive',
  useEffect: 'watch/onMounted',
  useLayoutEffect: 'watch(flush:sync)/onMounted',
  useMemo: 'computed',
  useCallback: 'direct-function',
  useRef: 'ref',
  useContext: 'inject/Pinia',
  useReducer: 'reactive+methods',
}

/** React Router → Vue Router 映射 */
const REACT_ROUTER_VUE_MAP: Record<string, string> = {
  'useHistory': 'useRouter',
  'useNavigate': 'useRouter().push',
  'useLocation': 'useRoute',
  'useParams': 'useRoute().params',
  'useRouteMatch': 'useRoute',
  '<Link to=': '<router-link to=',
  '<NavLink to=': '<router-link to=',
}

/** Ant Design → Element Plus 组件名映射 */
const ANT_DESIGN_ELEMENT_MAP: Record<string, string> = {
  'Button': 'ElButton',
  'Input': 'ElInput',
  'Input.Search': 'ElInput',
  'Input.TextArea': 'ElInput (type="textarea")',
  'Select': 'ElSelect',
  'Select.Option': 'ElOption',
  'Modal': 'ElDialog',
  'Table': 'ElTable',
  'Table.Column': 'ElTableColumn',
  'DatePicker': 'ElDatePicker',
  'TimePicker': 'ElTimePicker',
  'Form': 'ElForm',
  'Form.Item': 'ElFormItem',
  'Menu': 'ElMenu',
  'Menu.Item': 'ElMenuItem',
  'Dropdown': 'ElDropdown',
  'Popconfirm': 'ElPopconfirm',
  'Tooltip': 'ElTooltip',
  'Tag': 'ElTag',
  'Card': 'ElCard',
  'Tabs': 'ElTabs',
  'TabPane': 'ElTabPane',
  'Collapse': 'ElCollapse',
  'Collapse.Panel': 'ElCollapseItem',
  'Switch': 'ElSwitch',
  'Checkbox': 'ElCheckbox',
  'Checkbox.Group': 'ElCheckboxGroup',
  'Radio': 'ElRadio',
  'Radio.Group': 'ElRadioGroup',
  'Upload': 'ElUpload',
  'Breadcrumb': 'ElBreadcrumb',
  'Breadcrumb.Item': 'ElBreadcrumbItem',
  'Pagination': 'ElPagination',
  'Steps': 'ElSteps',
  'Steps.Step': 'ElStep',
  'Alert': 'ElAlert',
  'Progress': 'ElProgress',
  'Spin': 'v-loading directive',
  'Result': 'ElResult',
  'Empty': 'ElEmpty',
  'Skeleton': 'ElSkeleton',
  'Avatar': 'ElAvatar',
  'Badge': 'ElBadge',
  'Drawer': 'ElDrawer',
  'Popover': 'ElPopover',
  'Tree': 'ElTree',
  'Transfer': 'ElTransfer',
  'Cascader': 'ElCascader',
  'Rate': 'ElRate',
  'Slider': 'ElSlider',
  'Divider': 'ElDivider',
  'Typography': 'ElText',
  'Typography.Title': 'h-element',
  'Typography.Paragraph': 'p-element',
  'Typography.Text': 'ElText',
  'Typography.Link': 'ElLink',
  'message': 'ElMessage',
  'notification': 'ElNotification',
}

/**
 * Ant Design → Element Plus API级属性映射
 * 
 * 分类说明：
 *   structural: 需要结构重组（如Table的columns→ElTableColumn子元素）
 *   props-remap: 仅属性名映射
 *   v-model: 需要将value+onChange转为v-model
 */
interface AntdPropMapping {
  reactProp: string
  vueProp: string | undefined
  transform?: 'expression' | 'boolean' | 'callback-to-event' | 'object-to-v-bind' | 'template-literal'
}

interface AntdComponentMapping {
  structural: boolean
  props: AntdPropMapping[]
  childComponents?: Record<string, string>
  defaultVueProps?: string[]
  removedProps?: string[]
}

/** Ant Design → Element Plus 完整API级属性映射表 */
const ANTD_API_PROP_MAP: Record<string, AntdComponentMapping> = {
  'Table': {
    structural: true,
    props: [
      { reactProp: 'dataSource', vueProp: ':data' },
      { reactProp: 'rowKey', vueProp: 'row-key' },
      { reactProp: 'loading', vueProp: 'v-loading' },
      { reactProp: 'bordered', vueProp: 'border', transform: 'boolean' },
      { reactProp: 'size', vueProp: 'size' },
      { reactProp: 'scroll', vueProp: undefined, transform: 'object-to-v-bind' },
      { reactProp: 'pagination', vueProp: undefined },
      { reactProp: 'onChange', vueProp: '@selection-change', transform: 'callback-to-event' },
      { reactProp: 'rowSelection', vueProp: undefined },
    ],
    removedProps: ['columns', 'dataSource', 'rowSelection'],
  },
  'Form': {
    structural: false,
    props: [
      { reactProp: 'form', vueProp: ':model' },
      { reactProp: 'layout', vueProp: 'label-position', transform: 'expression' },
      { reactProp: 'onFinish', vueProp: '@submit.prevent', transform: 'callback-to-event' },
      { reactProp: 'onFinishFailed', vueProp: undefined },
    ],
    removedProps: ['form'],
    childComponents: { 'Form.Item': 'ElFormItem' },
  },
  'Form.Item': {
    structural: false,
    props: [
      { reactProp: 'name', vueProp: 'prop' },
      { reactProp: 'label', vueProp: 'label' },
      { reactProp: 'rules', vueProp: ':rules' },
      { reactProp: 'required', vueProp: 'required', transform: 'boolean' },
    ],
    removedProps: ['name'],
  },
  'Input': {
    structural: false,
    props: [
      { reactProp: 'value', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'placeholder', vueProp: 'placeholder' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
      { reactProp: 'allowClear', vueProp: 'clearable', transform: 'boolean' },
      { reactProp: 'addonBefore', vueProp: undefined },
      { reactProp: 'addonAfter', vueProp: undefined },
      { reactProp: 'prefix', vueProp: undefined },
      { reactProp: 'suffix', vueProp: undefined },
    ],
  },
  'Input.Search': {
    structural: false,
    props: [
      { reactProp: 'onSearch', vueProp: '@search', transform: 'callback-to-event' },
    ],
  },
  'Select': {
    structural: false,
    props: [
      { reactProp: 'value', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'placeholder', vueProp: 'placeholder' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
      { reactProp: 'showSearch', vueProp: 'filterable', transform: 'boolean' },
      { reactProp: 'mode', vueProp: undefined },
      { reactProp: 'allowClear', vueProp: 'clearable', transform: 'boolean' },
      { reactProp: 'loading', vueProp: 'loading', transform: 'boolean' },
      { reactProp: 'onSearch', vueProp: '@remote-method' },
    ],
  },
  'Modal': {
    structural: false,
    props: [
      { reactProp: 'visible', vueProp: 'v-model' },
      { reactProp: 'title', vueProp: 'title' },
      { reactProp: 'okText', vueProp: 'confirm-button-text' },
      { reactProp: 'cancelText', vueProp: 'cancel-button-text' },
      { reactProp: 'onOk', vueProp: '@confirm', transform: 'callback-to-event' },
      { reactProp: 'onCancel', vueProp: '@close', transform: 'callback-to-event' },
      { reactProp: 'footer', vueProp: ':footer' },
      { reactProp: 'width', vueProp: 'width' },
      { reactProp: 'centered', vueProp: 'center', transform: 'boolean' },
      { reactProp: 'destroyOnClose', vueProp: 'destroy-on-close', transform: 'boolean' },
    ],
    removedProps: ['visible', 'okText', 'cancelText'],
  },
  'Button': {
    structural: false,
    props: [
      { reactProp: 'type', vueProp: 'type' },
      { reactProp: 'danger', vueProp: undefined, transform: 'expression' },
      { reactProp: 'loading', vueProp: 'loading', transform: 'boolean' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
      { reactProp: 'icon', vueProp: ':icon' },
      { reactProp: 'size', vueProp: 'size' },
      { reactProp: 'shape', vueProp: undefined },
      { reactProp: 'block', vueProp: undefined },
      { reactProp: 'onClick', vueProp: '@click', transform: 'callback-to-event' },
    ],
  },
  'DatePicker': {
    structural: false,
    props: [
      { reactProp: 'value', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'placeholder', vueProp: 'placeholder' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
      { reactProp: 'format', vueProp: 'format' },
      { reactProp: 'showTime', vueProp: undefined },
      { reactProp: 'picker', vueProp: 'type' },
    ],
  },
  'Switch': {
    structural: false,
    props: [
      { reactProp: 'checked', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
      { reactProp: 'loading', vueProp: 'loading', transform: 'boolean' },
    ],
  },
  'Pagination': {
    structural: false,
    props: [
      { reactProp: 'current', vueProp: 'v-model:current-page' },
      { reactProp: 'pageSize', vueProp: 'v-model:page-size' },
      { reactProp: 'total', vueProp: ':total' },
      { reactProp: 'onChange', vueProp: '@current-change', transform: 'callback-to-event' },
      { reactProp: 'showSizeChanger', vueProp: undefined },
      { reactProp: 'showTotal', vueProp: undefined },
    ],
  },
  'Tabs': {
    structural: false,
    props: [
      { reactProp: 'activeKey', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'type', vueProp: 'type' },
      { reactProp: 'tabPosition', vueProp: 'tab-position' },
    ],
  },
  'Collapse': {
    structural: false,
    props: [
      { reactProp: 'activeKey', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
    ],
  },
  'Upload': {
    structural: false,
    props: [
      { reactProp: 'beforeUpload', vueProp: ':before-upload' },
      { reactProp: 'onChange', vueProp: '@change', transform: 'callback-to-event' },
      { reactProp: 'accept', vueProp: 'accept' },
      { reactProp: 'multiple', vueProp: 'multiple', transform: 'boolean' },
    ],
  },
  'Drawer': {
    structural: false,
    props: [
      { reactProp: 'visible', vueProp: 'v-model' },
      { reactProp: 'title', vueProp: 'title' },
      { reactProp: 'placement', vueProp: 'direction' },
      { reactProp: 'onClose', vueProp: '@close', transform: 'callback-to-event' },
    ],
  },
  'Alert': {
    structural: false,
    props: [
      { reactProp: 'message', vueProp: 'title' },
      { reactProp: 'type', vueProp: 'type' },
      { reactProp: 'description', vueProp: ':description' },
      { reactProp: 'closable', vueProp: 'closable', transform: 'boolean' },
      { reactProp: 'showIcon', vueProp: 'show-icon', transform: 'boolean' },
    ],
  },
  'Progress': {
    structural: false,
    props: [
      { reactProp: 'percent', vueProp: ':percentage' },
      { reactProp: 'type', vueProp: undefined },
      { reactProp: 'status', vueProp: 'status' },
    ],
  },
  'Tag': {
    structural: false,
    props: [
      { reactProp: 'color', vueProp: 'color' },
      { reactProp: 'closable', vueProp: 'closable', transform: 'boolean' },
      { reactProp: 'onClose', vueProp: '@close', transform: 'callback-to-event' },
    ],
  },
  'Tree': {
    structural: false,
    props: [
      { reactProp: 'treeData', vueProp: ':data' },
      { reactProp: 'defaultExpandAll', vueProp: 'default-expand-all', transform: 'boolean' },
      { reactProp: 'checkable', vueProp: 'show-checkbox', transform: 'boolean' },
      { reactProp: 'onSelect', vueProp: '@node-click', transform: 'callback-to-event' },
    ],
  },
  'Card': {
    structural: false,
    props: [
      { reactProp: 'title', vueProp: undefined },
      { reactProp: 'extra', vueProp: undefined },
      { reactProp: 'bordered', vueProp: undefined },
    ],
  },
  'Dropdown': {
    structural: false,
    props: [
      { reactProp: 'overlay', vueProp: undefined },
      { reactProp: 'trigger', vueProp: 'trigger' },
    ],
  },
  'Popconfirm': {
    structural: false,
    props: [
      { reactProp: 'title', vueProp: 'title' },
      { reactProp: 'onConfirm', vueProp: '@confirm', transform: 'callback-to-event' },
      { reactProp: 'onCancel', vueProp: '@cancel', transform: 'callback-to-event' },
    ],
  },
  'Checkbox': {
    structural: false,
    props: [
      { reactProp: 'checked', vueProp: 'v-model' },
      { reactProp: 'onChange', vueProp: undefined, transform: 'callback-to-event' },
      { reactProp: 'disabled', vueProp: 'disabled', transform: 'boolean' },
    ],
  },
  'Radio': {
    structural: false,
    props: [
      { reactProp: 'checked', vueProp: 'v-model' },
      { reactProp: 'value', vueProp: ':label' },
    ],
  },
  'Menu': {
    structural: false,
    props: [
      { reactProp: 'selectedKeys', vueProp: ':default-active' },
      { reactProp: 'onClick', vueProp: '@select', transform: 'callback-to-event' },
      { reactProp: 'mode', vueProp: 'mode' },
    ],
  },
  'Popover': {
    structural: false,
    props: [
      { reactProp: 'content', vueProp: 'content' },
      { reactProp: 'title', vueProp: 'title' },
      { reactProp: 'trigger', vueProp: 'trigger' },
    ],
  },
  'Tooltip': {
    structural: false,
    props: [
      { reactProp: 'title', vueProp: 'content' },
      { reactProp: 'placement', vueProp: 'placement' },
    ],
  },
  'Avatar': {
    structural: false,
    props: [
      { reactProp: 'src', vueProp: ':src' },
      { reactProp: 'size', vueProp: 'size' },
    ],
  },
  'Divider': {
    structural: false,
    props: [
      { reactProp: 'type', vueProp: 'direction' },
      { reactProp: 'orientation', vueProp: 'content-position' },
    ],
  },
  'Result': {
    structural: false,
    props: [
      { reactProp: 'status', vueProp: undefined },
      { reactProp: 'title', vueProp: 'title' },
      { reactProp: 'subTitle', vueProp: 'sub-title' },
    ],
  },
  'Breadcrumb': {
    structural: false,
    props: [],
  },
  'Steps': {
    structural: false,
    props: [
      { reactProp: 'current', vueProp: ':active' },
      { reactProp: 'direction', vueProp: 'direction' },
    ],
  },
  'Empty': {
    structural: false,
    props: [
      { reactProp: 'description', vueProp: 'description' },
    ],
  },
  'Skeleton': {
    structural: false,
    props: [
      { reactProp: 'active', vueProp: 'animated', transform: 'boolean' },
      { reactProp: 'loading', vueProp: 'loading', transform: 'boolean' },
    ],
  },
  'Spin': {
    structural: false,
    props: [
      { reactProp: 'spinning', vueProp: 'v-loading属性' },
    ],
  },
  'Transfer': {
    structural: false,
    props: [
      { reactProp: 'dataSource', vueProp: ':data' },
      { reactProp: 'targetKeys', vueProp: 'v-model' },
      { reactProp: 'titles', vueProp: ':titles' },
    ],
  },
  'Cascader': {
    structural: false,
    props: [
      { reactProp: 'options', vueProp: ':options' },
      { reactProp: 'value', vueProp: 'v-model' },
    ],
  },
  'Slider': {
    structural: false,
    props: [
      { reactProp: 'value', vueProp: 'v-model' },
      { reactProp: 'min', vueProp: ':min' },
      { reactProp: 'max', vueProp: ':max' },
    ],
  },
}

// ============================================================================
// 文件IO工具
// ============================================================================

async function ensureDir(dirPath: string): Promise<void> {
  await fs.promises.mkdir(dirPath, { recursive: true })
}

async function readFileContent(filePath: string): Promise<string> {
  return fs.promises.readFile(filePath, 'utf-8')
}

async function writeFileSafe(filePath: string, content: string): Promise<void> {
  await ensureDir(path.dirname(filePath))
  await fs.promises.writeFile(filePath, content, 'utf-8')
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.promises.access(targetPath)
    return true
  } catch {
    return false
  }
}

// ============================================================================
// 命名与ID工具
// ============================================================================

function pascalCase(str: string): string {
  return str.replace(/[-_\s]+(.)?/g, (_: string, c: string) => (c ? c.toUpperCase() : ''))
    .replace(/^./, (s: string) => s.toUpperCase())
}

function camelCase(str: string): string {
  return str.replace(/[-_\s]+(.)?/g, (_: string, c: string) => (c ? c.toUpperCase() : ''))
}

function kebabCase(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase()
}

function extractComponentName(filePath: string): string {
  const base = path.basename(filePath, path.extname(filePath))
  return pascalCase(base)
}

function generateTraceId(): string {
  return `ksp-convert-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function formatTimestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19)
}

// ============================================================================
// AST解析：React组件结构化信息提取
// ============================================================================

/**
 * 解析React组件——提取所有结构化信息供AI理解
 * 这是AI智能体最重要的输入之一
 */
function parseReactComponent(filePath: string): ReactSemanticModel {
  if (!fs.existsSync(filePath)) {
    throw new Error(`源文件不存在: ${filePath}`)
  }

  const sourceContent = fs.readFileSync(filePath, 'utf-8')
  const componentName = extractComponentName(filePath)
  const isClassComponent = /\bclass\s+\w+\s+extends\s+(React\.)?(Pure)?Component\b/.test(sourceContent)

  let props: PropDefinition[] = []
  let state: StateDefinition[] = []
  let hooks: HookDefinition[] = []
  let eventHandlers: EventHandler[] = []
  let styles: StyleDefinition[] = []
  let imports: ImportDefinition[] = []
  let exports: ExportDefinition[] = []
  const template: TemplateNode[] = []
  let rawTemplate = ''

  if (astParserAvailable && babelParser && babelTraverse && babelTypes) {
    try {
      const ast = babelParser.parse(sourceContent, {
        sourceType: 'module',
        plugins: ['typescript', 'jsx'],
      })

      babelTraverse.default(ast, {
        // Props接口提取
        TSInterfaceDeclaration(astPath: any) {
          const name = astPath.node.id.name
          if (name === 'Props' || name === `${componentName}Props`) {
            props = extractProps(astPath.node, sourceContent)
          }
        },
        // useState提取
        VariableDeclarator(astPath: any) {
          const init = astPath.node.init
          if (init?.type === 'CallExpression' && init.callee) {
            const calleeName = init.callee.name || init.callee.property?.name
            if (calleeName === 'useState') {
              const id = astPath.node.id
              if (id.type === 'ArrayPattern' && id.elements.length >= 2) {
                const stateName = id.elements[0].name
                const setterName = id.elements[1].name
                const initialArg = init.arguments?.[0]
                let valueType = 'unknown'
                let initialValue = 'unknown'

                if (initialArg) {
                  if (initialArg.type === 'StringLiteral') { valueType = 'string'; initialValue = `'${initialArg.value}'` }
                  else if (initialArg.type === 'NumericLiteral') { valueType = 'number'; initialValue = String(initialArg.value) }
                  else if (initialArg.type === 'BooleanLiteral') { valueType = 'boolean'; initialValue = String(initialArg.value) }
                  else if (initialArg.type === 'ArrayExpression') { valueType = 'array'; initialValue = '[]' }
                  else if (initialArg.type === 'ObjectExpression') { valueType = 'object'; initialValue = '{}' }
                  else if (initialArg.type === 'NullLiteral') { valueType = 'null'; initialValue = 'null' }
                  else { initialValue = sourceContent.slice(initialArg.start!, initialArg.end!) }
                }

                if (id.elements[0].typeAnnotation) {
                  const tsa = id.elements[0].typeAnnotation.typeAnnotation
                  if (tsa.type === 'TSStringKeyword') valueType = 'string'
                  else if (tsa.type === 'TSNumberKeyword') valueType = 'number'
                  else if (tsa.type === 'TSBooleanKeyword') valueType = 'boolean'
                }

                state.push({
                  name: stateName, type: 'useState', valueType, initialValue,
                  setterName, contextName: null,
                })
              }
            }
          }
        },
        // 事件方法提取
        FunctionDeclaration(astPath: any) {
          const name = astPath.node.id?.name
          if (name && (name.startsWith('handle') || name.startsWith('on'))) {
            const params = astPath.node.params.map((p: any) => sourceContent.slice(p.start!, p.end!))
            const body = sourceContent.slice(astPath.node.body.start!, astPath.node.body.end!)
            eventHandlers.push({ name, eventType: 'custom', parameters: params, body })
          }
        },
        // 箭头函数事件方法
        VariableDeclarator(astPath: any) {
          const id = astPath.node.id
          if (id.type === 'Identifier' && (id.name.startsWith('handle') || id.name.startsWith('on'))) {
            const init = astPath.node.init
            if (init && (init.type === 'ArrowFunctionExpression' || init.type === 'FunctionExpression')) {
              const params = init.params.map((p: any) => sourceContent.slice(p.start!, p.end!))
              const body = sourceContent.slice(init.body.start!, init.body.end!)
              eventHandlers.push({ name: id.name, eventType: 'custom', parameters: params, body })
            }
          }
        },
        // 导入提取
        ImportDeclaration(astPath: any) {
          const source = astPath.node.source.value
          const specifiers = astPath.node.specifiers.map((s: any) => {
            if (s.type === 'ImportDefaultSpecifier') return s.local.name
            if (s.type === 'ImportSpecifier') return s.imported.name || s.imported.value
            if (s.type === 'ImportNamespaceSpecifier') return `* as ${s.local.name}`
            return s.local.name
          })
          imports.push({
            source,
            specifiers,
            isDefault: astPath.node.specifiers.some((s: any) => s.type === 'ImportDefaultSpecifier'),
            isTypeOnly: astPath.node.importKind === 'type',
          })
        },
        // 导出提取
        ExportDefaultDeclaration() {
          exports.push({ name: componentName, type: 'default', isTypeOnly: false })
        },
        ExportNamedDeclaration(astPath: any) {
          if (astPath.node.declaration?.id) {
            exports.push({ name: astPath.node.declaration.id.name, type: 'named', isTypeOnly: false })
          }
        },
        // return JSX提取
        ReturnStatement(astPath: any) {
          const arg = astPath.node.argument
          if (arg && (arg.type === 'JSXElement' || arg.type === 'JSXFragment')) {
            const raw = sourceContent.slice(arg.start!, arg.end!)
            if (raw.length > (rawTemplate?.length || 0)) {
              rawTemplate = raw
            }
          }
        },
      })

      // AST复杂场景正则兜底
      hooks = extractHooksRegex(sourceContent)
      styles = extractStylesRegex(sourceContent)

    } catch (e) {
      console.warn(`[ksp-atomic-converter] AST解析失败，回退正则: ${(e as Error).message}`)
      props = extractPropsRegex(sourceContent)
      state = extractStateRegex(sourceContent)
      hooks = extractHooksRegex(sourceContent)
      eventHandlers = extractEventHandlersRegex(sourceContent)
      styles = extractStylesRegex(sourceContent)
      imports = extractImportsRegex(sourceContent)
      rawTemplate = extractReturnJsxRegex(sourceContent)
    }
  } else {
    // AST不可用，全部正则兜底
    props = extractPropsRegex(sourceContent)
    state = extractStateRegex(sourceContent)
    hooks = extractHooksRegex(sourceContent)
    eventHandlers = extractEventHandlersRegex(sourceContent)
    styles = extractStylesRegex(sourceContent)
    imports = extractImportsRegex(sourceContent)
    rawTemplate = extractReturnJsxRegex(sourceContent)
  }

  return {
    componentName, filePath, props, state, hooks, eventHandlers,
    template, styles, imports, exports, isClassComponent, rawTemplate,
    rawSource: sourceContent,
  }
}

/** AST辅助：提取Props */
function extractProps(node: any, source: string): PropDefinition[] {
  const props: PropDefinition[] = []
  for (const member of node.body.body) {
    if (member.type === 'TSPropertySignature') {
      const name = member.key.name || member.key.value
      const optional = !!member.optional
      let type = 'unknown'

      if (member.typeAnnotation?.typeAnnotation) {
        const ta = member.typeAnnotation.typeAnnotation
        if (ta.type === 'TSStringKeyword') type = 'string'
        else if (ta.type === 'TSNumberKeyword') type = 'number'
        else if (ta.type === 'TSBooleanKeyword') type = 'boolean'
        else if (ta.type === 'TSArrayType') type = 'array'
        else type = source.slice(ta.start!, ta.end!)
      }

      props.push({ name, type, required: !optional, defaultValue: null, description: null })
    }
  }
  return props
}

// ============================================================================
// 正则兜底提取函数（AST不可用时使用）
// ============================================================================

function extractPropsRegex(source: string): PropDefinition[] {
  const props: PropDefinition[] = []
  const interfaceMatch = source.match(/interface\s+(\w*Props)\s*\{([^}]+)\}/s)
  if (!interfaceMatch) return props

  const body = interfaceMatch[2]
  const propRegex = /(\w+)(\?)?:\s*([^;]+)/g
  let match
  while ((match = propRegex.exec(body)) !== null) {
    props.push({
      name: match[1], type: match[3].trim(),
      required: !match[2], defaultValue: null, description: null,
    })
  }
  return props
}

function extractStateRegex(source: string): StateDefinition[] {
  const state: StateDefinition[] = []
  const useStateRegex = /const\s*\[(\w+),\s*(\w+)\]\s*=\s*useState(?:<([^>]+)>)?\s*\(([^)]*)\)/g
  let match
  while ((match = useStateRegex.exec(source)) !== null) {
    state.push({
      name: match[1], type: 'useState',
      valueType: match[3] || 'unknown', initialValue: match[4].trim(),
      setterName: match[2], contextName: null,
    })
  }
  return state
}

function extractHooksRegex(source: string): HookDefinition[] {
  const hooks: HookDefinition[] = []

  const effectRegex = /useEffect\s*\(\s*\(\)\s*=>\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}\s*,\s*\[([^\]]*)\]\s*\)/gs
  let match
  while ((match = effectRegex.exec(source)) !== null) {
    const deps = match[2].trim() ? match[2].split(',').map(d => d.trim()) : []
    hooks.push({
      type: 'useEffect', name: `useEffect_${hooks.length}`,
      dependencies: deps, body: match[1].trim(), cleanup: null, rawCode: match[0],
    })
  }

  const memoRegex = /const\s+(\w+)\s*=\s*useMemo\s*\(\s*\(\)\s*=>\s*([^,]+),\s*\[([^\]]*)\]\s*\)/g
  while ((match = memoRegex.exec(source)) !== null) {
    hooks.push({
      type: 'useMemo', name: match[1],
      dependencies: match[3].trim() ? match[3].split(',').map(d => d.trim()) : [],
      body: match[2].trim(), cleanup: null, rawCode: match[0],
    })
  }
  return hooks
}

function extractEventHandlersRegex(source: string): EventHandler[] {
  const handlers: EventHandler[] = []
  const arrowHandlerRegex = /const\s+(handle\w+|on\w+)\s*=\s*(?:\(([^)]*)\)\s*=>\s*\{?|async\s*\(([^)]*)\)\s*=>\s*\{?)/g
  let match
  while ((match = arrowHandlerRegex.exec(source)) !== null) {
    const params = (match[2] || match[3] || '').split(',').map(p => p.trim()).filter(Boolean)
    handlers.push({ name: match[1], eventType: 'custom', parameters: params, body: '' })
  }
  return handlers
}

function extractStylesRegex(source: string): StyleDefinition[] {
  const styles: StyleDefinition[] = []

  const styledRegex = /const\s+(\w+)\s*=\s*styled\.(\w+)(?:<[^>]*>)?\s*`([^`]*)`/gs
  let match
  while ((match = styledRegex.exec(source)) !== null) {
    styles.push({
      type: 'css-in-js', content: match[3],
      source: 'styled-components', module: null,
      styledComponentName: match[1], styledHtmlTag: match[2],
      hasPropsRef: /\$\{/.test(match[3]),
    })
  }

  if (/style=\{\{/.test(source)) {
    styles.push({ type: 'inline', content: 'inline-styles-detected', source: 'component', module: null })
  }

  return styles
}

function extractImportsRegex(source: string): ImportDefinition[] {
  const imports: ImportDefinition[] = []
  const importRegex = /import\s+(?:type\s+)?(?:(?:\{([^}]+)\})|(\w+))\s+from\s+['"]([^'"]+)['"]/g
  let match
  while ((match = importRegex.exec(source)) !== null) {
    const namedSpecifiers = match[1] ? match[1].split(',').map(s => s.trim().replace(/\s+as\s+\w+/, '').split(/\s+as\s+/)[0]) : []
    const defaultSpecifier = match[2] ? [match[2]] : []
    imports.push({
      source: match[3],
      specifiers: [...defaultSpecifier, ...namedSpecifiers],
      isDefault: !!match[2],
      isTypeOnly: source.slice(Math.max(0, match.index! - 20), match.index!).includes('type'),
    })
  }
  return imports
}

function extractReturnJsxRegex(source: string): string {
  const funcReturnMatch = source.match(/return\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\}/)
  if (funcReturnMatch) return funcReturnMatch[1]

  const arrowReturnMatch = source.match(/=>\s*\(\s*([\s\S]*?)\s*\)\s*;?\s*\}/)
  if (arrowReturnMatch) return arrowReturnMatch[1]

  return ''
}

// ============================================================================
// 乱码扫描（阻断级检查，必须通过）
// ============================================================================

/**
 * 扫描目标文件中的乱码
 * 检测项：U+FFFD、连续????映射、异常&#实体
 */
function scanForGarbledText(content: string): GarbledTextResult {
  const issues: GarbledTextIssue[] = []
  const lines = content.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // 检测 U+FFFD（Unicode替换字符）
    let col = line.indexOf('\uFFFD')
    if (col !== -1) {
      issues.push({
        line: i + 1, column: col + 1,
        context: line.trim().slice(0, 80),
        reason: '包含Unicode替换字符(U+FFFD)，编码损坏',
      })
    }

    // 检测连续问号（中文乱码典型特征）
    const qMatch = line.match(/\?{3,}/)
    if (qMatch && !line.includes('//') && !line.includes('/*')) {
      const context = line.trim()
      const isUrlParam = /url\s*[=:]/.test(context) || /[?&]\w+=/.test(context)
      if (!isUrlParam) {
        issues.push({
          line: i + 1, column: (qMatch.index || 0) + 1,
          context: context.slice(0, 80),
          reason: '包含连续问号(>=3个)，可能为中文乱码',
        })
      }
    }

    // 检测不完整的HTML实体
    const entityMatch = line.match(/&#\d+(?!;)/)
    if (entityMatch) {
      issues.push({
        line: i + 1, column: (entityMatch.index || 0) + 1,
        context: line.trim().slice(0, 80),
        reason: '包含不完整的HTML实体(&#数字但缺少;)',
      })
    }
  }

  return { clean: issues.length === 0, issues }
}

// ============================================================================
// Vue SFC 自校验
// ============================================================================

/**
 * Vue SFC基础自校验
 * 检查结构完整性、常见语法错误、规范合规
 */
function validateVueSfc(code: string, _filePath: string): SelfValidateResult {
  const errors: string[] = []
  const warnings: string[] = []

  // 1. SFC结构检查
  const templateMatch = code.match(/<template>([\s\S]*?)<\/template>/)
  const scriptMatch = code.match(/<script\s+setup\s+lang="ts">([\s\S]*?)<\/script>/)
  const styleMatch = code.match(/<style\s+lang="less"\s+scoped>([\s\S]*?)<\/style>/)

  if (!templateMatch) errors.push('缺少<template>块')
  if (!scriptMatch) errors.push('缺少<script setup lang="ts">块')
  if (!styleMatch) warnings.push('缺少<style lang="less" scoped>块')

  // SFC顺序检查
  if (templateMatch && scriptMatch && styleMatch) {
    const tIdx = templateMatch.index!
    const sIdx = scriptMatch.index!
    const stIdx = styleMatch.index!
    if (!(tIdx < sIdx && sIdx < stIdx)) {
      errors.push('SFC顺序错误：必须为 template → script setup → style')
    }
  }

  // 2. 模板检查
  if (templateMatch) {
    const tpl = templateMatch[1]

    // 残留React JSX表达式
    if (/\{[^{}]*(?:<[A-Za-z][\w.-]*|\/>)[^{}]*\}/.test(tpl)) {
      errors.push('模板中残留React JSX表达式（{...<Tag>...}），应转为v-if/v-for')
    }
    // 残留React事件绑定
    if (/\bon[A-Z]\w*=\{/.test(tpl)) {
      errors.push('模板中残留React事件绑定（onXxx={}），应转为@xxx=""')
    }
    // 双花括号匹配
    const openCount = (tpl.match(/\{\{/g) || []).length
    const closeCount = (tpl.match(/\}\}/g) || []).length
    if (openCount !== closeCount) {
      errors.push(`模板中{{}}不匹配: {{出现${openCount}次, }}出现${closeCount}次`)
    }
  }

  // 3. 脚本检查
  if (scriptMatch) {
    const script = scriptMatch[1]

    if (/from\s+['"]react['"]/.test(script)) {
      errors.push('脚本中残留 import React，应删除')
    }
    if (/from\s+['"]axios['"]/.test(script)) {
      errors.push('脚本中使用了 import axios，应替换为 @/utils/request')
    }
    if (/\bany\b/.test(script) && !/\/\/.*any/.test(script)) {
      warnings.push('脚本中使用了 any 类型，应替换为具体类型')
    }
    const braceMatch = checkBraceBalance(script)
    if (braceMatch) {
      errors.push(`脚本括号不匹配: ${braceMatch}`)
    }
  }

  // 4. 样式检查：CSS-in-JS属性残留（最常见bug）
  if (styleMatch) {
    const style = styleMatch[1]
    const jsPropPatterns = [
      /borderColor:/, /borderWidth:/, /backgroundColor:/, /fontSize:/,
      /fontWeight:/, /textAlign:/, /marginTop:/, /marginBottom:/,
      /marginLeft:/, /marginRight:/, /paddingTop:/, /paddingBottom:/,
      /paddingLeft:/, /paddingRight:/, /borderRadius:/, /boxShadow:/,
      /zIndex:/, /lineHeight:/, /maxWidth:/, /minWidth:/,
    ]
    for (const pattern of jsPropPatterns) {
      if (pattern.test(style)) {
        const matched = style.match(pattern)![0]
        const kebabProp = matched.replace(/([A-Z])/g, '-$1').toLowerCase()
        errors.push(`样式中CSS属性名使用了camelCase: "${matched.trim()}" → 应为 "${kebabProp}"`)
        break
      }
    }
  }

  // 5. 编码规范检查
  if (scriptMatch) {
    const script = scriptMatch[1]
    const doubleQuoteStrings = script.match(/"[^"]*"/g)
    if (doubleQuoteStrings && doubleQuoteStrings.length > 3) {
      warnings.push('脚本中使用了较多双引号，编码规范要求单引号')
    }
    const semiCount = (script.match(/;/g) || []).length
    const lineCount = script.split('\n').length
    if (semiCount > lineCount * 0.5) {
      warnings.push('脚本中使用了较多分号，编码规范要求不使用分号')
    }
  }

  return { passed: errors.length === 0, errors, warnings }
}

function checkBraceBalance(code: string): string | null {
  const stack: { char: string; line: number }[] = []
  for (let i = 0; i < code.length; i++) {
    const lineNum = code.slice(0, i).split('\n').length
    if (code[i] === '{' || code[i] === '(' || code[i] === '[') {
      stack.push({ char: code[i], line: lineNum })
    } else if (code[i] === '}' || code[i] === ')' || code[i] === ']') {
      const expected = code[i] === '}' ? '{' : code[i] === ')' ? '(' : '['
      if (stack.length === 0 || stack[stack.length - 1].char !== expected) {
        return `第${lineNum}行: 不匹配的 '${code[i]}'`
      }
      stack.pop()
    }
  }
  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1]
    return `未闭合的 '${unclosed.char}' (第${unclosed.line}行)`
  }
  return null
}

// ============================================================================
// 分批计划管理
// ============================================================================

/**
 * 从 migrate-task.md 生成分批转换计划
 */
async function generateBatchPlan(migrateTaskPath: string, projContextPath: string): Promise<BatchPlan> {
  const content = await readFileContent(migrateTaskPath)

  const tasks: {
    id: string; type: string; sourceFile: string; targetFile: string;
    dependencies: string[]; priority: string; name: string;
  }[] = []

  const taskRegex = /(?:##|###)\s+(T\d+)\s*(?:\[(\w+)\])?\s*(.+?)(?=\n(?:##|###)\s+T\d+|\n*$)/gs
  let match
  while ((match = taskRegex.exec(content)) !== null) {
    const id = match[1]
    const type = match[2] || 'component'
    const body = match[3]

    const sourceMatch = body.match(/sourceFile:\s*(.+)/)
    const targetMatch = body.match(/targetFile:\s*(.+)/)
    const depsMatch = body.match(/dependencies:\s*(.+)/)
    const priorityMatch = body.match(/priority:\s*(.+)/)

    if (sourceMatch && targetMatch) {
      tasks.push({
        id, type,
        name: body.split('\n')[0].trim().replace(/^[#*\-\s]+/, ''),
        sourceFile: sourceMatch[1].trim(),
        targetFile: targetMatch[1].trim(),
        dependencies: depsMatch ? depsMatch[1].split(',').map(d => d.trim()).filter(Boolean) : [],
        priority: priorityMatch ? priorityMatch[1].trim() : 'medium',
      })
    }
  }

  if (tasks.length === 0) {
    tasks.push({
      id: 'T001', type: 'page', name: 'All Pages',
      sourceFile: 'src/pages/*.tsx', targetFile: 'src/views/*.vue',
      dependencies: [], priority: 'high',
    })
  }

  // 按tier分组
  const batches: BatchDefinition[] = []
  let batchNum = 1

  // P2-layout
  const layoutTasks = tasks.filter(t => t.type === 'layout' || t.sourceFile.includes('layout'))
  if (layoutTasks.length > 0) {
    batches.push({
      batchId: `batch-${String(batchNum).padStart(2, '0')}-layout`,
      tier: 'P2-layout', name: '布局壳',
      taskIds: layoutTasks.map(t => t.id), taskCount: layoutTasks.length,
      dependsOnBatches: [],
      sources: layoutTasks.map(t => t.sourceFile),
      targets: layoutTasks.map(t => t.targetFile),
    })
    batchNum++
  }

  // P0: 公共组件（batchWeight 预算 ≤5/批，v1.1 动态装箱）
  const reactRoot = resolveReactSourceRoot(content, projContextPath)
  const commonComponents = tasks.filter(t => t.type === 'component' && !t.sourceFile.includes('/ui/'))
  const p0Packed = packP0TasksIntoBatches(commonComponents, reactRoot, batchNum)
  batches.push(...p0Packed.batches)
  batchNum = p0Packed.nextBatchNum

  // P1: 页面（1页+其子组件/批）
  const pageTasks = tasks.filter(t => t.type === 'page')
  for (const page of pageTasks) {
    const childTasks = tasks.filter(t =>
      t.type === 'component' && t.dependencies.includes(page.id)
    )
    batches.push({
      batchId: `batch-${String(batchNum).padStart(2, '0')}-page-${page.name.replace(/\s+/g, '-')}`,
      tier: 'P1', name: page.name,
      taskIds: [page.id, ...childTasks.map(t => t.id)],
      taskCount: 1 + childTasks.length,
      dependsOnBatches: [],
      sources: [page.sourceFile, ...childTasks.map(t => t.sourceFile)],
      targets: [page.targetFile, ...childTasks.map(t => t.targetFile)],
    })
    batchNum++
  }

  // P2-tail: 路由/API/Store/样式
  const tailTasks = tasks.filter(t => ['route', 'api', 'store', 'style'].includes(t.type))
  if (tailTasks.length > 0) {
    batches.push({
      batchId: `batch-${String(batchNum).padStart(2, '0')}-tail`,
      tier: 'P2-tail', name: '路由/API/Store/样式',
      taskIds: tailTasks.map(t => t.id), taskCount: tailTasks.length,
      dependsOnBatches: [],
      sources: tailTasks.map(t => t.sourceFile),
      targets: tailTasks.map(t => t.targetFile),
    })
  }

  // 写入计划文件
  const planContent = generatePlanMarkdown(batches, tasks)
  await writeFileSafe(path.join(projContextPath, 'CONVERT_BATCH_PLAN.md'), planContent)

  // 初始化进度文件
  const progressContent = generateProgressMarkdown(batches)
  await writeFileSafe(path.join(projContextPath, 'CONVERT_BATCH_PROGRESS.md'), progressContent)

  return {
    project: path.basename(path.dirname(projContextPath)),
    sourcePath: '', targetPath: path.dirname(projContextPath),
    generatedAt: formatTimestamp(),
    totalBatches: batches.length, totalTasks: tasks.length, batches,
  }
}

function generatePlanMarkdown(batches: BatchDefinition[], tasks: any[]): string {
  const lines = [
    '# Convert Batch Plan', '',
    `- generatedAt: ${formatTimestamp()}`,
    `- totalBatches: ${batches.length}`, `- totalTasks: ${tasks.length}`,
    `- planStatus: draft`, '',
    '## 批次总览', '',
    '| batchId | tier | 名称 | taskCount | batchWeight | p0Profile | status |',
    '|---------|------|------|-----------|-------------|-----------|--------|',
  ]
  for (const batch of batches) {
    const bw = batch.batchWeight ?? '—'
    const prof = batch.p0Profile ?? '—'
    lines.push(`| ${batch.batchId} | ${batch.tier} | ${batch.name} | ${batch.taskCount} | ${bw} | ${prof} | pending |`)
  }
  lines.push('', '## 规则摘要', '')
  lines.push('- P0：batchWeight 总和 ≤5/批（轻量最多约 5 个；重量单独成批）')
  lines.push('- P1：1 page + 该页子组件/批')
  lines.push('- P2-layout（foundation）：Layout 批末须 **RNR stub 注册**（菜单引用的每个 route name → router + `views/_stub`）；见 `runnable_navigation_triangle.md`')
  lines.push('- P2-tail：路由 guards/hooks/API/store；**不负责** 首次注册 layout 菜单 name')
  lines.push('', '## 批次明细', '')
  for (const batch of batches) {
    lines.push(`### ${batch.batchId}（${batch.tier} · ${batch.name}）`, '')
    lines.push(`- **taskIds**: ${batch.taskIds.join(', ')}`)
    if (batch.batchWeight != null) lines.push(`- **batchWeight**: ${batch.batchWeight}（预算≤${P0_BATCH_BUDGET}）`)
    if (batch.p0Profile) lines.push(`- **p0Profile**: ${batch.p0Profile}`)
    if (batch.taskWeightDetails?.length) {
      lines.push('- **taskWeights**:')
      for (const d of batch.taskWeightDetails) {
        lines.push(`  - ${d.taskId}: weight=${d.weight} ${d.profile} (${d.reason})`)
      }
    }
    lines.push(`- **sources**: ${batch.sources.join(', ')}`)
    lines.push(`- **targets**: ${batch.targets.join(', ')}`, '')
  }
  lines.push('', '## 执行顺序（固定）', '')
  lines.push(batches.map((b, i) => `${i + 1}. ${b.batchId}`).join(' → '), '')
  return lines.join('\n')
}

function generateProgressMarkdown(batches: BatchDefinition[]): string {
  const lines = [
    '# Convert Batch Progress', '',
    '- planRef: CONVERT_BATCH_PLAN.md',
    `- currentBatchId: ${batches[0]?.batchId || 'none'}`,
    '- phase3Status: planning', '',
    '## 批次状态', '',
    '| batchId | status | startedAt | finishedAt | userConfirmedAt | garbledScan |',
    '|---------|--------|-----------|------------|-----------------|-------------|',
  ]
  for (const batch of batches) {
    lines.push(`| ${batch.batchId} | pending | | | | |`)
  }
  lines.push('', '## 当前批任务明细', '')
  lines.push('| taskId | source | target | convertStatus | garbledPassed | errors |')
  lines.push('|--------|--------|--------|---------------|---------------|--------|')
  return lines.join('\n')
}

/**
 * 更新分批进度
 */
async function updateBatchProgress(
  projContextPath: string, batchId: string, taskResults: TaskResult[]
): Promise<void> {
  const progressPath = path.join(projContextPath, 'CONVERT_BATCH_PROGRESS.md')
  if (!await pathExists(progressPath)) {
    console.warn(`[ksp-atomic-converter] 进度文件不存在: ${progressPath}`)
    return
  }

  let content = await readFileContent(progressPath)
  const allPassed = taskResults.every(r => r.status === 'passed')
  const status = allPassed ? 'passed' : 'failed'
  const garbledAllPassed = taskResults.every(r => r.garbledScanPassed)
  const now = formatTimestamp()

  content = content.replace(
    new RegExp(`\\| ${batchId} \\| pending \\| \\| \\| \\| ([^\\|]*) \\|`),
    `| ${batchId} | ${status} | ${now} | ${now} | | ${garbledAllPassed ? '✅' : '❌'} |`
  )

  const nextBatchMatch = content.match(/\| (batch-\d+[^|]*) \| pending \|/)
  if (nextBatchMatch) {
    content = content.replace(/currentBatchId: .+/, `currentBatchId: ${nextBatchMatch[1].trim()}`)
  } else {
    content = content.replace(/phase3Status: .+/, 'phase3Status: closed')
  }

  await writeFileSafe(progressPath, content)
}

// ============================================================================
// 代码格式化（简化版，基于编码规范）
// ============================================================================

/**
 * 基础KSP代码格式化
 * 完整格式化使用 ksp-utils 的 Formatter.formatWithKspSpec()
 */
function formatWithKspSpec(code: string): string {
  let result = code
  result = result.replace(/\r\n/g, '\n')
  result = result.replace(/ +\n/g, '\n')
  result = result.replace(/\n{3,}/g, '\n\n')
  result = result.replace(/\t/g, '  ')
  return result.trim() + '\n'
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 类型
  type ReactSemanticModel,
  type PropDefinition,
  type StateDefinition,
  type HookDefinition,
  type EventHandler,
  type TemplateNode,
  type StyleDefinition,
  type ImportDefinition,
  type ExportDefinition,
  type SelfValidateResult,
  type GarbledTextResult,
  type GarbledTextIssue,
  type BatchPlan,
  type BatchDefinition,
  type TaskResult,
  // 核心API
  parseReactComponent,
  scanForGarbledText,
  validateVueSfc,
  formatWithKspSpec,
  readFileContent,
  writeFileSafe,
  pathExists,
  generateBatchPlan,
  updateBatchProgress,
  generateTraceId,
  formatTimestamp,
  // 命名工具
  pascalCase,
  camelCase,
  kebabCase,
  extractComponentName,
  // 常量映射表
  KSP_PRETTIER_CONFIG,
  KSP_IMPORT_ORDER,
  KSP_BANNED_API_MAP,
  REACT_VUE_EVENT_MAP,
  REACT_HOOK_VUE_MAP,
  REACT_ROUTER_VUE_MAP,
  ANT_DESIGN_ELEMENT_MAP,
  ANTD_API_PROP_MAP,
}
