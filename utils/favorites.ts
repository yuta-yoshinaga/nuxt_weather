import { findCity } from '@/utils/city'

export const MAX_FAVORITES = 10
const storageKey = 'nuxt-weather:favorites'

export const loadFavorites = (): string[] => {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === null) { return [] }
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) { return [] }
    const ids: string[] = []
    for (const value of parsed) {
      if (typeof value === 'string' && findCity(value) && !ids.includes(value)) {
        ids.push(value)
        if (ids.length === MAX_FAVORITES) { break }
      }
    }
    return ids
  } catch {
    return []
  }
}

export const saveFavorites = (ids: string[]): void => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids))
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}
