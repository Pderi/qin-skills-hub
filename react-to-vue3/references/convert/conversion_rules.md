# Atomic Converter - 转换规则规格说明

> 版本: 2.0.0 | 依赖: ksp-spec, ksp-utils, ksp-verifier | 分类: Conversion

本文档提供 `ksp-atomic-converter` 转换引擎的详细规则说明，包含每项语法映射的精确规则、边界条件处理、复杂场景转换策略、Props/Emits类型生成规则。

**v2.0 企业级新增**：
- Redux → Pinia Store 自动检测与转换
- React Router → Vue Router 自动映射
- Ant Design → Element Plus 组件自动替换
- v-model 自动检测（value+onChange → v-model）
- useReducer/useContext 自动转换
- 增量转换（按文件修改时间跳过）
- AST解析缓存（LRU+TTL）
- 转换差异报告（新增/移除/变更统计）
- 自定义规则支持（ksp.config.json）

---

## 1. Props 转换规则

### 1.1 TypeScript Interface Props → defineProps

**React 模式**：
```typescript
interface UserCardProps {
  name: string
  age?: number
  isActive: boolean
  onToggle: (id: string) => void
}

function UserCard({ name, age, isActive, onToggle }: UserCardProps) {
  // ...
}
```

**Vue3 目标输出**：
```typescript
interface UserCardProps {
  name: string
  age?: number
  isActive: boolean
  onToggle: (id: string) => void
}

const props = defineProps<UserCardProps>()
```

### 1.2 默认值处理

**React 模式（解构默认值）**：
```typescript
function UserCard({ name, age = 18, isActive = true }: UserCardProps) {
```

**Vue3 目标输出**：
```typescript
interface UserCardProps {
  name: string
  age?: number
  isActive?: boolean
}

const props = withDefaults(defineProps<UserCardProps>(), {
  age: 18,
  isActive: true,
})
```

### 1.3 回调Props → defineEmits

**规则**：以 `on` 开头的Props回调函数自动转换为 `defineEmits`。

**React 模式**：
```typescript
interface Props {
  onToggle: (id: string) => void
  onChange: (value: string) => void
  onRemove: () => void
}
```

**Vue3 目标输出**：
```typescript
interface UserCardEmits {
  (e: 'toggle', id: string): void
  (e: 'change', value: string): void
  (e: 'remove'): void
}

const emit = defineEmits<UserCardEmits>()
```

**回调命名转换**：
- `onToggle` → emit `toggle`
- `onChange` → emit `change`
- `onItemClick` → emit `item-click`（规范 emit使用kebab-case）

---

## 2. State 转换规则

### 2.1 useState → ref

**简单值类型**：
```typescript
// React
const [count, setCount] = useState<number>(0)
const [name, setName] = useState<string>('')
const [isLoading, setIsLoading] = useState(false)

// Vue3 目标
const count = ref<number>(0)
const name = ref<string>('')
const is isLoading = ref(false)
```

**对象/数组类型**：
```typescript
// React
const [user, setUser] = useState<User>({ name: '', age: 0 })
const [items, setItems] = useState<Item[]>([])

// Vue3 目标 - 使用reactive
const user = reactive<User>({ name: '', age: 0 })
const items = ref<Item[]>([])
```

**判断规则**：
| 条件 | 使用 | 说明 |
|------|------|------|
| 值类型（string/number/boolean） | `ref` | 简单响应式 |
| 对象类型且无整体替换 | `reactive` | 对象响应式 |
| 数组类型 | `ref` | 数组需要整体替换 |
| 有整体替换（setXxx(newValue)） | `ref` | 需要整体替换能力 |

### 2.2 useState Setter调用转换

**直接赋值**：
```typescript
// React
setCount(prev => prev + 1)
setCount(0)
setName('test')

// Vue3 目标
count.value++
count.value = 0
name.value = 'test'
```

