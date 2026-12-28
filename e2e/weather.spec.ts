import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { makeWeather } from '../test/fixtures/weather'

const detailView = (page: Page) => page.locator('[data-view="detail"]')
// 届いた天気の発表元で、その地域の取得が終わり画面に出たことを確かめる。
const loadedWeather = (page: Page, city: string) => page.getByText(`${city}の気象台`)
const forecastButton = (page: Page, date: string) => page.locator(`[data-forecast-date="${date}"]`)
const returnFromHiddenTab = (page: Page, hidden: boolean) => page.evaluate((isHidden) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: isHidden ? 'hidden' : 'visible' })
  document.dispatchEvent(new Event('visibilitychange'))
}, hidden)

test('1時間以上後に表示へ戻ると1回だけ再取得し、すぐなら再取得しない', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T00:00:00Z') })
  let requests = 0
  page.on('request', (request) => { if (request.url().includes('/api/forecast')) { requests += 1 } })
  await page.goto('/')
  await expect.poll(() => requests).toBe(1)
  await returnFromHiddenTab(page, true)
  await returnFromHiddenTab(page, false)
  await page.waitForTimeout(200)
  expect(requests).toBe(1)
  await page.clock.fastForward(60 * 60 * 1000)
  await returnFromHiddenTab(page, true)
  await returnFromHiddenTab(page, false)
  await expect.poll(() => requests).toBe(2)
  await expect(page.locator('[aria-busy="false"]')).toBeVisible()
  await returnFromHiddenTab(page, false)
  await page.waitForTimeout(200)
  expect(requests).toBe(2)
})

test('復帰時の再取得に失敗しても天気と詳細の日付を保つ', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T00:00:00Z') })
  let requests = 0
  let fail = false
  await page.route('**/api/forecast*', (route) => {
    requests += 1
    return fail
      ? route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
      : route.fallback()
  })
  await page.goto('/')
  await expect.poll(() => requests).toBe(1)
  await forecastButton(page, '2026-12-27').click()
  await expect(detailView(page)).toBeVisible()
  fail = true
  await page.clock.fastForward(60 * 60 * 1000)
  await returnFromHiddenTab(page, true)
  await returnFromHiddenTab(page, false)
  await expect.poll(() => requests).toBe(2)
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(detailView(page)).toBeVisible()
  await expect(page).toHaveURL(/date=2026-12-27/)
  await expect(detailView(page).locator('h1')).toContainText('東京都 東京の天気')
  await expect(detailView(page).locator('.summary-weather')).toContainText('晴れ')
})

test('自動更新失敗の再試行は表示地域を保ち、選択欄を変更しない', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T00:00:00Z') })
  let requests = 0
  await page.route('**/api/forecast*', (route) => {
    requests += 1
    return requests === 2
      ? route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
      : route.fallback()
  })
  await page.goto('/')
  await expect.poll(() => requests).toBe(1)
  await expect(loadedWeather(page, '130010')).toBeVisible()
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.clock.fastForward(60 * 60 * 1000)
  await returnFromHiddenTab(page, true)
  await returnFromHiddenTab(page, false)
  await expect.poll(() => requests).toBe(2)
  await expect(page.getByRole('alert')).toBeVisible()

  await page.locator('[data-retry]').click()
  await expect.poll(() => requests).toBe(3)
  await expect(loadedWeather(page, '130010')).toBeVisible()
  await expect(page.locator('select').nth(0)).toHaveValue('香川県')
  await expect(page.locator('select').nth(1)).toHaveValue('370000')
})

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
  await expect(loadedWeather(page, '130010')).toBeVisible()
  await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
  await expect.poll(() => apiRequests.length).toBe(1)
})

test.describe('現在地から地域を選ぶ', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 34.35, longitude: 134.05 } })

  test('高松を選び、取得ボタンを押すまで API を呼ばない', async ({ page }) => {
    const apiRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/forecast')) { apiRequests.push(request.url()) }
    })
    await page.goto('/')
    await expect.poll(() => apiRequests.length).toBe(1)
    const initialRequestCount = apiRequests.length
    await page.getByRole('button', { name: '現在地から選ぶ' }).click()
    await expect(page.locator('select').nth(0)).toHaveValue('香川県')
    await expect(page.locator('select').nth(1)).toHaveValue('370000')
    await expect(page.getByText('現在地に近い「香川県 高松」を選びました。「取得」を押すと天気を表示します。')).toBeVisible()
    expect(apiRequests).toHaveLength(initialRequestCount)
    await page.getByRole('button', { name: '取得', exact: true }).click()
    await expect(page).toHaveURL(/\?city=370000$/)
    await expect.poll(() => apiRequests.length).toBe(initialRequestCount + 1)
  })

  test('読み込み時は位置情報を問い合わせない', async ({ page }) => {
    await page.addInitScript(() => {
      const original = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation)
      window.sessionStorage.setItem('geo-count', '0')
      Object.defineProperty(navigator.geolocation, 'getCurrentPosition', {
        configurable: true,
        value: (...args: Parameters<Geolocation['getCurrentPosition']>) => {
          window.sessionStorage.setItem('geo-count', String(Number(window.sessionStorage.getItem('geo-count')) + 1))
          original(...args)
        }
      })
    })
    await page.goto('/')
    await expect(page.locator('select').nth(1)).toHaveValue('130010')
    expect(await page.evaluate(() => sessionStorage.getItem('geo-count'))).toBe('0')
  })
})

