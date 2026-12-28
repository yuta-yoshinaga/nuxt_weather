import { expect, test as base } from '@playwright/test'
import { makeWeather } from '../test/fixtures/weather'
import { makeJmaWeekly } from '../test/fixtures/weekly'
import { WEEKLY_AREAS, WEEKLY_STATIONS } from '../utils/weeklyTables'

export const test = base.extend({
  page: async ({ page }, use) => {
    const pageErrors: Error[] = []
    page.on('pageerror', error => pageErrors.push(error))
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin === 'http://127.0.0.1:4173') {
        await route.continue()
        return
      }
      if (url.hostname === 'www.jma.go.jp' && url.pathname.startsWith('/bosai/forecast/data/forecast/')) {
        const office = url.pathname.match(/forecast\/(\d+)\.json$/)?.[1] ?? ''
        const cityId = office === '370000' ? '370000' : Object.keys(WEEKLY_AREAS).find(id => WEEKLY_AREAS[id]?.office === office) ?? '130010'
        const areaCode = office === '370000' ? '370000' : WEEKLY_AREAS[cityId]?.areas[0] ?? '130010'
        const stationCode = WEEKLY_STATIONS[areaCode]?.[0] ?? '44132'
        const areaName = office === '370000' ? '香川県' : areaCode === '130010' ? '東京地方' : areaCode
        await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(makeJmaWeekly(areaCode, areaName, stationCode)) })
        return
      }
      if (url.pathname.includes('/api/forecast')) {
        const city = url.searchParams.get('city') ?? ''
        const weather = makeWeather({
          title: `${city}の天気`,
          publishingOffice: `${city}の気象台`,
          link: 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000',
          description: {
            publicTime: '2026-12-26T05:00:00+09:00',
            publicTimeFormatted: '2026/12/26 05:00',
            headlineText: '',
            bodyText: '',
            text: '　1段落目です。\n\n　2段落目です。'
          },
          forecasts: ['今日', '明日', '明後日'].flatMap((dateLabel, index) =>
            makeWeather().forecasts.map(forecast => ({ ...forecast, date: `2026-12-${26 + index}`, dateLabel }))
          )
        })
        await route.fulfill({
          status: 200,
          headers: { 'access-control-allow-origin': '*' },
          contentType: 'application/json',
          body: JSON.stringify(weather)
        })
        return
      }
      await route.abort()
    })
    await use(page)
    expect(pageErrors).toEqual([])
  }
})

export { expect }
