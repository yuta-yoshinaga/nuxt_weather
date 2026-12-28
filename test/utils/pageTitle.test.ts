import { describe, expect, it } from 'vitest'
import { pageTitle } from '@/utils/pageTitle'
import { makeWeather } from '@/test/fixtures/weather'

describe('pageTitle', () => {
  it('地域と選択日から一覧・詳細のタブ名を作る', () => {
    expect(pageTitle(null, null)).toBe('天気予報')
    expect(pageTitle(makeWeather(), null)).toBe('東京都 東京の天気')
    expect(pageTitle(makeWeather(), '2026-12-27')).toBe('12月27日(日) 東京都 東京の天気')
  })
})