**对象更新**：
```typescript
// React
setUser(prev => ({ ...prev, name: 'new' }))
setUser({ name: 'new', age: 18 })

// Vue3 目标（reactive）
user.name = 'new'
Object.assign(user, { name: 'new', age: 18 })

// Vue3 目标（ref）
user.value = { ...user.value, name: 'new' }
user.value = { name: 'new', age: 18 }
```

### 2.3 useReducer → composable

```typescript
// React
const [state, dispatch] = useReducer(reducer, initialState)

// Vue3 目标 - 转为composable函数
// 方案1：简单场景用reactive + methods
const state = reactive({ ...initialState })
const increment = () => { state.count++ }
const reset = () => { Object.assign(state, { ...initialState }) }

// 方案2：复杂场景保持reducer模式
const state = ref(initialState)
const dispatch = (action: Action) => {
  state.value = reducer(state.value, action)
}
```

---

## 3. Hooks 转换规则

### 3.1 useEffect → watch / 生命周期

**判定规则**：

| useEffect模式 | Vue3等价物 | 说明 |
|--------------|-----------|------|
| `useEffect(() => {}, [])` | `onMounted(() => {})` | 空依赖 = 挂载时执行 |
| `useEffect(() => { return cleanup }, [])` | `onMounted(() => {})` + `onUnmounted(cleanup)` | 挂载+卸载清理 |
| `useEffect(() => {}, [dep])` | `watch(() => dep, () => {}, { immediate: false })` | 依赖变化时执行 |
| `useEffect(() => {}, [dep1, dep2])` | `watch([() => dep1, () => dep2], () => {})` | 多依赖 |
| `useEffect(() => {}, undefined)` | `watchEffect(() => {})` | 无依赖=自动追踪 |
| `useLayoutEffect(fn, deps)` | 同useEffect但使用 `flush: 'sync'` | 同步更新 |

**详细示例**：

```typescript
// React - 挂载时获取数据
useEffect(() => {
  fetchData()
}, [])

// Vue3 目标
onMounted(() => {
  fetchData()
})
```

```typescript
// React - 监听变化
useEffect(() => {
  document.title = `Count: ${count}`
}, [count])

// Vue3 目标
watch(() => count.value, (newVal) => {
  document.title = `Count: ${newVal}`
})
```

```typescript
// React - 带清理函数
useEffect(() => {
  const subscription = subscribe()
  return () => {
    subscription.unsubscribe()
  }
}, [])

// Vue3 目标
onMounted(() => {
  const subscription = subscribe()
  onUnmounted(() => {
    subscription.unsubscribe()
  })
})
```

### 3.2 useMemo → computed

```typescript
// React
const filteredList = useMemo(() => 
  items.filter(item => item.active), [items])

const fullName = useMemo(() => 
  `${firstName} ${lastName}`, [firstName, lastName])

// Vue3 目标
const filteredList = computed(() => 
  items.value.filter(item => item.active))

const fullName = computed(() => 
  `${firstName.value} ${lastName.value}`)
```

### 3.3 useCallback → 直接函数

```typescript
// React
const handleClick = useCallback((id: string) => {
  selectItem(id)
}, [selectItem])

// Vue3 目标 - Vue3响应式系统自动追踪依赖，无需手动缓存
const handleClick = (id: string) => {
  selectItem(id)
}
```

### 3.4 useRef → ref / template ref

```typescript
// React - 可变引用
const inputRef = useRef<HTMLInputElement>(null)
const timerRef = useRef<number>()

// Vue3 目标 - DOM引用
const inputRef = ref<HTMLInputElement>()  // template中 ref="inputRef"

// Vue3 目标 - 可变值引用
const timerRef = ref<number>()
```

### 3.5 useContext → inject / Pinia

