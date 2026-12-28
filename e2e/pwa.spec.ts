import type { Route } from '@playwright/test'
import { expect, test } from './fixtures'

test('読み込み中表示は起動後に消える', async ({ page }) => {
  const stopScripts = (route: Route) => route.abort()
  await page.route('**/_nuxt/*.js*', stopScripts)
  await page.goto('/')
  await expect(page.getByText('天気予報を読み込んでいます…')).toBeVisible()
  await page.unroute('**/_nuxt/*.js*', stopScripts)
  await page.reload()
  await expect(page.getByText('天気予報を読み込んでいます…')).toHaveCount(0)
})

test('JavaScript 無効時は案内を表示し、読み込み中表示を隠す', async ({ browser, baseURL }) => {
  const noJavaScript = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await noJavaScript.goto('/')
  // Playwright の文字の照合は noscript の中を空とみなすので、textContent を読む。
  const guide = noJavaScript.locator('body > noscript')
  expect(await guide.textContent()).toBe('天気予報を見るには JavaScript を有効にしてください。')
  await expect(guide).toBeInViewport()
  await expect(noJavaScript.getByText('天気予報を読み込んでいます…')).toBeHidden()
  await noJavaScript.close()
})

test('manifest と各アイコンを正しい Content-Type で配信する', async ({ request }) => {
  const expected = [
    ['/manifest.webmanifest', 'application/manifest+json'],
    ['/icon.svg', 'image/svg+xml'],
    ['/icon-192.png', 'image/png'],
    ['/icon-512.png', 'image/png'],
    ['/apple-touch-icon.png', 'image/png']
  ] as const
  for (const [path, contentType] of expected) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain(contentType)
  }
})
