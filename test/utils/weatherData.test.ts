import { describe, expect, it } from 'vitest'
import { isWeatherData } from '@/utils/weatherData'
import { makeWeather } from '@/test/fixtures/weather'

describe('isWeatherData', () => {
  it('accepts weather with screen required fields and missing description', () => {
    const weather = makeWeather()
    const { description: _description, ...withoutDescription } = weather
    expect(isWeatherData(withoutDescription)).toBe(true)
  })
  it('accepts null telop and image URL for dates without JMA forecast data', () => {
    const original = makeWeather()
    const weather = {
      ...original,
      forecasts: original.forecasts.map((forecast, index) => index === 0
        ? { ...forecast, telop: null, image: { ...forecast.image, url: null } }
        : forecast)
    }
    expect(isWeatherData(weather)).toBe(true)
  })
  it.each([{ error: 'no' }, null, [], { ...makeWeather(), forecasts: [] },
    { ...makeWeather(), location: null },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], image: {} }] },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], telop: undefined }] },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], telop: 1 }] },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], image: { ...makeWeather().forecasts[0]!.image, url: undefined } }] },
    { ...makeWeather(), forecasts: [{ ...makeWeather().forecasts[0], image: { ...makeWeather().forecasts[0]!.image, url: 1 } }] }
  ])('rejects invalid response %#', value => expect(isWeatherData(value)).toBe(false))
})