test('位置情報を許可していないときは拒否メッセージを表示し、東京のままにする', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '現在地から選ぶ' }).click()
  await expect(page.getByRole('alert')).toHaveText('位置情報の利用が許可されていません。都道府県と地域を選んでください。')
  await expect(page.locator('select').nth(0)).toHaveValue('東京都')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
})

test('375px幅で取得と現在地ボタンを同じ行に表示する', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  const fetchRect = await page.getByRole('button', { name: '取得', exact: true }).boundingBox()
  const locationRect = await page.getByRole('button', { name: '現在地から選ぶ' }).boundingBox()
  if (!fetchRect || !locationRect) { throw new Error('ボタンの位置を取得できませんでした。') }
  expect(fetchRect.y).toBe(locationRect.y)
  expect(locationRect.x + locationRect.width).toBeLessThanOrEqual(375)
})

for (const width of [375, 1100]) {
  test(`幅 ${width}px で一覧も詳細も横にはみ出さない`, async ({ page }) => {
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    const boxOverflow = () => page.locator('.box, .box a').evaluateAll(elements =>
      Math.max(...elements.map(element => element.getBoundingClientRect().right - window.innerWidth)))
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    // 天気が出る前に測ると、はみ出す要素がまだ無く、必ず通ってしまう。
    await expect(page.getByRole('link', { name: /area_code=130000/ })).toBeVisible()
    expect(await overflow()).toBeLessThanOrEqual(0)
    expect(await boxOverflow()).toBeLessThanOrEqual(0)

    await forecastButton(page, '2026-12-26').click()
    await expect(detailView(page)).toBeVisible()
    expect(await overflow()).toBeLessThanOrEqual(0)
    expect(await boxOverflow()).toBeLessThanOrEqual(0)
  })
}

test('都道府県を変えて大阪の天気を取得する', async ({ page }) => {
  await page.goto('/')
  await page.locator('select').nth(0).selectOption({ label: '大阪府' })

  await expect(page.locator('select').nth(1)).toHaveValue('')
  await expect(page.getByRole('button', { name: '取得' })).toBeDisabled()
  await page.locator('select').nth(1).selectOption('270000')
  await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
  await page.getByRole('button', { name: '取得' }).click()
  await expect(loadedWeather(page, '270000')).toBeVisible()
})

test('取得した高松を URL と保存値に反映し、再読込後も表示する', async ({ page }) => {
  await page.goto('/')
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page).toHaveURL(/\?city=370000$/)
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await page.reload()
  await expect(page.locator('select').nth(0)).toHaveValue('香川県')
  await expect(page.locator('select').nth(1)).toHaveValue('370000')
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await forecastButton(page, '2026-12-27').click()
  await expect(page).toHaveURL(/\?city=370000&date=2026-12-27$/)
  await page.reload()
  await expect(page).toHaveURL(/\?city=370000&date=2026-12-27$/)
  await expect(detailView(page)).toBeVisible()
})

test('取得した地域を覚え、city の無い URL で開き直しても表示する', async ({ page }) => {
  await page.goto('/')
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await page.goto('/')
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect(page.locator('select').nth(0)).toHaveValue('香川県')
  await expect(page.locator('select').nth(1)).toHaveValue('370000')
})

