import { expect, test } from './fixtures'
import { makeJmaWeekly } from '../test/fixtures/weekly'

test('週間予報を表示し、375px と 1100px で横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByText('この先の天気', { exact: true })).toBeVisible()
  await expect(page.getByText('12月29日(火)', { exact: true })).toBeVisible()
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    for (const width of [375, 1100]) {
      await page.setViewportSize({ width, height: 812 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
  }
})

test('週間表の各セルが列内に収まり、375px では日付が1行で表示される', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('12月31日(木)', { exact: true })).toBeVisible()

  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 })
    await expect.poll(() => page.locator('.weekly th, .weekly td').evaluateAll(cells =>
      cells.every(cell => cell.scrollWidth <= cell.clientWidth)
    )).toBe(true)

    if (width === 375) {
      await expect.poll(() => page.locator('.weekly-date').evaluateAll(cells =>
        cells.every((cell) => {
          const text = cell.querySelector('span')
          return text !== null && text.getBoundingClientRect().height <= Number.parseFloat(getComputedStyle(text).fontSize) * 1.5
        })
      )).toBe(true)
    }
  }
})

test('週間予報が失敗しても 3 日予報と操作を使える', async ({ page }) => {
  await page.route('**/bosai/forecast/data/forecast/*.json', route => route.abort())
  await page.goto('/')
  await expect(page.getByText('この先の天気は取得できませんでした。', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
  await expect(page.locator('[data-forecast-date="2026-12-26"]')).toBeVisible()
  await page.locator('[data-forecast-date="2026-12-26"]').click()
  await expect(page).toHaveURL(/date=2026-12-26/)
})

test('週間予報の再取得に成功すると表を表示して見出しへフォーカスする', async ({ page }) => {
  // $fetch は通信エラーを自動で 1 回送り直すので、回数ではなく切り替えで失敗させる。
  let offline = true
  await page.route('**/bosai/forecast/data/forecast/*.json', async (route) => {
    if (offline) { await route.abort(); return }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(makeJmaWeekly()) })
  })
  await page.goto('/')
  await expect(page.getByText('この先の天気は取得できませんでした。', { exact: true })).toBeVisible()
  offline = false
  await page.getByRole('button', { name: 'この先の天気を再取得' }).click()
  await expect(page.locator('[data-weekly-date="2026-12-29"]')).toBeVisible()
  await expect(page.locator('.weekly h2')).toBeFocused()
})

test('高松へ切り替えると週間区域名も変わり、詳細画面には週間表を出さない', async ({ page }) => {
  await page.goto('/')
  await page.locator('#pref-select').selectOption({ label: '香川県' })
  await page.locator('#city-select').selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page.getByText('予報の区域: 香川県。')).toBeVisible()
  await page.locator('[data-forecast-date="2026-12-26"]').click()
  await expect(page.getByRole('heading', { name: 'この先の天気' })).toHaveCount(0)
})

test('320px と長い区域名でも横にはみ出さない', async ({ page }) => {
  await page.route('**/bosai/forecast/data/forecast/*.json', (route) => {
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(makeJmaWeekly('130010', '切れ目のない区域名'.repeat(30))) })
  })
  await page.setViewportSize({ width: 320, height: 812 })
  await page.goto('/')
  await expect(page.getByText('この先の天気', { exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
