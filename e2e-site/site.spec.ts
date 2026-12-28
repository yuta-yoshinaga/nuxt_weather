import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const detailView = (page: Page) => page.locator('[data-view="detail"]')
const secondForecast = (page: Page) => page.locator('[data-forecast-date]').nth(1)

test('地域の記憶と共有 URL', async ({ page, browser }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
  await expect(page).toHaveURL(/city=130010/)
  await page.getByLabel('都道府県').selectOption({ label: '香川県' })
  await page.getByLabel('地域').selectOption('370000')
  await page.getByRole('button', { name: '取得', exact: true }).click()
  await expect(page.getByRole('heading', { name: '香川県 高松の天気' })).toBeVisible()
  await expect(page).toHaveURL(/city=370000/)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '香川県 高松の天気' })).toBeVisible()
  await secondForecast(page).click()
  await expect(detailView(page)).toBeVisible()
  const sharedUrl = page.url()
  await page.reload()
  await expect(detailView(page)).toBeVisible()
  const context = await browser.newContext({ locale: 'ja-JP', timezoneId: 'Asia/Tokyo' })
  const sharedPage = await context.newPage()
  await sharedPage.goto(sharedUrl)
  await expect(sharedPage.getByRole('heading', { name: '香川県 高松の天気' })).toBeVisible()
  await expect(detailView(sharedPage)).toBeVisible()
  await sharedPage.goto('/')
  await expect(sharedPage.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
  await context.close()
})

test('戻ると進む', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/forecast')) { requests.push(request.url()) }
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
  const initialRequests = requests.length
  await secondForecast(page).click()
  await expect(detailView(page)).toBeVisible()
  await page.goBack()
  await expect(detailView(page)).toHaveCount(0)
  await page.goForward()
  await expect(detailView(page)).toBeVisible()
  expect(requests).toHaveLength(initialRequests)
  const selectedDate = new URL(page.url()).searchParams.get('date')
  expect(selectedDate).toBeTruthy()
  await page.goto(`/?date=${selectedDate}`)
  await expect(page).toHaveURL(/\?city=130010$/)
  await expect(secondForecast(page)).toBeVisible()
  await expect(detailView(page)).toHaveCount(0)
})

test('登録した地域', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
  await page.getByRole('button', { name: '東京都 東京を登録' }).click()
  await page.goto('/?city=370000')
  await expect(page.getByRole('heading', { name: '香川県 高松の天気' })).toBeVisible()
  await page.getByRole('button', { name: '香川県 高松を登録' }).click()
  await page.getByRole('button', { name: '東京都 東京', exact: true }).click()
  const heading = page.getByRole('heading', { name: '東京都 東京の天気' })
  await expect(heading).toBeVisible()
  await expect(heading).toBeFocused()
  await expect(heading).toBeInViewport()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '登録した地域' })).toBeVisible()
  await expect(page.getByRole('button', { name: '東京都 東京', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '香川県 高松', exact: true })).toBeVisible()
})

test.describe('現在地', () => {
  test('高松を選択し、取得後に高松の天気を表示する', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await context.setGeolocation({ latitude: 34.35, longitude: 134.05 })
    await page.goto('/')
    await page.getByRole('button', { name: '現在地から選ぶ' }).click()
    await expect(page.getByRole('status').filter({ hasText: '香川県 高松' })).toBeVisible()
    await expect(page.getByLabel('地域')).toHaveValue('370000')
    await page.getByRole('button', { name: '取得', exact: true }).click()
    await expect(page.getByRole('heading', { name: '香川県 高松の天気' })).toBeVisible()
  })

  test('許可なしは案内を出し東京のままにする', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '現在地から選ぶ' }).click()
    await expect(page.getByRole('alert').filter({ hasText: '位置情報の利用が許可されていません' })).toBeVisible()
    await expect(page.getByLabel('地域')).toHaveValue('130010')
  })

  test('ソウルは対応地域なしと案内し東京のままにする', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'])
    await context.setGeolocation({ latitude: 37.57, longitude: 126.98 })
    await page.goto('/')
    await page.getByRole('button', { name: '現在地から選ぶ' }).click()
    await expect(page.getByRole('alert').filter({ hasText: '対応する地域がありません' })).toBeVisible()
    await expect(page.getByLabel('地域')).toHaveValue('130010')
  })
})

