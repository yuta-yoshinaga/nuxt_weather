import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  afterEach(() => { vi.useRealTimers() })

  it('fetches weather with the city and base URL and updates state', async () => {
    const weather = makeWeather()
    fetchMock.mockResolvedValue(weather)
    const store = useWeatherStore()

    await store.fetchWeather('130010')

    expect(fetchMock).toHaveBeenCalledWith('/api/forecast', expect.objectContaining({
      baseURL: 'https://weather.tsukumijima.net',
      params: { city: '130010' }, signal: expect.any(AbortSignal)
    }))

    expect(store.weather).toEqual(weather)
    expect(store.city).toBe('130010')
    expect(store.weatherCity).toBe('130010')
    expect(store.hasFetched).toBe(true)
    expect(store.fetchedAt).not.toBeNull()
    expect(store.lastAttemptAt).not.toBeNull()
    expect(store.lastAttempt).toEqual({ city: '130010', auto: false })
  })

  it('refreshes stale displayed weather using weatherCity without changing the selection', async () => {
    const store = useWeatherStore()
    store.weather = makeWeather()
    store.weatherCity = '130010'
    store.city = '370000'
    store.curCity = '370000'
    store.curPref = '香川県'
    store.fetchedAt = 1_000
    store.lastAttemptAt = 1_000
    fetchMock.mockResolvedValue(makeWeather())
    vi.useFakeTimers({ now: 3_602_000, toFake: ['Date'] })

    await store.refreshIfStale()

    expect(fetchMock).toHaveBeenCalledWith('/api/forecast', expect.objectContaining({ params: { city: '130010' } }))
    expect(store.city).toBe('130010')
    expect(store.curCity).toBe('370000')
    expect(store.curPref).toBe('香川県')
    expect(store.lastAttempt).toEqual({ city: '130010', auto: true })
  })

  it('skips refresh while loading, without weather, and during the five minute failed request cooldown', async () => {
    const store = useWeatherStore()
    store.weather = makeWeather()
    store.weatherCity = '130010'
    const now = Date.UTC(2026, 11, 28, 3, 0, 0)
    vi.useFakeTimers({ now, toFake: ['Date'] })
    store.fetchedAt = now - 3_600_000
    store.lastAttemptAt = now - 3_600_000
    store.loading = true
    await store.refreshIfStale()
    expect(fetchMock).not.toHaveBeenCalled()
    store.loading = false
    store.weather = null
    await store.refreshIfStale()
    expect(fetchMock).not.toHaveBeenCalled()

    store.weather = makeWeather()
    store.lastAttemptAt = now - 3_600_000
    fetchMock.mockRejectedValue(new Error('offline'))
    await store.refreshIfStale()
    vi.setSystemTime(now + 299_999)
    await store.refreshIfStale()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(store.weather).not.toBeNull()
    vi.setSystemTime(now + 300_000)
    await store.refreshIfStale()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('sets error and keeps weather after a failed request', async () => {
    const displayed = makeWeather()
    fetchMock.mockRejectedValue(new Error('offline'))
    const store = useWeatherStore()
    store.weather = displayed
    store.weatherCity = '130010'

    expect(await store.fetchWeather('370000')).toBe(false)

    expect(store.error?.message).toBe('offline')
    expect(store.weather).toEqual(displayed)
    expect(store.loading).toBe(false)
    expect(store.weatherCity).toBe('130010')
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
  it('rejects a 200 error object without clearing displayed weather', async () => {
    const store = useWeatherStore()
    store.weather = makeWeather()
    store.weatherCity = '130010'
    fetchMock.mockResolvedValue({ error: 'upstream failed' })
    expect(await store.fetchWeather('370000')).toBe(false)
    expect(store.weatherCity).toBe('130010')
    expect(store.weather).not.toBeNull()
    expect(store.error).toBeInstanceOf(Error)
  })

  it('aborts the whole request at 15 seconds and clears its timer on success', async () => {
    vi.useFakeTimers()
    const store = useWeatherStore()
    fetchMock.mockImplementation((_url: string, options: { signal: AbortSignal }) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')))))
    const request = store.fetchWeather('130010')
    await vi.advanceTimersByTimeAsync(15_000)
    expect(await request).toBe(false)
    expect(store.loading).toBe(false)
    expect((fetchMock.mock.calls[0]?.[1] as { signal: AbortSignal }).signal.aborted).toBe(true)
    fetchMock.mockResolvedValueOnce(makeWeather())
    expect(await store.fetchWeather('130010')).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })
})
