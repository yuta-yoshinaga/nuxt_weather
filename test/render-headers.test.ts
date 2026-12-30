import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'

describe('Render の静的アセット cache headers', () => {
  it('本番サービスで hash 付き JS と CSS を長期 cache する', async () => {
    const config = await readFile('render.yaml', 'utf8')
    const services = config.split(/(?= {2}- type: web)/).filter(service => service.includes('runtime: static'))
    expect(services).toHaveLength(1)
    expect(services[0]).toContain('name: nuxt-weather-static')

    for (const service of services) {
      expect(service).toContain('path: /_nuxt/*.js\n        name: Cache-Control\n        value: public, max-age=31536000, immutable')
      expect(service).toContain('path: /_nuxt/*.css\n        name: Cache-Control\n        value: public, max-age=31536000, immutable')
      expect(service).not.toContain('path: /_nuxt/*\n')
      expect(service).toMatch(/#.*hash.*latest\.json/)
    }
  })
})
