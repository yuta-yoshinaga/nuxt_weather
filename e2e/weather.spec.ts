import { expect, test } from './fixtures'

test('初期表示で東京の天気を取得する', async ({ page }) => {
  const apiRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/forecast')) {
      apiRequests.push(request.url())
    }
  })

  await page.goto('/')

  await expect(page.locator('select').nth(0)).toHaveValue('東京都')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
  await expect(page.getByText('130010の天気')).toBeVisible()
  await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
  await expect.poll(() => apiRequests.length).toBe(1)
})

test('都道府県を変えて大阪の天気を取得する', async ({ page }) => {
  await page.goto('/')
  await page.locator('select').nth(0).selectOption({ label: '大阪府' })

  await expect(page.locator('select').nth(1)).toHaveValue('')
  await expect(page.getByRole('button', { name: '取得' })).toBeDisabled()
  await page.locator('select').nth(1).selectOption('270000')
  await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page.getByText('270000の天気')).toBeVisible()
})

test('日付詳細を表示し、戻ると選択が残る', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '2026-12-27' }).click()

  await expect(page.getByText('2026-12-27')).toBeVisible()
  await expect(page.getByText('明日', { exact: true })).toBeVisible()
  await expect(page.getByText('晴れ').first()).toBeVisible()
  await expect(page.getByAltText('晴れ')).toHaveAttribute('src', 'https://example.test/sun.png')
  await page.getByRole('button', { name: '戻る' }).first().click()
  await expect(page.getByRole('button', { name: /^2026-12-/ })).toHaveCount(3)
  await expect(page.locator('select').nth(0)).toHaveValue('東京都')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
})

test('一覧の外部リンクと著作権画像を表示する', async ({ page }) => {
  await page.goto('/')

  const weatherLink = page.getByRole('link', { name: 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000' })
  await expect(weatherLink).toHaveAttribute('href', 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000')
  await expect(weatherLink).toHaveAttribute('target', '_blank')
  await expect(weatherLink).toHaveAttribute('rel', 'noopener')
  await expect(page.getByAltText('Weather')).toHaveAttribute('src', 'https://example.test/logo.png')
})

test('API エラーを表示して読み込み状態を終える', async ({ page }) => {
  await page.route('**/api/forecast*', route => route.fulfill({ status: 500, body: 'server error' }))
  await page.goto('/')

  await expect(page.locator('.message.is-danger')).toBeVisible()
  await expect(page.getByText('Loading...')).toHaveCount(0)
})