test('詳細の取得失敗は詳細に留まり、手動再試行後も同じ日付を表示する', async ({ page }) => {
  await page.goto('/')
  await expect(loadedWeather(page, '130010')).toBeVisible()
  let requests = 0
  let failing = true
  await page.route('**/api/forecast*', (route) => {
    requests += 1
    if (failing) { return route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '' }) }
    return route.fallback()
  })
  await page.getByRole('button', { name: '取得', exact: true }).click()
  await forecastButton(page, '2026-12-27').click()
  await expect(detailView(page)).toBeVisible()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('[data-retry]')).toBeVisible()
  const requestsAfterFailure = requests
  await page.waitForTimeout(100)
  expect(requests).toBe(requestsAfterFailure)
  failing = false
  await page.locator('[data-retry]').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(detailView(page)).toBeVisible()
  await expect(page).toHaveURL(/date=2026-12-27/)
  expect(requests).toBe(requestsAfterFailure + 1)
})

test('別の地域を取得した後に履歴を進めても、前の地域の詳細を出さない', async ({ page }) => {
  await page.goto('/')
  await forecastButton(page, '2026-12-27').click()
  await expect(detailView(page)).toBeVisible()
  await page.goBack()
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page).toHaveURL(/\?city=370000$/)
  await page.evaluate(() => {
    window.addEventListener('popstate', () => document.body.setAttribute('data-popped', 'true'), { once: true })
  })
  await page.goForward()
  await expect(page.locator('body')).toHaveAttribute('data-popped', 'true')
  await expect(page).toHaveURL(/\?city=370000$/)
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect(detailView(page)).toHaveCount(0)
})

test('共有された高松の詳細を一度の取得で表示し、保存はしない', async ({ page }) => {
  const apiRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/forecast')) { apiRequests.push(request.url()) }
  })
  await page.goto('/?city=370000&date=2026-12-27')
  await expect(detailView(page)).toBeVisible()
  await expect(page).toHaveURL(/\?city=370000&date=2026-12-27$/)
  await expect.poll(() => apiRequests.length).toBe(1)
  expect(apiRequests.map(url => new URL(url).searchParams.get('city'))).toEqual(['370000'])
  await page.goto('/')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
  await expect(loadedWeather(page, '130010')).toBeVisible()
})

for (const query of ['city=999999', 'city=a&city=b']) {
  test(`無効な地域 ${query} は東京にフォールバックし、API に送らない`, async ({ page }) => {
    const requestedCities: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/forecast')) {
        requestedCities.push(new URL(request.url()).searchParams.get('city') ?? '')
      }
    })
    await page.goto(`/?${query}`)
    await expect(page.locator('select').nth(1)).toHaveValue('130010')
    await expect(loadedWeather(page, '130010')).toBeVisible()
    expect(requestedCities).toEqual(['130010'])
    await expect(page).toHaveURL(/\?city=130010$/)
  })
}

test('不正な保存地域は東京にフォールバックする', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('nuxt-weather:city', '999999'))
  await page.goto('/')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
  await expect(loadedWeather(page, '130010')).toBeVisible()
})

test('共有 URL の取得失敗で date を消し、その後の成功でも詳細に移動しない', async ({ page }) => {
  let shouldFail = true
  let requests = 0
  await page.route('**/api/forecast*', (route) => {
    requests += 1
    return shouldFail
      ? route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
      : route.fallback()
  })
  await page.goto('/?city=370000&date=2026-12-27')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\?city=370000$/)
  expect(requests).toBe(1)
  shouldFail = false
  await page.getByRole('button', { name: '取得' }).click()
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect(detailView(page)).toHaveCount(0)
  await expect(page).toHaveURL(/\?city=370000$/)
})

test('取得成功時の city 補正は履歴を増やさない', async ({ page }) => {
  await page.goto('/')
  await expect(loadedWeather(page, '130010')).toBeVisible()
  const historyLength = await page.evaluate(() => history.length)
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page).toHaveURL(/\?city=370000$/)
  expect(await page.evaluate(() => history.length)).toBe(historyLength)
})

test('高松の取得中に東京の日付を押しても完了後は高松の一覧に戻す', async ({ page }) => {
  await page.goto('/')
  await expect(loadedWeather(page, '130010')).toBeVisible()
  let release: () => void = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/forecast*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('city') === '370000') {
      await held
    }
    return route.fallback()
  })
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page.getByText('天気を取得しています…')).toBeVisible()
  await forecastButton(page, '2026-12-27').click()
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-27$/)
  release()
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect(page).toHaveURL(/\?city=370000$/)
  await expect(detailView(page)).toHaveCount(0)
})

test('日付詳細を表示し、戻ると選択が残る', async ({ page }) => {
  await page.goto('/')
  await forecastButton(page, '2026-12-27').click()

  await expect(page.getByRole('heading', { level: 2, name: '明日 12月27日(日)' })).toBeVisible()
  await expect(page.getByText('晴れ').first()).toBeVisible()
  await expect(detailView(page).locator('img')).toHaveAttribute('src', 'https://example.test/sun.png')
  await page.getByRole('button', { name: '戻る' }).first().click()
  await expect(page.locator('.summary [data-forecast-date]')).toHaveCount(3)
  await expect(page.locator('select').nth(0)).toHaveValue('東京都')
  await expect(page.locator('select').nth(1)).toHaveValue('130010')
})

