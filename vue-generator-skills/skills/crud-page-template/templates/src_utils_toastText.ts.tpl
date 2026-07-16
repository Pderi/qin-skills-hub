export const splitToastText = (text: string) => {
  if (!text.includes('｜')) {
    return { title: text, desc: '' }
  }
  const [title, ...rest] = text.split('｜')
  return { title, desc: rest.join('｜') }
}

export const buildToastText = (title: string, desc = '') => {
  const safeTitle = title.trim()
  const safeDesc = desc.trim()
  return safeDesc ? `${safeTitle}｜${safeDesc}` : safeTitle
}