```typescript
// React - 简单Context
const theme = useContext(ThemeContext)

// Vue3 目标 - inject
const theme = inject<ThemeType>('themeKey')

// React - 复杂Context（含state/dispatch）
const { state, dispatch } = useContext(AppContext)

// Vue3 目标 - Pinia Store
const appStore = useAppStore()
// state → appStore.xxx
// dispatch → appStore.xxxAction()
```

### 3.6 自定义Hook → Composable

```typescript
// React
function useUserList() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  
  useEffect(() => {
    setLoading(true)
    fetchUsers().then(data => {
      setUsers(data)
      setLoading(false)
    })
  }, [])
  
  return { users, loading }
}

// Vue3 目标 - composable
function useUserList() {
  const users = ref<User[]>([])
  const is Loading = ref(false)
  
  onMounted(() => {
    is Loading.value = true
    fetchUsers().then(data => {
      users.value = data
      is Loading.value = false
    })
  })
  
  return { users, is Loading }
}
```

---

## 4. 模板转换规则

### 4.1 条件渲染

```tsx
// React - &&
{isLoading && <Spinner />}
{items.length > 0 && <List items={items} />}

// Vue3 目标
<Spinner v-if="is isLoading" />
<List v-if="items.length > 0" :items="items" />
```

```tsx
// React - 三元
{isSuccess ? <SuccessPage /> : <ErrorPage />}

// Vue3 目标
<SuccessPage v-if="isSuccess" />
<ErrorPage v-else />
```

```tsx
// React - 多条件
{status === 'loading' && <Spinner />}
{status === 'success' && <SuccessContent />}
{status === 'error' && <ErrorMessage />}

// Vue3 目标
<Spinner v-if="status === 'loading'" />
<SuccessContent v-else-if="status === 'success'" />
<ErrorMessage v-else />
```

### 4.2 列表渲染

```tsx
// React
{items.map(item => (
  <ItemCard key={item.id} name={item.name} price={item.price} />
))}

// Vue3 目标
<ItemCard 
  v-for="item in items" 
  :key="item.id" 
  :name="item.name" 
  :price="item.price" 
/>
```

```tsx
// React - 带索引
{items.map((item, index) => (
  <div key={item.id}>{index}: {item.name}</div>
))}

// Vue3 目标
<div v-for="(item, index) in items" :key="item.id">
  {{ index }}: {{ item.name }}
</div>
```

### 4.3 事件绑定

```tsx
// React
<button onClick={handleClick}>Click</button>
<input onChange={handleChange} />
<form onSubmit={handleSubmit}>
<input onFocus={handleFocus} onBlur={handleBlur} />

// Vue3 目标
<button @click="handleClick">Click</button>
<input @change="handleChange" />
<form @submit.prevent="handleSubmit">
<input @focus="handleFocus" @blur="handleBlur" />
```

**事件修饰符映射**：

| React模式 | Vue3 目标 | 说明 |
|----------|---------|------|
| `e.preventDefault()` in handler | `@submit.prevent` | 阻止默认 |
| `e.stopPropagation()` in handler | `@click.stop` | 阻止冒泡 |
| `onClickCapture` | `@click.capture` | 捕获阶段 |
| `onKeyDown` + key check | `@keydown.enter` | 按键修饰符 |
| Only trigger once | `@click.once` | 一次性 |

### 4.4 表单双向绑定

```tsx
// React
<input value={name} onChange={e => setName(e.target.value)} />

// Vue3 目标
<input v-model="name" />
```

```tsx
// React - 自定义表单组件
<CustomInput value={val} onChange={setVal} />

// Vue3 目标
<CustomInput v-model="val" />
```

### 4.5 className → class

```tsx
// React - 静态类名
<div className="container">...</div>

// Vue3 目标
<div class="container">...</div>
```

```tsx
// React - 动态类名
<div className={`box ${isActive ? 'active' : ''}`}>

// Vue3 目标
<div :class="['box', { active: isActive }]">
```

```tsx
// React - CSS Modules
<div className={styles.container}>
<span className={styles.highlight}>

// Vue3 目标（转为scoped Less）
<div class="container">
<span class="highlight">
```

