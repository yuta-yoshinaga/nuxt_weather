const HOUR_MS = 60 * 60 * 1000
const FIVE_MINUTES_MS = 5 * 60 * 1000
const JAPAN_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** 成功済み天気が古いか判定し、直近の失敗だけ5分間の再試行を抑止します。 */
export const shouldRefresh = ({ now, fetchedAt, lastAttemptAt }: { now: number, fetchedAt: number | null, lastAttemptAt: number | null }): boolean => {
  if (fetchedAt === null) { return false }
  const stale = now - fetchedAt >= HOUR_MS || Math.floor((now + JAPAN_OFFSET_MS) / DAY_MS) !== Math.floor((fetchedAt + JAPAN_OFFSET_MS) / DAY_MS)
  const lastAttemptFailed = lastAttemptAt !== null && lastAttemptAt > fetchedAt
  return stale && (!lastAttemptFailed || now - lastAttemptAt >= FIVE_MINUTES_MS)
}
