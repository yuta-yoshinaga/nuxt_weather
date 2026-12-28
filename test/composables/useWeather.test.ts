import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import { useWeather } from '@/composables/useWeather'
import { useWeatherStore } from '@/stores/weather'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'

const { routeMock } = vi.hoisted((): { routeMock: { query: { date?: string | string[], city?: string | string[] } } } => ({ routeMock: { query: {} } }))
mockNuxtImport('useRoute', () => () => routeMock)

const setRouteDate = (date?: string | string[], city?: string | string[]) => {
  routeMock.query = { ...(city === undefined ? {} : { city }), ...(date === undefined ? {} : { date }) }
}

describe('useWeather', () => {
  afterEach(() => vi.restoreAllMocks())
  beforeEach(() => {
    setActivePinia(createPinia())
    setRouteDate()
    localStorage.clear()
  })

  it('returns the forecast for the requested date', () => {
    const weather = makeWeather()
    useWeatherStore().weather = weather

    expect(useWeather().getCurForecast('2026-12-26')).toEqual(weather.forecasts[0])
  })

  it('derives the selected date and view from a valid route date', () => {
    setRouteDate('2026-12-26')
    useWeatherStore().weather = makeWeather()
    expect(useWeather().selectedDate.value).toBe('2026-12-26')
    expect(useWeather().currentView.value).toBe('detail')
  })

  it('uses the list view when the route date is absent from forecasts or weather is null', () => {
    setRouteDate('2026-12-27')
    useWeatherStore().weather = makeWeather()
    expect(useWeather().selectedDate.value).toBeNull()
    expect(useWeather().currentView.value).toBe('list')
    setRouteDate('2026-12-26')
    useWeatherStore().weather = null
    expect(useWeather().selectedDate.value).toBeNull()
    expect(useWeather().currentView.value).toBe('list')
  })

  it('uses the list view when the route date is an array', () => {
    setRouteDate(['a', 'b'])
    useWeatherStore().weather = makeWeather()
    expect(useWeather().selectedDate.value).toBeNull()
    expect(useWeather().currentView.value).toBe('list')
  })

  it('hides a date when the URL city differs from the displayed weather city', () => {
    const store = useWeatherStore()
    store.weather = makeWeather()
    store.weatherCity = '130010'
    setRouteDate('2026-12-26', '370000')
    expect(useWeather().selectedDate.value).toBeNull()
  })

  it('loads a city and saves it only after a successful fetch', async () => {
    const cityUtils = await import('@/utils/city')
    const save = vi.spyOn(cityUtils, 'saveCity')
    const store = useWeatherStore()
    store.fetchWeather = vi.fn((id: string) => { store.weatherCity = id; return Promise.resolve(true) })
    expect(await useWeather().loadCity('370000')).toBe(true)
    expect(store.curPref).toBe('香川県')
    expect(save).toHaveBeenCalledWith('370000')
    store.weatherCity = '370000'
    store.fetchWeather = vi.fn(() => Promise.resolve(false))
    expect(await useWeather().loadCity('370000')).toBe(false)
    expect(save).toHaveBeenCalledTimes(1)
    expect(await useWeather().loadCity('999999')).toBe(false)
    store.city = '130010'
    store.fetchWeather = vi.fn((id: string) => { expect(id).toBe('130010'); return Promise.resolve(false) })
    expect(await useWeather().retry()).toBe(false)
  })

  it('retries an automatic refresh for the displayed city without changing selection or saving', async () => {
    const cityUtils = await import('@/utils/city')
    const save = vi.spyOn(cityUtils, 'saveCity')
    const store = useWeatherStore()
    store.city = '130010'
    store.weatherCity = '130010'
    store.curCity = '370000'
    store.curPref = '香川県'
    store.lastAttempt = { city: '130010', auto: true }
    store.fetchWeather = vi.fn(() => Promise.resolve(true))

    expect(await useWeather().retry()).toBe(true)
    expect(store.fetchWeather).toHaveBeenCalledWith('130010', { auto: true })
    expect(store.curCity).toBe('370000')
    expect(store.curPref).toBe('香川県')
    expect(save).not.toHaveBeenCalled()
  })
})
