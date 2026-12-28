import { describe, expect, it } from 'vitest'
import { shouldRefresh } from '@/utils/weatherFreshness'

describe('shouldRefresh', () => {
  it('成功時刻が無ければ更新しない', () => {
    expect(shouldRefresh({ now: 9_000_000, fetchedAt: null, lastAttemptAt: null })).toBe(false)
  })

  it('1時間未満は新しく、1時間で古くなる', () => {
    expect(shouldRefresh({ now: 3_600_999, fetchedAt: 1_000, lastAttemptAt: 1_000 })).toBe(false)
    expect(shouldRefresh({ now: 3_601_000, fetchedAt: 1_000, lastAttemptAt: 1_000 })).toBe(true)
  })

  it('日本時間の日付が変わったら古くなる', () => {
    const beforeMidnight = Date.UTC(2026, 11, 28, 14, 59, 59)
    const afterMidnight = Date.UTC(2026, 11, 28, 15, 0, 0)
    expect(shouldRefresh({ now: beforeMidnight, fetchedAt: beforeMidnight - 1_000, lastAttemptAt: 0 })).toBe(false)
    expect(shouldRefresh({ now: afterMidnight, fetchedAt: beforeMidnight, lastAttemptAt: 0 })).toBe(true)
  })

  it('失敗後だけ5分未満の再試行を抑止し、5分ちょうどで更新する', () => {
    expect(shouldRefresh({ now: 3_600_999, fetchedAt: 1_000, lastAttemptAt: 3_301_000 })).toBe(false)
    expect(shouldRefresh({ now: 3_601_000, fetchedAt: 1_000, lastAttemptAt: 3_301_000 })).toBe(true)
    expect(shouldRefresh({ now: 3_601_000, fetchedAt: 1_000, lastAttemptAt: 1_000 })).toBe(true)
  })

  it('日付をまたいだ成功済みデータは直ちに取り直す', () => {
    const fetchedAt = Date.UTC(2026, 11, 28, 14, 58)
    const now = Date.UTC(2026, 11, 28, 15, 1)
    expect(shouldRefresh({ now, fetchedAt, lastAttemptAt: fetchedAt })).toBe(true)
  })
})
