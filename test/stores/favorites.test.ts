import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useFavoritesStore } from '@/stores/favorites'

describe('favorites store', () => {
  beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

  it('adds valid ids once, enforces the limit, removes ids, and persists changes', () => {
    const store = useFavoritesStore()
    store.add('130010')
    store.add('130010')
    expect(store.ids).toEqual(['130010'])
    expect(localStorage.getItem('nuxt-weather:favorites')).toBe('["130010"]')
    store.remove('130010')
    expect(store.ids).toEqual([])
    expect(localStorage.getItem('nuxt-weather:favorites')).toBe('[]')
    for (const id of ['130010', '140010', '150010', '160010', '170010', '180010', '190010', '200010', '210010', '220010']) {
      store.add(id)
    }
    expect(store.ids).toHaveLength(10)
    store.add('230010')
    expect(store.ids).not.toContain('230010')
    store.add('999999')
    expect(store.ids).toHaveLength(10)
  })
})
