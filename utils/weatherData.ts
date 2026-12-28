import type { WeatherData } from '@/types/weather'

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** 画面が無条件に参照する項目を備えた天気データかを調べます。 */
export const isWeatherData = (value: unknown): value is WeatherData => {
  if (!isObject(value) || !isObject(value.location) || typeof value.location.prefecture !== 'string' || typeof value.location.city !== 'string') { return false }
  if (!Array.isArray(value.forecasts) || value.forecasts.length === 0) { return false }
  return value.forecasts.every((forecast: unknown) => isObject(forecast) && typeof forecast.date === 'string' && typeof forecast.dateLabel === 'string' && (typeof forecast.telop === 'string' || forecast.telop === null) && isObject(forecast.temperature) && isObject(forecast.temperature.min) && isObject(forecast.temperature.max) && isObject(forecast.chanceOfRain) && isObject(forecast.image) && (typeof forecast.image.url === 'string' || forecast.image.url === null))
}
