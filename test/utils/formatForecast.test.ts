import { describe, expect, it } from 'vitest'
import { displayValue, formatForecastDate } from '@/utils/formatForecast'

describe('formatForecastDate', () => {
  it.each([
    ['2026-12-27', '12月27日(日)'],
    ['2026-12-26', '12月26日(土)'],
    ['2026-01-31', '1月31日(土)'],
    ['2024-02-29', '2月29日(木)']
  ])('%s を表示用にする', (date, expected) => {
    expect(formatForecastDate(date)).toBe(expected)
  })

  it.each(['2026-2-03', '2026/02/03', '2026-02-30'])('無効な日付 %s はそのまま返す', (date) => {
    expect(formatForecastDate(date)).toBe(date)
  })
})

describe('displayValue', () => {
  it.each([
    [null, '—'],
    ['', '—'],
    ['--%', '—'],
    ['0%', '0%'],
    ['8', '8']
  ])('値 %s を表示する', (value, expected) => {
    expect(displayValue(value)).toBe(expected)
  })
})
