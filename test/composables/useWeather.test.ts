import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import { useWeather } from '@/composables/useWeather'
import { useWeatherStore } from '@/stores/weather'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'

const { routeMock } = vi.hoisted((): { routeMock: { query: { date?: string | string[] } } } => ({ routeMock: { query: {} } }))
mockNuxtImport('useRoute', () => () => routeMock)

const setRouteDate = (date?: string | string[]) => {
  routeMock.query = date === undefined ? {} : { date }
}

describe('useWeather', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    setRouteDate()
  })

  it('returns the Japanese weekday for a date', () => {
    expect(useWeather().getDay('2026-12-26')).toBe('土')
  })

  it('returns the forecast for the requested date', () => {
    const weather = makeWeather()
    useWeatherStore().weather = weather

    expect(useWeather().getCurForecast('2026-12-26')).toEqual(weather.forecasts[0])
  })

  it('returns the current weather and null before it has been loaded', () => {
    const composable = useWeather()
    expect(composable.getCurWeather()).toBeNull()

    const weather = makeWeather()
    useWeatherStore().weather = weather
    expect(composable.getCurWeather()).toEqual(weather)
  })

  it('returns the weekday for Sunday and an invalid date without throwing', () => {
    expect(useWeather().getDay('2026-12-27')).toBe('日')
    expect(useWeather().getDay('not-a-date')).toBeUndefined()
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
})
