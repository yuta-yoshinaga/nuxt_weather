/**
 * `YYYY-MM-DD` を `M月D日(曜)` に整えます。形式違いまたは実在しない日付は入力をそのまま返します。
 * @param date - 整形する日付文字列。
 * @returns 例: `2026-12-27` は `12月27日(日)`。
 * @example
 * formatForecastDate('2026-12-27') // '12月27日(日)'
 */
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

/**
 * 日本時間 (`+09:00`) の発表時刻を `M月D日(曜) H:mm` に整えます。端末の時間帯では変換しません。
 * @param publicTime - ISO 8601 の日時。
 * @returns 欠けているとき、形式違い、存在しない日時は空文字。
 */
export const formatPublicTime = (publicTime: string | null | undefined): string => {
  const [, date, hour, minute] = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::\d{2})?\+09:00$/.exec(publicTime ?? '') ?? []
  if (!date || !hour || !minute) { return '' }
  const label = formatForecastDate(date)
  return label === date ? '' : `${label} ${Number(hour)}:${minute}`
}

/**
 * null、空文字、過ぎた時間帯の降水確率 `--%` を `—` に置き換えます。
 * @param value - 表示する値。
 */
export const displayValue = (value: string | null): string => {
  return value === null || value === '' || value === '--%' ? '—' : value
}
