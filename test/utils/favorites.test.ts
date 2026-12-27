import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadFavorites, saveFavorites } from '@/utils/favorites'

describe('favorites storage', () => {
  beforeEach(() => localStorage.clear())

  it('filters invalid and duplicate ids and keeps the first ten', () => {
    const ids = ['130010', '020010', '030010', '040010', '050010', '060010', '070010', '080010', '090010', '100010', '110010']
    localStorage.setItem('nuxt-weather:favorites', JSON.stringify(['130010', '130010', '999999', ...ids]))
    expect(loadFavorites()).toEqual(ids.slice(0, 10))
  })

  it('returns an empty list for malformed, non-array, or inaccessible storage', () => {
    localStorage.setItem('nuxt-weather:favorites', '{')
    expect(loadFavorites()).toEqual([])
    localStorage.setItem('nuxt-weather:favorites', '{}')
    expect(loadFavorites()).toEqual([])
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(loadFavorites()).toEqual([])
    get.mockRestore()
  })

  it('saves favorites and absorbs storage errors', () => {
    saveFavorites(['130010'])
    expect(localStorage.getItem('nuxt-weather:favorites')).toBe('["130010"]')
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(() => saveFavorites(['130010'])).not.toThrow()
    set.mockRestore()
  })
})
