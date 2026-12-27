import { defineConfig } from '@playwright/test'

const siteUrl = process.env.SITE_URL
if (!siteUrl) {
  throw new Error('SITE_URL を指定してください。例: SITE_URL=http://localhost:4391/ npm run e2e:site')
}

let parsedSiteUrl: URL
try {
  parsedSiteUrl = new URL(siteUrl)
} catch {
  throw new Error(`SITE_URL は http: または https: の URL を指定してください。例: SITE_URL=http://localhost:4391/ npm run e2e:site (現在: ${siteUrl})`)
}
if (parsedSiteUrl.protocol !== 'http:' && parsedSiteUrl.protocol !== 'https:') {
  throw new Error(`SITE_URL は http: または https: の URL を指定してください。例: SITE_URL=http://localhost:4391/ npm run e2e:site (現在: ${siteUrl})`)
}

export default defineConfig({
  testDir: './e2e-site',
  // 本物の API と回線に頼るので、一時的な遅れでは落とさない。
  retries: 1,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: parsedSiteUrl.toString(),
    browserName: 'chromium',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  }
})