### 4.6 style绑定

```tsx
// React
<div style={{ color: 'red', fontSize: '16px' }}>

// Vue3 目标 - 驼峰属性名转为kebab-case
<div :style="{ color: 'red', fontSize: '16px' }">
```

---

## 5. 组件导入与注册

### 5.1 导入顺序（编码规范）

```typescript
// 1. Vue核心
import { ref, reactive, computed, watch, onMounted } from 'vue'
// 2. Vue Router
import { useRouter, useRoute } from 'vue-router'
// 3. Pinia
import { useXxxStore } from '@/store/modules/xxx'
// 4. 第三方库
import { ElMessage } from 'element-plus'
// 5. 全局组件（ElementPlus）- 无需导入
// 6. @/ 别名路径
import XxxComponent from '@/components/XxxComponent.vue'
// 7. 相对路径
import ChildComponent from './ChildComponent.vue'
// 8. 类型导入
import type { UserInfo } from '@/api/user'
```

### 5.2 组件文件路径转换

```typescript
// React
import Header from './Header'
import UserList from '../components/UserList'
import { Button } from 'antd'

// Vue3 目标
import Header from './Header.vue'                    // 添加.vue后缀
import UserList from '@/components/UserList.vue'     // 相对→@/别名
// ElementPlus组件无需导入，全局注册
```

---

## 6. 样式转换规则

### 6.1 CSS-in-JS → scoped Less

```typescript
// React - styled-components
const Container = styled.div`
  display: flex;
  padding: 16px;
`

const Title = styled.h1`
  font-size: 24px;
  color: #333;
`

// Vue3 目标 - scoped Less
<template>
  <div class="container">
    <h1 class="title">...</h1>
  </div>
</template>

<style lang="less" scoped>
.container {
  display: flex;
  padding: 16px;
}

.title {
  font-size: 24px;
  color: #333;
}
</style>
```

### 6.2 Inline Style → :style / scoped Less

```tsx
// React - 简单内联样式
<div style={{ marginTop: '10px' }}>

// Vue3 目标 - 移到scoped Less中
<div class="wrapper">
// .wrapper { margin-top: 10px; }
```

```tsx
// React - 动态内联样式（保留:style）
<div style={{ width: `${progress}%` }}>

// Vue3 目标
<div :style="{ width: `${progress}%` }">
```

### 6.3 CSS Modules → scoped Less

```tsx
// React
import styles from './UserCard.module.css'
<div className={styles.card}>
<span className={styles.title}>

// Vue3 目标
<div class="user-card">
<span class="user-card-title">
// 类名转kebab-case，写入<style lang="less" scoped>
```

---

## 7. 复杂场景转换策略

### 7.1 高阶组件（HOC）

```typescript
// React - withAuth HOC
export default withAuth(Dashboard)

// Vue3 目标 - 改为路由守卫或composable
// 方案1：路由守卫（推荐）
// 在router/hooks.ts中处理
// 方案2：composable
const { isAuthenticated, checkAuth } = useAuth()
onMounted(() => { checkAuth() })
```

### 7.2 Render Props

```typescript
// React
<DataProvider render={data => <Display data={data} />} />

// Vue3 目标 - 改为slot
<DataProvider>
  <template #default="data">
    <Display :data="data" />
  </template>
</DataProvider>
```

### 7.3 forwardRef

```typescript
// React
const Input = forwardRef<HTMLInputElement, InputProps>((props, ref) => {
  return <input ref={ref} {...props} />
})

// Vue3 目标
// template中直接使用ref
<input ref="inputRef" v-bind="props" />
// script中
const inputRef = ref<HTMLInputElement>()
defineExpose({ inputRef })
```

### 7.4 复杂条件渲染

