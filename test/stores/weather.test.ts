import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { setActivePinia, createPinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import { useWeatherStore } from '@/stores/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))

mockNuxtImport('$fetch', () => fetchMock)

describe('weather store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    localStorage.clear()
  })

  it('fetches weather with the city and base URL and updates state', async () => {
    const weather = makeWeather()
    fetchMock.mockResolvedValue(weather)
    const store = useWeatherStore()

    await store.fetchWeather('130010')

    expect(fetchMock).toHaveBeenCalledWith('/api/forecast', {
      baseURL: 'https://weather.tsukumijima.net',
      params: { city: '130010' }
    })
    expect(store.weather).toEqual(weather)
    expect(store.city).toBe('130010')
    expect(store.weatherCity).toBe('130010')
    expect(store.hasFetched).toBe(true)
  })

  it('sets error and clears weather after a failed request', async () => {
    fetchMock.mockRejectedValue(new Error('offline'))
    const store = useWeatherStore()

    await store.fetchWeather('130010')

    expect(store.error?.message).toBe('offline')
    expect(store.weather).toBeNull()
    expect(store.loading).toBe(false)
    expect(store.weatherCity).toBeNull()
    expect(store.hasFetched).toBe(true)
  })

  it('is loading while the request is pending', async () => {
    let resolveRequest!: (weather: ReturnType<typeof makeWeather>) => void
    fetchMock.mockImplementation(() => new Promise((resolve) => { resolveRequest = resolve }))
    const store = useWeatherStore()
    const request = store.fetchWeather('130010')

    expect(store.loading).toBe(true)
    resolveRequest(makeWeather())
    await request
    expect(store.loading).toBe(false)
  })

  it('finds a forecast by date and returns undefined when absent', () => {
    const store = useWeatherStore()
    store.weather = makeWeather()

    expect(store.getForecastByDate('2026-12-26')?.telop).toBe('晴れ')
    expect(store.getForecastByDate('2026-12-27')).toBeUndefined()
  })

  it('selects city, prefecture, and id together', () => {
    const store = useWeatherStore()
    store.selectCity({ id: '370000', pref: '香川県' })
    expect(store.city).toBe('370000')
    expect(store.curCity).toBe('370000')
    expect(store.curPref).toBe('香川県')
  })

  it('chooses a current location without changing the displayed weather region', () => {
    const store = useWeatherStore()
    store.city = '130010'
    store.weatherCity = '130010'

    store.chooseCity({ id: '370000', pref: '香川県' })

    expect(store.curCity).toBe('370000')
    expect(store.curPref).toBe('香川県')
    expect(store.city).toBe('130010')
    expect(store.weatherCity).toBe('130010')
  })
})
