import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import { useWeatherStore } from '@/stores/weather'

describe('weather store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('fetches weather with the city and base URL and updates state', async () => {
    const weather = makeWeather()
    const fetch = vi.fn().mockResolvedValue(weather)
    vi.stubGlobal('$fetch', fetch)
    const store = useWeatherStore()

    await store.fetchWeather('130010')

    expect(fetch).toHaveBeenCalledWith('/api/forecast', {
      baseURL: 'https://weather.tsukumijima.net',
      params: { city: '130010' }
    })
    expect(store.weather).toEqual(weather)
    expect(store.city).toBe('130010')
  })

  it('sets error and clears weather after a failed request', async () => {
    vi.stubGlobal('$fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const store = useWeatherStore()

    await store.fetchWeather('130010')

    expect(store.error?.message).toBe('offline')
    expect(store.weather).toBeNull()
    expect(store.loading).toBe(false)
  })

  it('is loading while the request is pending', async () => {
    let resolveRequest!: (weather: ReturnType<typeof makeWeather>) => void
    vi.stubGlobal('$fetch', vi.fn(() => new Promise((resolve) => { resolveRequest = resolve })))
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
})
