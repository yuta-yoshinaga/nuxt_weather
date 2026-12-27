import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

  it('Render が渡すコミットを使う', async () => {
    vi.stubEnv('RENDER_GIT_COMMIT', '4573a5ef03da1e8f6e0a088a062fa2356671a660')
    expect(await loadBuildId()).toBe('4573a5ef03da1e8f6e0a088a062fa2356671a660')
  })

  it.each([undefined, ''])('コミットが %j なら Nuxt の既定に任せる', async (value) => {
    vi.stubEnv('RENDER_GIT_COMMIT', value)
    expect(await loadBuildId()).toBeUndefined()
  })
})
