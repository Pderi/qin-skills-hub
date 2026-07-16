export const queryFields = [
  { key: 'keyword', label: '关键词', type: 'input', placeholder: '输入名称或编码' },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '全部', value: '' },
      { label: '启用', value: 'enabled' },
      { label: '停用', value: 'disabled' },
    ],
  },
]

export const tableColumns = [
  { key: '__pk__', title: '编号' },
  { key: 'name', title: '名称' },
  { key: 'status', title: '状态', kind: 'tag' },
  { key: 'updatedAt', title: '更新时间' },
]

export const formFields = [
  { key: 'name', label: '名称', type: 'input', required: true },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    required: true,
    options: [
      { label: '启用', value: 'enabled' },
      { label: '停用', value: 'disabled' },
    ],
  },
]

export const exportColumns = [
  { key: '__pk__', title: '编号' },
  { key: 'name', title: '名称' },
  { key: 'status', title: '状态' },
  { key: 'updatedAt', title: '更新时间' },
]