const colorModes: Array<'light' | 'dark'> = ['light', 'dark']
for (const colorMode of colorModes) {
  for (const width of [375, 1100]) {
    for (const view of ['list', 'detail']) {
      test(`見やすさ ${colorMode} ${width}px ${view}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: colorMode })
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/')
        await expect(page.getByRole('heading', { name: '東京都 東京の天気' })).toBeVisible()
        if (view === 'detail') {
          await secondForecast(page).click()
          await expect(detailView(page)).toBeVisible()
        }
        // 読み込み中の色から戻る途中を測らないよう、色の変化が終わるのを待つ。
        await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
        const result = await page.evaluate(() => {
          const parseColor = (value: string) => {
            const match = value.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/)
            if (!match) { throw new Error(`色を読み取れません: ${value}`) }
            return { red: Number(match[1]), green: Number(match[2]), blue: Number(match[3]), alpha: match[4] === undefined ? 1 : Number(match[4]) }
          }
          const luminance = (color: { red: number, green: number, blue: number }) => {
            const linear = [color.red, color.green, color.blue].map((channel) => {
              const value = channel / 255
              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
            })
            const red = linear[0] ?? 0
            const green = linear[1] ?? 0
            const blue = linear[2] ?? 0
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue
          }
          const elements = [...document.querySelectorAll<HTMLElement>('body *')].filter((element) => {
            if (element.matches(':disabled')) { return false }
            const hasDirectText = [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()))
            const style = getComputedStyle(element)
            const rect = element.getBoundingClientRect()
            return hasDirectText && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0
          })
          const failures: string[] = []
          for (const element of elements) {
            const text = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent?.trim() ?? '').filter(Boolean).join(' ')
            const foreground = parseColor(getComputedStyle(element).color)
            let ancestor: HTMLElement | null = element
            let background = { red: 255, green: 255, blue: 255, alpha: 1 }
            while (ancestor) {
              const candidate = parseColor(getComputedStyle(ancestor).backgroundColor)
              if (candidate.alpha > 0) {
                background = candidate
                break
              }
              ancestor = ancestor.parentElement
            }
            const effectiveForeground = {
              red: foreground.red * foreground.alpha + background.red * (1 - foreground.alpha),
              green: foreground.green * foreground.alpha + background.green * (1 - foreground.alpha),
              blue: foreground.blue * foreground.alpha + background.blue * (1 - foreground.alpha)
            }
            const effectiveBackground = {
              red: background.red * background.alpha + 255 * (1 - background.alpha),
              green: background.green * background.alpha + 255 * (1 - background.alpha),
              blue: background.blue * background.alpha + 255 * (1 - background.alpha)
            }
            const first = luminance(effectiveForeground)
            const second = luminance(effectiveBackground)
            const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
            if (ratio < 4.5) { failures.push(`${JSON.stringify(text)}: ${ratio.toFixed(2)}:1`) }
          }
          return { overflow: document.documentElement.scrollWidth - window.innerWidth, count: elements.length, failures }
        })
        expect(result.overflow).toBeLessThanOrEqual(0)
        expect(result.count, '文字コントラストの確認対象が 10 個未満です').toBeGreaterThanOrEqual(10)
        expect(result.failures, `コントラストが 4.5 未満: ${result.failures.join(', ')}`).toEqual([])
      })
    }
  }
}

test('週間予報を気象庁のデータから表示する', async ({ page }) => {
  await page.goto('/?city=460040')
  const weekly = page.locator('.weekly')
  await expect(weekly.locator('tbody tr').first()).toBeVisible()
  // 奄美は鹿児島と同じファイルに入っているので、区域の選び方が正しいことも分かる。
  await expect(weekly.locator('.weekly-area')).toContainText('奄美')
  await expect(weekly.locator('.weekly-area')).toContainText('名瀬')
  expect(await weekly.locator('tbody tr').count()).toBeGreaterThanOrEqual(3)
  await expect(weekly.locator('tbody tr').nth(1)).toContainText('℃')
  await expect(weekly.locator('tbody tr').nth(1)).toContainText('%')
})
