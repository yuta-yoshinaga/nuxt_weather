import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import { useWeather } from '@/composables/useWeather'
import { useWeatherStore } from '@/stores/weather'

describe('useWeather', () => {
  beforeEach(() => setActivePinia(createPinia()))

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
})
