import { findCity } from '@/utils/city'

/** 保存できるお気に入り地域の最大件数です。 */
export const MAX_FAVORITES = 10
const storageKey = 'nuxt-weather:favorites'

/**
 * 保存値から対応地域を重複なく最大 {@link MAX_FAVORITES} 件読み込みます。
 * @returns 壊れた値やストレージを読めない場合は空配列。
 */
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

/**
 * お気に入り地域 ID を保存します。ストレージが使えないときは何もしません。
 * @param ids - 保存する地域 ID の一覧。
 */
export const saveFavorites = (ids: string[]): void => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids))
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}
