import { computed, ref } from 'vue'

type PageResp<T> = {
  list: T[]
  total: number
  page: number
  pageSize: number
}

type CrudOptions<TQuery extends Record<string, any>, TRow> = {
  initialQuery: TQuery
  fetcher: (params: TQuery & { page: number; pageSize: number }) => Promise<PageResp<TRow>>
}

export const useCrudPage = <TQuery extends Record<string, any>, TRow>(options: CrudOptions<TQuery, TRow>) => {
  const loading = ref(false)
  const page = ref(1)
  const pageSize = ref(10)
  const total = ref(0)
  const rows = ref<TRow[]>([])
  const query = ref<TQuery>({ ...options.initialQuery })

  const params = computed(() => ({
    ...query.value,
    page: page.value,
    pageSize: pageSize.value,
  }))

  const load = async () => {
    loading.value = true
    try {
      const res = await options.fetcher(params.value)
      rows.value = res.list
      total.value = res.total
      page.value = res.page
      pageSize.value = res.pageSize
    } finally {
      loading.value = false
    }
  }

  const resetQuery = async () => {
    query.value = { ...options.initialQuery }
    page.value = 1
    await load()
  }

  return {
    loading,
    page,
    pageSize,
    total,
    rows,
    query,
    params,
    load,
    resetQuery,
  }
}
