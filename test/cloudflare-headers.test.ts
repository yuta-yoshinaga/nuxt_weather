import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'

// 1 行目が行頭から始まるパス、続く字下げの行がそのパスに付けるヘッダー
const parseHeaders = (text: string) => {
  const rules: Record<string, Record<string, string>> = {}
  let path = ''
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) { continue }
    if (/^\S/.test(line)) {
      path = line.trim()
      expect(rules, `${path} が重複している`).not.toHaveProperty([path])
      rules[path] = {}
      continue
    }
    const colon = line.indexOf(':')
    rules[path]![line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
  }
  return rules
}

describe('Cloudflare の配信ヘッダー', () => {
  it('保護用ヘッダーを全体に付け、hash 付きの JS と CSS だけを長期 cache する', async () => {
    expect(parseHeaders(await readFile('public/_headers', 'utf8'))).toEqual({
      '/*': {
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()'
      },
      '/_nuxt/*.js': { 'Cache-Control': 'public, max-age=31536000, immutable' },
      '/_nuxt/*.css': { 'Cache-Control': 'public, max-age=31536000, immutable' }
    })
  })
})
