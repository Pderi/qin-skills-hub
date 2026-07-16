import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  create__Module__Item,
  delete__Module__Item,
  export__Module__Excel,
  get__Module__List,
  update__Module__Item,
} from '../api/modules/__module__'
import type { __entity__, __Module__CreatePayload, __Module__ListParams, __Module__UpdatePayload } from '../types/__module__'

type RequestLikeError = {
  status?: number
  message?: string
  response?: {
    status?: number
    data?: {
      message?: string
      msg?: string
    }
  }
}

export const use__Module__Store = defineStore('__module__', () => {
  const loading = ref(false)
  const loadError = ref(false)
  const errorText = ref('')
  const list = ref<__entity__[]>([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(10)
  const query = ref({ keyword: '', status: '' as '' | 'enabled' | 'disabled' })
  const toastText = ref('')

  const showCreateModal = ref(false)
  const showEditModal = ref(false)
  const showDetailModal = ref(false)
  const activeItem = ref<__entity__ | null>(null)

  const params = computed<__Module__ListParams>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    keyword: query.value.keyword,
    status: query.value.status,
  }))

  const showToast = (text: string, duration = 1800) => {
    toastText.value = text
    setTimeout(() => {
      if (toastText.value === text) toastText.value = ''
    }, duration)
  }

  const resolveErrorToast = (err: unknown, actionLabel: string) => {
    const e = err as RequestLikeError
    const status = e?.response?.status ?? e?.status
    const backendMsg = e?.response?.data?.message || e?.response?.data?.msg || e?.message

    if (status === 401) return '登录失效｜请重新登录后重试'
    if (status === 403) return '无权限操作｜请联系管理员开通权限'
    if (status && status >= 500) return `${actionLabel}失败｜服务异常，请稍后重试`
    return `${actionLabel}失败｜${backendMsg || '请稍后重试'}`
  }

  const loadList = async () => {
    loading.value = true
    loadError.value = false
    errorText.value = ''
    try {
      const res = await get__Module__List(params.value)
      list.value = res.list
      total.value = res.total
    } catch (err) {
      loadError.value = true
      errorText.value = resolveErrorToast(err, '加载')
      showToast(errorText.value)
    } finally {
      loading.value = false
    }
  }

  const resetQuery = async () => {
    query.value = { keyword: '', status: '' }
    page.value = 1
    await loadList()
  }

  const submitCreate = async (payload: __Module__CreatePayload) => {
    try {
      await create__Module__Item(payload)
      showCreateModal.value = false
      showToast('创建成功｜记录已新增')
      await loadList()
    } catch (err) {
      showToast(resolveErrorToast(err, '创建'))
    }
  }

  const submitEdit = async (payload: __Module__UpdatePayload) => {
    try {
      const updated = await update__Module__Item(payload)
      if (!updated) {
        showToast('保存失败｜未找到记录')
        return
      }
      showEditModal.value = false
      showToast('保存成功｜记录已更新')
      await loadList()
    } catch (err) {
      showToast(resolveErrorToast(err, '保存'))
    }
  }

  const openDetail = (item: __entity__) => {
    activeItem.value = item
    showDetailModal.value = true
  }

  const closeModals = () => {
    showCreateModal.value = false
    showEditModal.value = false
    showDetailModal.value = false
  }

  const removeById = async (__pk__: string) => {
    try {
      const ok = await delete__Module__Item(__pk__)
      showToast(ok ? '删除成功｜记录已移除' : '删除失败｜未找到记录')
      await loadList()
    } catch (err) {
      showToast(resolveErrorToast(err, '删除'))
    }
  }

  const exportList = async () => {
    try {
      const blob = await export__Module__Excel(params.value)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = '__module__.csv'
      a.click()
      URL.revokeObjectURL(url)
      showToast('导出成功｜文件已下载')
    } catch (err) {
      showToast(resolveErrorToast(err, '导出'))
    }
  }

  return {
    loading,
    loadError,
    errorText,
    list,
    total,
    page,
    pageSize,
    query,
    toastText,
    showCreateModal,
    showEditModal,
    showDetailModal,
    activeItem,
    openDetail,
    closeModals,
    loadList,
    resetQuery,
    submitCreate,
    submitEdit,
    removeById,
    exportList,
    showToast,
  }
})
