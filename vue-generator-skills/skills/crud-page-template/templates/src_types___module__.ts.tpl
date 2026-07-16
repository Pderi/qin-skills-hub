export type __entity__ = {
  __pk__: string
  name: string
  status: 'enabled' | 'disabled'
  updatedAt: string
}

export type __Module__Query = {
  keyword: string
  status: '' | 'enabled' | 'disabled'
}

export type __Module__ListParams = __Module__Query & {
  page: number
  pageSize: number
}

export type __Module__PageResult = {
  list: __entity__[]
  total: number
  page: number
  pageSize: number
}

export type __Module__CreatePayload = {
  name: string
  status: 'enabled' | 'disabled'
}

export type __Module__UpdatePayload = __Module__CreatePayload & {
  __pk__: string
}
