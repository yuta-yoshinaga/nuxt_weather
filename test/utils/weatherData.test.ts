import { describe, expect, it } from 'vitest'
import { isWeatherData } from '@/utils/weatherData'
import { makeWeather } from '@/test/fixtures/weather'

describe('isWeatherData', () => {
  it('accepts weather with screen required fields and missing description', () => {
    const weather = makeWeather()
    const { description: _description, ...withoutDescription } = weather
    expect(isWeatherData(withoutDescription)).toBe(true)
  })
  it.each([{ error: 'no' }, null, [], { ...makeWeather(), forecasts: [] },
    { ...makeWeather(), location: null },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], image: {} }] }
  ])('rejects invalid response %#', value => expect(isWeatherData(value)).toBe(false))
})
