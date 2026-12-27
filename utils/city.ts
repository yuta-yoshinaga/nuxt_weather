import { INFO_TBL } from '@/utils/consts'

export type CitySelection = { id: string, pref: string }
export const DEFAULT_SELECTION: CitySelection = { id: '130010', pref: '東京都' }
export type QueryCorrectionInput = {
  query: Record<string, unknown>
  hasWeather: boolean
  weatherCity: string | null
  hasFetched: boolean
  selectedDate: string | null
}

export const findCity = (id: unknown): CitySelection | null => {
  if (typeof id !== 'string' || id.length === 0) { return null }
  for (const pref of INFO_TBL.prefs) {
    const city = pref.citys.find(item => item.id === id)
    if (city) { return { id: city.id, pref: pref.name } }
  }
  return null
}

export const resolveInitialCity = (queryCity: unknown, savedCity: unknown): CitySelection => {
  return findCity(queryCity) ?? findCity(savedCity) ?? DEFAULT_SELECTION
}

const storageKey = 'nuxt-weather:city'

export const loadSavedCity = (): string | null => {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

export const saveCity = (id: string): void => {
  try {
    localStorage.setItem(storageKey, id)
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

export const correctQuery = ({ query, hasWeather, weatherCity, hasFetched, selectedDate }: QueryCorrectionInput): Record<string, string> | null => {
  const queryCity = query.city
  const queryDate = query.date
  if (!hasWeather) {
    if (!hasFetched && findCity(queryCity)) { return null }
    if (queryDate !== undefined) {
      return typeof queryCity === 'string' ? { city: queryCity } : {}
    }
    return null
  }
  const corrected: Record<string, string> = {}
  if (weatherCity !== null) { corrected.city = weatherCity }
  if (selectedDate !== null) { corrected.date = selectedDate }
  if (queryCity === corrected.city && queryDate === corrected.date) { return null }
  return corrected
}
