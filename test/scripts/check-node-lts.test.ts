import { describe, expect, it } from 'vitest'
import { latestLtsMajor, parseMajor } from '../../scripts/check-node-lts'

describe('parseMajor', () => {
  it.each(['24', 'v24', '24.18.0', '  v24.18.0\n'])('reads %j', (value) => {
    expect(parseMajor(value)).toBe(24)
  })

  it.each(['', 'lts', '  '])('rejects %j', (value) => {
    expect(() => parseMajor(value)).toThrow()
  })
})

describe('latestLtsMajor', () => {
  it('returns the highest major marked as LTS', () => {
    expect(latestLtsMajor([
      { version: 'v24.18.0', lts: 'Krypton' },
      { version: 'v26.0.0', lts: 'Iron' },
      { version: 'v27.0.0', lts: false }
    ])).toBe(26)
  })

  it('ignores versions that do not exactly match the release version format', () => {
    expect(latestLtsMajor([
      { version: 'v28.0.0-alpha.1.0.0', lts: 'Future' },
      { version: 'v10.0.0', lts: 'Ten' },
      { version: 'v9.99.0', lts: 'Nine' }
    ])).toBe(10)
  })

  it.each([[], null, {}, [{ version: 'v24.0.0', lts: '' }]])('throws without an LTS release: %j', (index) => {
    expect(() => latestLtsMajor(index)).toThrow()
  })

  it('ignores malformed elements', () => {
    expect(latestLtsMajor([null, {}, { lts: 'No version' }, { version: 'v25.0.0', lts: 'Jupiter' }])).toBe(25)
  })
})
