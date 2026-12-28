import type { WeatherData } from '@/types/weather'
import { formatForecastDate } from '@/utils/formatForecast'

/** 表示中の地域と予報日からブラウザーのタブ名を作ります。 */
export const pageTitle = (weather: WeatherData | null, date: string | null): string => {
  if (!weather) { return '天気予報' }
  const location = `${weather.location.prefecture} ${weather.location.city}の天気`
  return date ? `${formatForecastDate(date)} ${location}` : location
}
