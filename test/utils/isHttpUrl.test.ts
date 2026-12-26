import { describe, expect, it } from 'vitest'
import { isHttpUrl } from '@/utils/isHttpUrl'

describe('isHttpUrl', () => {
  it.each(['http://example.test', 'https://example.test'])('accepts %s', (value) => {
    expect(isHttpUrl(value)).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,x',
    '//example.test',
    '/path',
    ''
  ])('rejects %s', (value) => {
    expect(isHttpUrl(value)).toBe(false)
  })
})