test('幅 375px の詳細で詳しい天気まで画面内に収まる', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  await forecastButton(page, '2026-12-27').click()
  const factsHeading = page.getByRole('heading', { level: 2, name: 'くわしい天気' })
  await expect(factsHeading).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(1100)
})

test('画面切替後に見出しと直前の日付の詳細ボタンへフォーカスする', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
  await forecastButton(page, '2026-12-27').click()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await page.getByRole('button', { name: '戻る' }).first().click()
  await expect(page.getByRole('button', { name: '12月27日(日)の詳細' })).toBeFocused()
  await page.goto('/')
  await forecastButton(page, '2026-12-26').click()
  // 履歴に詳細が積まれる前に戻ると、前のページの読み直しになる。
  await expect(page.getByRole('heading', { level: 1, name: '東京都 東京の天気' })).toBeFocused()
  await page.goBack()
  await expect(page.getByRole('button', { name: '12月26日(土)の詳細' })).toBeFocused()
  await expect(page.locator('label:not([for])')).toHaveCount(0)
  await page.getByRole('button', { name: '12月27日(日)の詳細' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: '戻る' }).first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: '12月27日(日)の詳細' })).toBeFocused()
})

test('初期表示と共有された詳細 URL は body にフォーカスを残す', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
  await page.goto('/?city=370000&date=2026-12-27')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
  await expect(page.locator('label:not([for])')).toHaveCount(0)
})

test('日付だけの URL で一覧になった後も、最初に開いた詳細の見出しへフォーカスする', async ({ page }) => {
  await page.goto('/?date=2026-12-27')
  await expect(page).toHaveURL(/\?city=130010$/)
  await page.getByRole('button', { name: '12月27日(日)の詳細' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '東京都 東京の天気' })).toBeFocused()
})

test('履歴の戻ると進むで日付詳細を移動し、天気を再取得しない', async ({ page }) => {
  const apiRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/forecast')) {
      apiRequests.push(request.url())
    }
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得' }).click()
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect.poll(() => apiRequests.length).toBe(2)

  await forecastButton(page, '2026-12-27').click()
  await expect(page).toHaveURL(/\?city=370000&date=2026-12-27$/)
  await expect(detailView(page)).toBeVisible()
  await page.goBack()
  await expect(forecastButton(page, '2026-12-27')).toBeVisible()
  await expect(page).not.toHaveURL(/date=/)
  await expect(page.locator('select').nth(0)).toHaveValue('香川県')
  await expect(page.locator('select').nth(1)).toHaveValue('370000')
  await expect.poll(() => apiRequests.length).toBe(2)
  await page.goForward()
  await expect(page).toHaveURL(/\?city=370000&date=2026-12-27$/)
  await expect(detailView(page)).toBeVisible()
  await expect.poll(() => apiRequests.length).toBe(2)
})

test('詳細の戻るボタンは一覧へ戻し、ブラウザの戻るで詳細に戻れる', async ({ page }) => {
  await page.goto('/')
  await forecastButton(page, '2026-12-27').click()
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-27$/)
  await page.getByRole('button', { name: '戻る' }).first().click()
  await expect(forecastButton(page, '2026-12-27')).toBeVisible()
  await expect(page).not.toHaveURL(/date=/)
  await page.goBack()
  await expect(detailView(page)).toBeVisible()
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-27$/)
})

test('別の地域の取得中に開いた詳細で失敗しても前の地域を保ち、再試行で新しい地域の一覧になる', async ({ page }) => {
  await page.goto('/')
  await expect(loadedWeather(page, '130010')).toBeVisible()
  let failing = true
  let release = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/forecast*', async (route) => {
    if (!failing) { return route.fallback() }
    await held
    return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
  })
  await page.locator('select').nth(0).selectOption({ label: '香川県' })
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得', exact: true }).click()
  await forecastButton(page, '2026-12-27').click()
  await expect(detailView(page)).toBeVisible()
  release()

  await expect(page.getByRole('alert')).toHaveCount(1)
  await expect(page.locator('[data-kept-weather]')).toContainText('東京都 東京')
  await expect(detailView(page)).toBeVisible()
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-27$/)

  failing = false
  await page.locator('[data-retry]').click()
  await expect(loadedWeather(page, '370000')).toBeVisible()
  await expect(detailView(page)).toHaveCount(0)
  await expect(page).toHaveURL(/\?city=370000$/)
})

