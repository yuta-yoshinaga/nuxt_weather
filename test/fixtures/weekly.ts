/** 気象庁形式の週間予報 fixture を作ります。 */
export const makeJmaWeekly = (areaCode = '130010', areaName = '東京地方', stationCode = '44132', stationName = '東京') => {
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 11, 26 + index)).toISOString().slice(0, 10)
    return `${date}T00:00:00+09:00`
  })
  const codes = ['100', '101', '200', '300', '400', '500', '600']
  const makeWeatherArea = (code: string, name: string) => ({
    area: { name, code },
    weatherCodes: [...codes],
    pops: ['', '10', '20', '30', '40', '50', '60'],
    reliabilities: ['', 'A', 'A', 'B', 'B', 'C', 'C']
  })
  const weatherAreas = [makeWeatherArea('130010', areaCode === '130010' ? areaName : '東京地方'), makeWeatherArea('130020', areaCode === '130020' ? areaName : '伊豆諸島北部')]
  if (!['130010', '130020'].includes(areaCode)) { weatherAreas.push(makeWeatherArea(areaCode, areaName)) }
  if (areaCode === '460040') { weatherAreas.push(makeWeatherArea('460100', '薩摩地方')) }
  if (areaCode === '460100') { weatherAreas.push(makeWeatherArea('460040', '奄美地方')) }
  const makeTemperatureArea = (code: string, name: string) => ({
    area: { name, code }, tempsMin: ['', '2', '3', '4', '5', '6', '7'], tempsMax: ['', '10', '11', '12', '13', '14', '15']
  })
  const temperatureAreas = [makeTemperatureArea('44132', '東京'), makeTemperatureArea('44172', '大島')]
  if (!['44132', '44172'].includes(stationCode)) { temperatureAreas.push(makeTemperatureArea(stationCode, stationName)) }
  if (areaCode === '460040') { temperatureAreas.push(makeTemperatureArea('88317', '鹿児島')) }
  return [{}, {
    publishingOffice: '気象庁', reportDatetime: '2026-12-28T11:00:00+09:00',
    timeSeries: [
      { timeDefines: dates, areas: weatherAreas },
      { timeDefines: dates, areas: temperatureAreas }
    ]
  }]
}
