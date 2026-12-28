const HOUR_MS = 60 * 60 * 1000
const FIVE_MINUTES_MS = 5 * 60 * 1000
const JAPAN_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** 天気の成功時刻と直近の試行時刻から、再取得が必要か判定します。 */
export const shouldRefresh = ({ now, fetchedAt, lastAttemptAt }: { now: number, fetchedAt: number | null, lastAttemptAt: number | null }): boolean => {
  if (fetchedAt === null) { return false }
  const stale = now - fetchedAt >= HOUR_MS || Math.floor((now + JAPAN_OFFSET_MS) / DAY_MS) !== Math.floor((fetchedAt + JAPAN_OFFSET_MS) / DAY_MS)
  return stale && (lastAttemptAt === null || now - lastAttemptAt >= FIVE_MINUTES_MS)
}
