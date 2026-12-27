export const formatForecastDate = (date: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) {
    return date
  }
  const yearText = match[1]
  const monthText = match[2]
  const dayText = match[3]
  if (!yearText || !monthText || !dayText) {
    return date
  }
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const utcDate = new Date(Date.UTC(year, month - 1, day))
  if (utcDate.getUTCFullYear() !== year || utcDate.getUTCMonth() !== month - 1 || utcDate.getUTCDate() !== day) {
    return date
  }
  const weekdays = ['日', '月', '火', '水', '木', '金', '土']
  return `${month}月${day}日(${weekdays[utcDate.getUTCDay()]})`
}

export const displayValue = (value: string | null): string => {
  return value === null || value === '' || value === '--%' ? '—' : value
}