```tsx
// React - 嵌套条件
{isLoaded && (
  <div>
    {items.length > 0 ? (
      <ul>{items.map(item => <li key={item.id}>{item.name}</li>)}</ul>
    ) : (
      <EmptyState />
    )}
  </div>
)}

// Vue3 目标
<div v-if="isLoaded">
  <ul v-if="items.length > 0">
    <li v-for="item in items" :key="item.id">{{ item.name }}</li>
  </ul>
  <EmptyState v-else />
</div>
```

### 7.5 类组件

```typescript
// React - Class Component
class UserForm extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { name: '', age: 0 }
  }

  componentDidMount() {
    this.fetchData()
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.id !== this.props.id) {
      this.fetchData()
    }
  }

  componentWillUnmount() {
    this.cleanup()
  }

  handleSubmit = () => {
    // ...
  }

  render() {
    const { name, age } = this.state
    return (
      <form onSubmit={this.handleSubmit}>
        <input value={name} onChange={e => this.setState({ name: e.target.value })} />
      </form>
    )
  }
}

// Vue3 目标 - 转为Composition API
const props = defineProps<UserFormProps>()

const name = ref('')
const age = ref(0)

onMounted(() => {
  fetchData()
})

watch(() => props.id, (newId, oldId) => {
  if (newId !== oldId) {
    fetchData()
  }
})

onUnmounted(() => {
  cleanup()
})

const handleSubmit = () => {
  // ...
}
```

---

## 8. 禁止API替换规则

| 禁止项 | 替换为 | 规则来源 |
|--------|--------|---------|
| `import axios from 'axios'` | `import request from '@/utils/request'` | ksp-spec api |
| `window.alert()` | `ElMessage.warning()` | ksp-spec api |
| `window.confirm()` | `ElMessageBox.confirm()` | ksp-spec api |
| `createRouter()` | 路由表 `export default {}` | ksp-spec route |
| `any` 类型 | 明确类型定义 | ksp-spec codeStyle |
| `import React` | 无需导入 | Vue3无需 |

---

## 9. SFC输出格式模板

```vue
<template>
  <!-- 模板内容 -->
</template>

<script setup lang="ts">
// 导入
import { ref, reactive, computed, watch, onMounted } from 'vue'

// 类型定义
interface XxxProps {
  // ...
}

interface XxxEmits {
  // ...
}

// Props & Emits
const props = defineProps<XxxProps>()
const emit = defineEmits<XxxEmits>()

// 响应式状态
const state = ref<Type>(initialValue)

// 计算属性
const computedValue = computed(() => /* ... */)

// 侦听器
watch(() => source, (newVal) => { /* ... */ })

// 生命周期
onMounted(() => { /* ... */ })

// 方法
const handleClick = () => { /* ... */ }
</script>

<style lang="less" scoped>
.component-name {
  /* 样式 */
}
</style>
```

---

## 10. v2.2 无占位降级规则（强制）

1. 禁止在模板中输出 `<!-- TODO: 转换模板内容 -->` 作为默认结果。  
2. React 存在 `return JSX` 时，必须优先执行 JSX 原文转换，再退回语义节点生成。  
3. 若 JSX 原文转换命中率不足，必须记录缺口到 `proj-context/CONVERSION_GAP_REPORT.md`，不得静默降级。  
4. 样式空结果允许输出最小合法块，但禁止使用“占位注释”冒充转换完成。  

---

## 11. v2.2 保真验收清单（组件级）

- **结构保真**：`map`→`v-for`、`&&/?:`→`v-if/v-else`、`className`→`class/:class`  
- **样式保真**：`style={{}}`→`:style`，颜色/间距/尺寸 token 在目标代码中可追踪  
- **交互保真**：`onXxx`→`@xxx`，`submit` 默认添加 `.prevent` 语义  
- **结果可审计**：输出 `fidelity.structure/style/interaction/overall` 四项分值  
- **问题可迭代**：输出 conversion gap 条目（按组件记录）供后续 AI 收敛  