test('API の 200 エラー応答は空の天気として扱いエラーを表示する', async ({ page }) => {
  await page.route('**/api/forecast*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ error: 'failed' }) }))
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.summary')).toHaveCount(0)
  await expect(page.locator('[data-retry]')).toBeVisible()
})

test('応答しない API は 15 秒後にエラーになり再取得できる', async ({ page }) => {
  await page.clock.install()
  await page.route('**/api/forecast*', () => new Promise(() => {}))
  await page.goto('/')
  await expect(page.getByText('天気を取得しています…')).toBeVisible()
  await page.clock.fastForward(15_000)
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: '取得', exact: true })).toBeEnabled()
})

test('375px幅で取得エラーが横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.route('**/api/forecast*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ error: 'failed' }) }))
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

for (const query of ['date=2026-12-27', 'date=abc', 'date=a&date=b']) {
  test(`無効または未取得の日付 ${query} は URL から消して一覧を保つ`, async ({ page }) => {
    await page.goto(`/?${query}`)
    await expect(page.getByRole('button', { name: '取得' })).toBeEnabled()
    await expect(page).not.toHaveURL(/date=/)
    await expect(page.locator('.summary [data-forecast-date]')).toHaveCount(3)
    await expect(loadedWeather(page, '130010')).toBeVisible()
    await expect(page.locator('.summary [data-forecast-date]')).toHaveCount(3)
  })
}

