import { describe, expect, it } from 'vitest'
import { INFO_TBL } from '@/utils/consts'
import { daysAfter, parseWeekly } from '@/utils/weekly'
import { WEEKLY_AREAS, WEEKLY_STATIONS, WEATHER_CODES } from '@/utils/weeklyTables'

const input = (weatherArea = '130010', code = '100') => [{}, {
  reportDatetime: '2026-12-28T11:00:00+09:00',
  timeDefines: ['2026-12-29T00:00:00+09:00', '2026-12-30T00:00:00+09:00'],
  timeSeries: [
    { timeDefines: ['2026-12-29T00:00:00+09:00', '2026-12-30T00:00:00+09:00'], areas: [{ area: { code: weatherArea, name: '東京地方' }, weatherCodes: [code, 'unknown'], pops: ['', '30'], reliabilities: ['A', 'C'] }] },
    { timeDefines: ['2026-12-30T00:00:00+09:00', '2026-12-29T00:00:00+09:00'], areas: [{ area: { code: '44132', name: '東京' }, tempsMin: ['4', ''], tempsMax: ['12', '10'] }] }
  ]
}]

describe('weekly tables', () => {
  it('covers each application region and the special office aliases', () => {
    const ids = INFO_TBL.prefs.flatMap(pref => pref.citys.map(city => city.id))
    expect(Object.keys(WEEKLY_AREAS)).toHaveLength(142)
    for (const id of ids) {
      expect(WEEKLY_AREAS[id]?.office).toBeTruthy()
      expect(WEEKLY_AREAS[id]?.areas.length).toBeGreaterThan(0)
      expect(WEEKLY_AREAS[id]?.areas.some(area => WEEKLY_STATIONS[area]?.length)).toBe(true)
    }
    expect(WEEKLY_AREAS['460040']?.office).toBe('460100')
    expect(WEEKLY_AREAS['014030']?.office).toBe('014100')
    expect(Object.keys(WEATHER_CODES).length).toBeGreaterThanOrEqual(100)
  })
})

describe('parseWeekly', () => {
  it('maps weather and temperatures by date and keeps unknown codes empty', () => {
    const result = parseWeekly(input(), '130010')
    expect(result?.days[0]).toEqual({ date: '2026-12-29', telop: '晴', iconUrl: 'https://www.jma.go.jp/bosai/forecast/img/100.svg', pop: null, min: null, max: '10', reliability: 'A' })
    expect(result?.days[1]?.telop).toBeNull()
    expect(result?.days[1]).toMatchObject({ min: '4', max: '12' })
    expect(result?.reportDatetime).toContain('2026-12-28')
    expect(result?.stationName).toBe('東京')
  })

  it('selects the requested area and its representative temperature station from a shared office file', async () => {
    const { makeJmaWeekly } = await import('@/test/fixtures/weekly')
    const result = parseWeekly(makeJmaWeekly('130020', '伊豆諸島北部', '44172', '大島'), '130020')
    expect(result).toMatchObject({ areaName: '伊豆諸島北部', stationName: '大島' })
  })

  it('selects a matching area code and supports an area present only as the second candidate', () => {
    const data = input('130020')
    const result = parseWeekly(data, '130020')
    expect(result?.areaName).toBe('東京地方')
  })

  it.each([null, {}, [{}], [{}, { timeDefines: [], timeSeries: [] }]])('returns null for malformed input %j', (data) => {
    expect(parseWeekly(data, '130010')).toBeNull()
  })
})

describe('daysAfter', () => {
  it('keeps only dates after the short forecast', () => {
    const result = parseWeekly(input(), '130010')
    expect(daysAfter(result?.days ?? [], '2026-12-29').map(day => day.date)).toEqual(['2026-12-30'])
  })
})
