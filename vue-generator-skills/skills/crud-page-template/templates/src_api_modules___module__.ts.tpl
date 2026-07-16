import type {
  __entity__,
  __Module__CreatePayload,
  __Module__ListParams,
  __Module__PageResult,
  __Module__UpdatePayload,
} from '../../types/__module__'

/**
 * API mode:
 * - true  => use local mock implementation (prototype stage)
 * - false => use backend-ready implementation (real endpoint stage)
 *
 * Replace this value with project env switch if needed:
 * const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
 */
const USE_MOCK = true

/**
 * Backend-ready section:
 * Replace this placeholder with your real request client.
 * Example:
 * import request from '../request'
 */
const request = {
  get: async (_url: string, _config?: unknown) => Promise.resolve({ data: {} as any }),
  post: async (_url: string, _data?: unknown, _config?: unknown) => Promise.resolve({ data: {} as any }),
  put: async (_url: string, _data?: unknown, _config?: unknown) => Promise.resolve({ data: {} as any }),
  delete: async (_url: string, _config?: unknown) => Promise.resolve({ data: {} as any }),
}

const mockList: __entity__[] = []

const listMock = async (params: __Module__ListParams): Promise<__Module__PageResult> => {
  const filtered = mockList.filter((item) => {
    const kw = params.keyword.trim()
    const kwOk = !kw || item.name.includes(kw) || item.__pk__.includes(kw)
    const statusOk = !params.status || item.status === params.status
    return kwOk && statusOk
  })

  const start = (params.page - 1) * params.pageSize
  const list = filtered.slice(start, start + params.pageSize)

  return Promise.resolve({
    list,
    total: filtered.length,
    page: params.page,
    pageSize: params.pageSize,
  })
}

const listBackend = async (params: __Module__ListParams): Promise<__Module__PageResult> => {
  /**
   * TODO(back-end): replace endpoint and params mapping.
   * Example mapping:
   * - frontend page/pageSize => backend current/size
   * - frontend keyword/status => backend query fields
   */
  const res = await request.get('/__module__/list', {
    params: {
      current: params.page,
      size: params.pageSize,
      keyword: params.keyword,
      status: params.status,
    },
  })

  /**
   * TODO(back-end): replace response mapping according to backend contract.
   * Example:
   * records -> list
   * totalCount -> total
   * current -> page
   * size -> pageSize
   */
  const data = res.data as {
    records?: __entity__[]
    totalCount?: number
    current?: number
    size?: number
  }

  return {
    list: data.records || [],
    total: data.totalCount || 0,
    page: data.current || params.page,
    pageSize: data.size || params.pageSize,
  }
}

export const get__Module__List = async (params: __Module__ListParams): Promise<__Module__PageResult> => {
  return USE_MOCK ? listMock(params) : listBackend(params)
}

export const create__Module__Item = async (payload: __Module__CreatePayload): Promise<__entity__> => {
  if (!USE_MOCK) {
    /**
     * TODO(back-end): replace endpoint and payload mapping.
     * Keep return type __entity__ stable for store/view.
     */
    const res = await request.post('/__module__/create', payload)
    return (res.data as { data?: __entity__ }).data as __entity__
  }

  const item: __entity__ = {
    __pk__: `${Date.now()}`,
    name: payload.name.trim(),
    status: payload.status,
    updatedAt: new Date().toISOString().slice(0, 10),
  }
  mockList.unshift(item)
  return Promise.resolve(item)
}

export const update__Module__Item = async (payload: __Module__UpdatePayload): Promise<__entity__ | null> => {
  if (!USE_MOCK) {
    /**
     * TODO(back-end): replace endpoint and payload mapping.
     */
    const res = await request.put('/__module__/update', payload)
    return ((res.data as { data?: __entity__ | null }).data ?? null) as __entity__ | null
  }

  const idx = mockList.findIndex((x) => x.__pk__ === payload.__pk__)
  if (idx < 0) return Promise.resolve(null)
  const next = { ...mockList[idx], name: payload.name.trim(), status: payload.status, updatedAt: new Date().toISOString().slice(0, 10) }
  mockList[idx] = next
  return Promise.resolve(next)
}

export const delete__Module__Item = async (__pk__: string): Promise<boolean> => {
  if (!USE_MOCK) {
    /**
     * TODO(back-end): replace endpoint and id field mapping.
     */
    await request.delete('/__module__/delete', { params: { __pk__ } })
    return true
  }

  const idx = mockList.findIndex((x) => x.__pk__ === __pk__)
  if (idx < 0) return Promise.resolve(false)
  mockList.splice(idx, 1)
  return Promise.resolve(true)
}

export const export__Module__Excel = async (params: __Module__ListParams): Promise<Blob> => {
  if (!USE_MOCK) {
    /**
     * TODO(back-end): replace export endpoint.
     * Recommended: backend returns Blob; frontend keeps download helper unchanged.
     */
    const res = await request.get('/__module__/export', {
      params: {
        keyword: params.keyword,
        status: params.status,
      },
      responseType: 'blob',
    } as unknown as object)
    return (res.data as Blob) || new Blob()
  }

  const csv = 'ID,Name,Status,UpdatedAt\n' + mockList.map((x) => `${x.__pk__},${x.name},${x.status},${x.updatedAt}`).join('\n')
  return Promise.resolve(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
}
