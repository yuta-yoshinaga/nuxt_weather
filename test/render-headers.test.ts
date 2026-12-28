import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'

describe('Render の静的アセット cache headers', () => {
  it('開発・本番の両サービスで hash 付き JS と CSS を長期 cache する', async () => {
    const config = await readFile('render.yaml', 'utf8')
    const services = config.split(/(?= {2}- type: web)/).filter(service => service.includes('runtime: static'))
    expect(services).toHaveLength(2)

    for (const service of services) {
      expect(service).toContain('path: /_nuxt/*.js\n        name: Cache-Control\n        value: public, max-age=31536000, immutable')
      expect(service).toContain('path: /_nuxt/*.css\n        name: Cache-Control\n        value: public, max-age=31536000, immutable')
      expect(service).not.toContain('path: /_nuxt/*\n')
      expect(service).toMatch(/#.*hash.*latest\.json/)
    }
  })
})