test('幅 375px で一覧の高さを抑え、横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  await expect(loadedWeather(page, '130010')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(3400)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('概況に切れ目のない長い文字があっても横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.route('**/api/forecast*', route => route.fulfill({
    status: 200,
    headers: { 'access-control-allow-origin': '*' },
    contentType: 'application/json',
    body: JSON.stringify(makeWeather({ description: { publicTime: '', publicTimeFormatted: '', headlineText: '', bodyText: '', text: `https://example.test/${'a'.repeat(200)}` } }))
  }))
  await page.goto('/')
  await expect(page.locator('.overview')).toContainText('https://example.test/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('一覧の外部リンクと著作権画像を表示する', async ({ page }) => {
  await page.goto('/')

  const weatherLink = page.getByRole('link', { name: 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000' })
  await expect(weatherLink).toHaveAttribute('href', 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000')
  await expect(weatherLink).toHaveAttribute('target', '_blank')
  await expect(weatherLink).toHaveAttribute('rel', 'noopener')
  await expect(page.getByAltText('Weather')).toHaveAttribute('src', 'https://example.test/logo.png')
})

test('取得に失敗すると案内を 1 回だけ表示し、成功すると消える', async ({ page }) => {
  // $fetch は 500 を受けると 1 回再試行するので、回数ではなく切り替えで失敗させる。
  let failing = true
  await page.route('**/api/forecast*', route => failing
    ? route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: 'server error' })
    : route.fallback())
  await page.goto('/')

  await expect(page.getByRole('alert')).toHaveCount(1)
  await expect(page.getByText('天気を取得できませんでした。時間をおいて、もう一度お試しください。')).toHaveCount(1)
  await expect(page.getByText(/tsukumijima|\[GET\]|500/)).toHaveCount(0)
  await expect(page.getByText('天気を取得しています…')).toHaveCount(0)

  failing = false
  await page.getByRole('button', { name: '取得' }).click()
  await expect(loadedWeather(page, '130010')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('概況文の段落を改行し先頭に空行を出さない', async ({ page }) => {
  await page.goto('/')
  const text = await page.getByText(/1段落目です/).innerText()
  expect(text).toContain('\n')
  expect(text.startsWith('\n')).toBe(false)
  await expect(page.getByText(/1段落目です/)).toHaveCSS('white-space', 'pre-line')
})

test('ページ属性と選択欄の名前を設定する', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  await expect(page).toHaveTitle('東京都 東京の天気')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', '都道府県と地域を選んで天気予報を確認できます。')
  await expect(page.getByLabel('都道府県', { exact: true })).toBeVisible()
  await expect(page.getByLabel('地域', { exact: true })).toBeVisible()
})

test('詳細の日付を移動し、戻る一回で一覧に戻る', async ({ page }) => {
  await page.goto('/')
  await forecastButton(page, '2026-12-27').click()
  await expect(detailView(page)).toBeVisible()
  await page.getByRole('button', { name: '前の日 12月26日(土)' }).click()
  await expect(page).toHaveURL(/date=2026-12-26$/)
  await expect(page.locator('[data-day="prev"]')).toHaveCount(0)
  await expect(page.locator('[data-day="next"]')).toBeVisible()
  await expect(page.locator('[data-view="detail"] section:first-of-type h2')).toBeFocused()
  await page.getByRole('button', { name: '次の日 12月27日(日)' }).click()
  await page.getByRole('button', { name: '次の日 12月28日(月)' }).click()
  await expect(page.locator('[data-day="next"]')).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('.summary')).toBeVisible()
  await expect(forecastButton(page, '2026-12-28')).toBeFocused()
})

test('320px と 375px で日付ナビと共有行が収まり、端の日も列位置を保つ', async ({ page }) => {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expect(page.locator('.summary')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.locator('.summary .issue-row [data-share]')).toBeVisible()
    const positions: number[] = []
    for (const date of ['2026-12-27', '2026-12-26', '2026-12-28']) {
      await page.goto(`/?city=130010&date=${date}`)
      await expect(page.locator('[data-view="detail"]')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await expect(page.locator('.issue-row [data-share]')).toBeVisible()
      const nav = page.locator('.date-navigation')
      const prev = nav.locator('[data-day="prev"]')
      const next = nav.locator('[data-day="next"]')
      if (date === '2026-12-27') {
        const [left, right] = await Promise.all([prev.boundingBox(), next.boundingBox()])
        expect(left).not.toBeNull()
        expect(right).not.toBeNull()
        expect(Math.abs((left?.width ?? 0) - (right?.width ?? 0))).toBeLessThanOrEqual(1)
        positions.push(left?.x ?? -1, right?.x ?? -1)
      } else {
        const remaining = date === '2026-12-26' ? next : prev
        const box = await remaining.boundingBox()
        expect(box?.x).toBe(date === '2026-12-26' ? positions[1] : positions[0])
      }
    }
  }
})

test('320px で共有コピー失敗の案内が横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  await page.locator('[data-share]').click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('共有 URL とタイトルを地域・日付に合わせる', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('東京都 東京の天気')
  await page.locator('[data-forecast-date="2026-12-27"]').click()
  await expect(page).toHaveTitle('12月27日(日) 東京都 東京の天気')
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }))
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (value: string) => { sessionStorage.setItem('copied-url', value); return Promise.resolve() } } }))
  await page.locator('[data-share]').click()
  await expect(page.locator('.share-control [role="status"]')).toHaveText('URL をコピーしました。')
  const copied = await page.evaluate(() => sessionStorage.getItem('copied-url'))
  expect(copied).toContain('city=130010')
  expect(copied).toContain('date=2026-12-27')
  await page.goto('about:blank')
  await page.goto(copied ?? '/')
  await expect(detailView(page).locator('h1')).toContainText('東京都 東京')
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-27$/)
  await page.getByRole('button', { name: '戻る' }).click()
  await expect(page.locator('.summary')).toBeVisible()
  await page.route('**/api/forecast*', route => route.fulfill({
    status: 200,
    headers: { 'access-control-allow-origin': '*' },
    contentType: 'application/json',
    body: JSON.stringify(makeWeather({ location: { ...makeWeather().location, prefecture: '香川県', city: '高松' } }))
  }))
  await page.locator('select').nth(0).selectOption('香川県')
  await page.locator('select').nth(1).selectOption('370000')
  await page.getByRole('button', { name: '取得', exact: true }).click()
  await expect(page).toHaveTitle('香川県 高松の天気')
})

test('375px幅で要約が見え、詳細から地域名を確認できる', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  const heading = page.getByRole('heading', { name: '東京都 東京の天気' })
  await expect(heading).toBeVisible()
  const fetchButton = page.getByRole('button', { name: '取得' })
  const headingTop = await heading.evaluate(element => element.getBoundingClientRect().top)
  const fetchButtonBottom = await fetchButton.evaluate(element => element.getBoundingClientRect().bottom)
  expect(headingTop - fetchButtonBottom).toBeGreaterThanOrEqual(8)
  const firstDay = page.locator('.summary .box').first()
  await expect(firstDay).toContainText('今日 12月26日(土)')
  const headingBottom = await heading.evaluate(element => element.getBoundingClientRect().bottom)
  const firstDayBottom = await firstDay.evaluate(element => element.getBoundingClientRect().bottom)
  expect(headingBottom).toBeLessThanOrEqual(800)
  expect(firstDayBottom).toBeLessThanOrEqual(800)
  await firstDay.getByRole('button', { name: '12月26日(土)の詳細' }).click()
  await expect(page).toHaveURL(/\?city=130010&date=2026-12-26$/)
  await expect(page.getByRole('heading', { level: 1, name: '東京都 東京の天気' })).toBeVisible()
})

