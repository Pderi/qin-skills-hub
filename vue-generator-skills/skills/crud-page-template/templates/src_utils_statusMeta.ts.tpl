export type StatusMeta = {
  label: string
  tagClass: string
}

export const buildStatusMeta = (mapping: Record<string, StatusMeta>) => {
  return (status: string): StatusMeta =>
    mapping[status] || {
      label: status,
      tagClass: 'tag-gray',
    }
}
