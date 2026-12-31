import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const loadBuildId = async () => {
  vi.resetModules()
  const { default: config } = await import('../nuxt.config')
  return (config as { buildId?: string }).buildId
}

describe('nuxt.config の buildId', () => {
  beforeEach(() => {
    vi.stubGlobal('defineNuxtConfig', (config: unknown) => config)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  const cloudflare = 'a573a5ef03da1e8f6e0a088a062fa2356671a660'
  const render = '4573a5ef03da1e8f6e0a088a062fa2356671a660'

  it.each([
    { name: 'Cloudflare だけ', workers: cloudflare, renderCommit: undefined, expected: cloudflare },
    { name: 'Render だけ', workers: undefined, renderCommit: render, expected: render },
    { name: 'Cloudflare が空文字', workers: '', renderCommit: render, expected: render },
    { name: '両方あれば Cloudflare', workers: cloudflare, renderCommit: render, expected: cloudflare },
    { name: 'どちらも無ければ Nuxt の既定', workers: undefined, renderCommit: undefined, expected: undefined },
    { name: 'どちらも空文字なら Nuxt の既定', workers: '', renderCommit: '', expected: undefined }
  ])('$name', async ({ workers, renderCommit, expected }) => {
    vi.stubEnv('WORKERS_CI_COMMIT_SHA', workers)
    vi.stubEnv('RENDER_GIT_COMMIT', renderCommit)
    expect(await loadBuildId()).toBe(expected)
  })
})

describe('nuxt.config の nitro', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  it('Cloudflare のビルド環境でも静的出力に固定する', async () => {
    vi.resetModules()
    vi.stubGlobal('defineNuxtConfig', (config: unknown) => config)
    const { default: config } = await import('../nuxt.config')
    expect((config as { nitro?: { preset?: string } }).nitro?.preset).toBe('static')
  })
})

describe('ホーム画面用の設定', () => {
  it('SPA ローディング画面は暗色背景を使い、JavaScript 無効時に隠れる', async () => {
    const template = await readFile(resolve('spa-loading-template.html'), 'utf8')
    expect(template).toMatch(/^<noscript><style>[^<]*#__nuxt-loader { display: none }/)
    expect(template).toContain('background: #14161a')
  })

  it('manifest が必要なアイコンを公開ファイルから参照し、PNG の寸法が宣言と一致する', async () => {
    const manifest = JSON.parse(await readFile(resolve('public/manifest.webmanifest'), 'utf8')) as {
      name: string
      short_name: string
      lang: string
      start_url: string
      scope: string
      display: string
      background_color: string
      theme_color: string
      icons: Array<{ src: string, sizes: string, type: string, purpose?: string }>
    }
    expect(manifest).toMatchObject({ name: '天気予報', short_name: '天気予報', lang: 'ja', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#0369a1' })
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ src: '/icon-192.png', sizes: '192x192', purpose: 'any' }),
      expect.objectContaining({ src: '/icon-512.png', sizes: '512x512', purpose: 'any' }),
      expect.objectContaining({ src: '/icon-512.png', sizes: '512x512', purpose: 'maskable' }),
      expect.objectContaining({ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' })
    ]))
    for (const icon of manifest.icons) {
      const bytes = await readFile(resolve('public', icon.src.slice(1)))
      if (icon.type === 'image/png') {
        expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        expect(bytes.readUInt32BE(16)).toBe(Number(icon.sizes.split('x')[0]))
        expect(bytes.readUInt32BE(20)).toBe(Number(icon.sizes.split('x')[1]))
      }
    }
    const appleIcon = await readFile(resolve('public/apple-touch-icon.png'))
    expect(appleIcon.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    expect(appleIcon.readUInt32BE(16)).toBe(180)
    expect(appleIcon.readUInt32BE(20)).toBe(180)
  })

  it('head に manifest、アイコン、明暗別 theme-color を設定する', async () => {
    vi.resetModules()
    vi.stubGlobal('defineNuxtConfig', (config: unknown) => config)
    const { default: config } = await import('../nuxt.config')
    const app = (config as { app: { head: { link: Array<Record<string, string>>, meta: Array<Record<string, string>>, noscript: Array<Record<string, string>> } } }).app
    expect(app.head.link).toEqual(expect.arrayContaining([
      expect.objectContaining({ rel: 'manifest', href: '/manifest.webmanifest' }),
      expect.objectContaining({ rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }),
      expect.objectContaining({ rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }),
      expect.objectContaining({ rel: 'icon', href: '/favicon.ico' })
    ]))
    expect(app.head.meta).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' }),
      expect.objectContaining({ name: 'theme-color', content: '#14161a', media: '(prefers-color-scheme: dark)' })
    ]))
    expect(app.head.noscript).toContainEqual(expect.objectContaining({ textContent: '天気予報を見るには JavaScript を有効にしてください。', tagPosition: 'bodyClose' }))
  })
})
