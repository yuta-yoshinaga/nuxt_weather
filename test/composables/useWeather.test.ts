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
})