test('再取得中は前の天気を残し、読み込み状態を伝える', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.summary .box').first()).toContainText('晴れ')
  let release = () => {}
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/forecast*', async (route) => {
    await held
    return route.fallback()
  })
  await page.getByRole('button', { name: '取得' }).click()
  await expect(page.getByText('天気を取得しています…', { exact: true })).toBeVisible()
  await expect(page.locator('[aria-busy="true"] .summary .box').first()).toContainText('晴れ')
  await expect(page.locator('[aria-busy="true"]')).toHaveClass(/is-stale/)
  release()
  await expect(page.getByText('天気を取得しています…', { exact: true })).toHaveCount(0)
  await expect(page.locator('[aria-busy="false"]')).toBeVisible()
})

test.describe('America/Los_Angeles の日付表示', () => {
  test.use({ timezoneId: 'America/Los_Angeles' })

  test('日付の曜日をUTC基準で表示する', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.summary')).toContainText('明日 12月27日(日)')
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`OS の設定が ${colorScheme} のとき`, () => {
    test.use({ colorScheme })

    test('背景と画像の下地を設定に合わせる', async ({ page }) => {
      await page.goto('/')
      const icon = page.locator('.summary img').first()
      await expect(icon).toBeVisible()
      const isDark = colorScheme === 'dark'
      await expect(page.locator('html')).toHaveCSS('background-color', isDark ? 'rgb(20, 22, 26)' : 'rgb(255, 255, 255)')
      await expect(page.locator('html')).toHaveCSS('color-scheme', 'light dark')
      await expect(icon).toHaveCSS('background-color', isDark ? 'rgb(255, 255, 255)' : 'rgba(0, 0, 0, 0)')
      await expect(page.getByAltText('Weather')).toHaveCSS('background-color', isDark ? 'rgb(255, 255, 255)' : 'rgba(0, 0, 0, 0)')
    })
  })
}

test.describe('登録した地域', () => {
  test.use({ viewport: { width: 375, height: 800 } })

  test('登録した地域に切り替え、再読込後も残り、解除できる', async ({ page }) => {
    const apiRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/forecast')) { apiRequests.push(request.url()) }
    })
    const rows = page.locator('.favorites li')
    await page.goto('/')
    await page.getByRole('button', { name: '東京都 東京を登録' }).click()
    await expect(rows).toHaveCount(1)
    await page.locator('select').nth(0).selectOption('香川県')
    await page.locator('select').nth(1).selectOption('370000')
    await page.getByRole('button', { name: '取得', exact: true }).click()
    await page.getByRole('button', { name: '香川県 高松を登録' }).click()
    await expect(rows).toHaveCount(2)

    await page.getByRole('button', { name: '東京都 東京', exact: true }).click()
    await expect(page).toHaveURL(/\?city=130010$/)
    await expect(loadedWeather(page, '130010')).toBeVisible()
    await expect(page.locator('select').nth(1)).toHaveValue('130010')
    const heading = page.locator('.summary h2')
    await expect(heading).toBeFocused()
    await expect(heading).toBeInViewport()

    const beforeReload = apiRequests.length
    await page.reload()
    await expect(rows).toHaveCount(2)
    await expect(loadedWeather(page, '130010')).toBeVisible()
    expect(apiRequests).toHaveLength(beforeReload + 1)

    await page.getByRole('button', { name: '香川県 高松の登録を解除' }).click()
    await expect(rows).toHaveCount(1)
    await page.reload()
    await expect(rows).toHaveText([/東京都 東京/])
  })

  test('取得中は切り替えボタンを押せない', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '東京都 東京を登録' }).click()
    const switchButton = page.getByRole('button', { name: '東京都 東京', exact: true })
    await expect(switchButton).toBeEnabled()
    let release = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    await page.route('**/api/forecast*', async (route) => {
      await held
      await route.fallback()
    })
    await switchButton.click()
    await expect(switchButton).toBeDisabled()
    release()
    await expect(switchButton).toBeEnabled()
  })

  test('切り替えに失敗しても登録した地域が残り、同じボタンで再試行できる', async ({ page }) => {
    let failing = false
    await page.route('**/api/forecast*', route => route.request().url().includes('city=370000') && failing
      ? route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: 'not found' })
      : route.fallback())
    await page.goto('/')
    await page.getByRole('button', { name: '東京都 東京を登録' }).click()
    await page.locator('select').nth(0).selectOption('香川県')
    await page.locator('select').nth(1).selectOption('370000')
    await page.getByRole('button', { name: '取得', exact: true }).click()
    await page.getByRole('button', { name: '香川県 高松を登録' }).click()
    const switchButton = page.getByRole('button', { name: '香川県 高松', exact: true })

    failing = true
    await switchButton.click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.locator('.favorites li')).toHaveCount(2)
    await expect(switchButton).toBeFocused()

    failing = false
    await switchButton.click()
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page).toHaveURL(/\?city=370000$/)
    await expect(page.locator('.summary h2')).toBeFocused()
  })

  for (const saved of ['{', '["999999"]']) {
    test(`壊れた保存値 ${saved} でも一覧を表示する`, async ({ page }) => {
      await page.addInitScript(value => localStorage.setItem('nuxt-weather:favorites', value), saved)
      await page.goto('/')
      await expect(loadedWeather(page, '130010')).toBeVisible()
      await expect(page.getByText('登録すると、ここから地域を切り替えられます。')).toBeVisible()
      await expect(page.locator('.favorites li')).toHaveCount(0)
    })
  }

  test('10 件登録しても幅 375px ではみ出さず、それ以上は登録できない', async ({ page }) => {
    const ids = ['011000', '012010', '012020', '013010', '020010', '030010', '040010', '050010', '060010', '460040']
    await page.addInitScript(value => localStorage.setItem('nuxt-weather:favorites', value), JSON.stringify(ids))
    await page.goto('/')
    await expect(page.locator('.favorites li')).toHaveCount(10)
    await expect(page.getByRole('button', { name: '東京都 東京を登録' })).toBeDisabled()
    await expect(page.getByText('登録できるのは 10 件までです。')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${colorScheme} で要約との間を空け、表示中の地域を見分けられる`, async ({ page }) => {
      await page.emulateMedia({ colorScheme })
      await page.addInitScript(() => localStorage.setItem('nuxt-weather:favorites', '["130010","370000"]'))
      await page.goto('/')
      const current = page.getByRole('button', { name: '東京都 東京', exact: true })
      const other = page.getByRole('button', { name: '香川県 高松', exact: true })
      await expect(current).toHaveAttribute('aria-current', 'true')
      await expect(current).toHaveCSS('border-top-width', '2px')
      await expect(current).toHaveCSS('font-weight', '700')
      await expect(other).toHaveCSS('border-top-width', '1px')
      await expect(other).not.toHaveCSS('font-weight', '700')

      const card = await page.locator('.summary .box').last().boundingBox()
      const heading = await page.locator('.favorites h2').boundingBox()
      if (!card || !heading) { throw new Error('要約か見出しの位置を取得できませんでした。') }
      expect(heading.y - (card.y + card.height)).toBeGreaterThanOrEqual(16)
    })
  }
})

test.describe('押しやすさと要約の並び', () => {
  test('幅 375px で一覧と詳細のボタンと選択欄が高さ 44px 以上ある', async ({ page }) => {
    const lowControls = () => page.locator('button, select').evaluateAll(elements => elements
      .map(element => ({ name: element.textContent?.trim().slice(0, 20), height: element.getBoundingClientRect().height }))
      .filter(({ height }) => height < 44))
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/')
    await expect(loadedWeather(page, '130010')).toBeVisible()
    expect(await lowControls()).toEqual([])
    await forecastButton(page, '2026-12-27').click()
    await expect(page.getByRole('button', { name: '戻る' }).first()).toBeVisible()
    expect(await lowControls()).toEqual([])
  })

  test('幅 375px で都道府県と地域、降水確率の 4 つの時間帯がそれぞれ横に並ぶ', async ({ page }) => {
    const tops = (selector: string) => page.locator(selector).evaluateAll(elements => elements
      .map(element => Math.round(element.getBoundingClientRect().top)))
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/')
    await expect(page.locator('.summary .box').first()).toBeVisible()
    expect(new Set(await tops('select')).size).toBe(1)
    const periods = await tops('.summary .box:first-child li')
    expect(periods.length).toBeGreaterThanOrEqual(4)
    expect(new Set(periods.slice(0, 4)).size).toBe(1)
  })

  test('幅 1100px で取得ボタンと選択欄の高さがそろう', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.goto('/')
    const select = await page.locator('#pref-select').boundingBox()
    const button = await page.getByRole('button', { name: '取得', exact: true }).boundingBox()
    if (!select || !button) { throw new Error('選択欄か取得ボタンの位置を取得できませんでした。') }
    expect(Math.abs(select.y - button.y)).toBeLessThanOrEqual(1)
  })
})
