import { beforeEach, describe, expect, it, vi } from 'vitest'
import { correctQuery, findCity, loadSavedCity, resolveInitialCity, saveCity } from '@/utils/city'

describe('city utilities', () => {
  beforeEach(() => localStorage.clear())

  it.each([
    ['known city', '130010', { id: '130010', pref: '東京都' }],
    ['unknown city', '999999', null],
    ['array', ['130010', '370000'], null],
    ['undefined', undefined, null]
  ])('findCity: %s', (_label, id, expected) => {
    expect(findCity(id)).toEqual(expected)
  })

  it.each([
    ['query wins', '370000', '130010', { id: '370000', pref: '香川県' }],
    ['saved fallback', '999999', '370000', { id: '370000', pref: '香川県' }],
    ['default fallback', ['370000'], '999999', { id: '130010', pref: '東京都' }],
    ['empty values are discarded', '', '', { id: '130010', pref: '東京都' }]
  ])('resolveInitialCity: %s', (_label, query, saved, expected) => {
    expect(resolveInitialCity(query, saved)).toEqual(expected)
  })

  it('safely loads and saves local storage', () => {
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(loadSavedCity()).toBeNull()
    getSpy.mockRestore()
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(() => saveCity('370000')).not.toThrow()
    setSpy.mockRestore()
  })

  it('loads the saved city unchanged', () => {
    saveCity('370000')
    expect(loadSavedCity()).toBe('370000')
  })

  it.each([
    ['initial valid city waits', { query: { city: '370000', date: '2026-12-27' }, hasWeather: false, weatherCity: null, hasFetched: false, selectedDate: null }, null],
    ['retry after failure clears date', { query: { city: '370000', date: '2026-12-27' }, hasWeather: false, weatherCity: null, hasFetched: true, selectedDate: null }, { city: '370000' }],
    ['date only clears date', { query: { date: '2026-12-27' }, hasWeather: false, weatherCity: null, hasFetched: false, selectedDate: null }, {}],
    ['invalid city clears date only', { query: { city: '999999', date: '2026-12-27' }, hasWeather: false, weatherCity: null, hasFetched: false, selectedDate: null }, { city: '999999' }],
    ['matching query stays', { query: { city: '370000', date: '2026-12-27' }, hasWeather: true, weatherCity: '370000', hasFetched: true, selectedDate: '2026-12-27' }, null],
    ['different city corrected', { query: { city: '130010', date: '2026-12-27' }, hasWeather: true, weatherCity: '370000', hasFetched: true, selectedDate: '2026-12-27' }, { city: '370000', date: '2026-12-27' }],
    ['different date corrected', { query: { city: '370000', date: '2026-12-26' }, hasWeather: true, weatherCity: '370000', hasFetched: true, selectedDate: '2026-12-27' }, { city: '370000', date: '2026-12-27' }],
    ['null weather city omits city', { query: { city: '370000', date: '2026-12-27' }, hasWeather: true, weatherCity: null, hasFetched: true, selectedDate: '2026-12-27' }, { date: '2026-12-27' }]
  ])('correctQuery: %s', (_label, input, expected) => {
    expect(correctQuery(input)).toEqual(expected)
  })
})
