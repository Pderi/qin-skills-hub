export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const exportRowsToCsv = (rows: Array<Record<string, any>>, columns: Array<{ key: string; title: string }>, filename: string) => {
  const header = columns.map((x) => x.title).join(',')
  const body = rows
    .map((row) => columns.map((col) => `${String(row[col.key] ?? '').replaceAll(',', '，')}`).join(','))
    .join('\n')
  const csv = `${header}\n${body}`
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename)
}
