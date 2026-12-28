import type { WeeklyDay, WeeklyForecast } from '@/types/weekly'
import { WEEKLY_AREAS, WEEKLY_STATIONS, WEATHER_CODES } from '@/utils/weeklyTables'

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string')
const nullable = (value: unknown): string | null => typeof value === 'string' && value !== '' ? value : null

/** 気象庁の週間予報から指定地域に対応する日別予報を作ります。不正な形式では null を返します。 */
export const parseWeekly = (data: unknown, cityId: string): WeeklyForecast | null => {
  try {
    if (!Array.isArray(data) || data.length < 2 || !isObject(data[1])) { return null }
    const report = data[1]
    const series = report.timeSeries
    if (!Array.isArray(series) || series.length < 2 || !isObject(series[0]) || !isObject(series[1])) { return null }
    const areaConfig = WEEKLY_AREAS[cityId]
    if (!areaConfig || !Array.isArray(series[0].areas) || !Array.isArray(series[1].areas)) { return null }
    const dates = series[0].timeDefines
    const temperatureDates = series[1].timeDefines
    if (!strings(dates) || !strings(temperatureDates)) { return null }
    const weatherAreas = series[0].areas
    const temperatureAreas = series[1].areas
    const weatherArea = weatherAreas.find(item => isObject(item) && isObject(item.area) && typeof item.area.code === 'string' && areaConfig.areas.includes(item.area.code))
    if (!isObject(weatherArea) || !isObject(weatherArea.area) || typeof weatherArea.area.code !== 'string' || typeof weatherArea.area.name !== 'string') { return null }
    const code = weatherArea.area.code
    const stationCodes = WEEKLY_STATIONS[code] ?? []
    const temperatureArea = temperatureAreas.find(item => isObject(item) && isObject(item.area) && typeof item.area.code === 'string' && stationCodes.includes(item.area.code))
    const weatherCodes = weatherArea.weatherCodes
    const pops = weatherArea.pops
    const reliability = weatherArea.reliabilities
    if (!strings(weatherCodes) || !strings(pops) || !strings(reliability)) { return null }
    const stationName = isObject(temperatureArea) && isObject(temperatureArea.area) && typeof temperatureArea.area.name === 'string' ? temperatureArea.area.name : null
    const tempsMin = isObject(temperatureArea) && Array.isArray(temperatureArea.tempsMin) ? temperatureArea.tempsMin : []
    const tempsMax = isObject(temperatureArea) && Array.isArray(temperatureArea.tempsMax) ? temperatureArea.tempsMax : []
    const aligned = (values: unknown[], date: string): string | null => {
      const index = temperatureDates.findIndex(item => item.slice(0, 10) === date)
      return index < 0 ? null : nullable(values[index])
    }
    const days: WeeklyDay[] = dates.map((rawDate, index) => {
      const date = rawDate.slice(0, 10)
      const codeInfo = WEATHER_CODES[weatherCodes[index] ?? '']
      return {
        date,
        telop: codeInfo?.telop ?? null,
        iconUrl: codeInfo ? `https://www.jma.go.jp/bosai/forecast/img/${codeInfo.icon}` : null,
        pop: nullable(pops[index]),
        min: aligned(tempsMin, date),
        max: aligned(tempsMax, date),
        reliability: nullable(reliability[index])
      }
    })
    const reportDatetime = typeof report.reportDatetime === 'string' ? report.reportDatetime : ''
    return { areaName: weatherArea.area.name, stationName, reportDatetime, days }
  } catch {
    return null
  }
}

/** 3 日予報の最終日より後にあたる週間予報だけを返します。 */
export const daysAfter = (days: WeeklyDay[], lastDate: string): WeeklyDay[] => days.filter(day => day.date > lastDate)
