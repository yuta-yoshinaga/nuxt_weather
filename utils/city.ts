import { INFO_TBL } from '@/utils/consts'

/** 地域選択欄と取得対象に使う地域 ID と都道府県名です。 */
export type CitySelection = {
  /** 天気予報 API の地域 ID。 */
  id: string
  /** 都道府県名。 */
  pref: string
}
/** 初期表示に使う東京の地域選択です。 */
export const DEFAULT_SELECTION: CitySelection = { id: '130010', pref: '東京都' }
/** URL の地域・日付を現在の取得状態に合わせるための入力です。 */
export type QueryCorrectionInput = {
  /** 現在の URL クエリ。 */
  query: Record<string, unknown>
  /** 表示できる天気があるか。 */
  hasWeather: boolean
  /** 表示中の天気の地域 ID。 */
  weatherCity: string | null
  /** 天気取得を試し終えたか。 */
  hasFetched: boolean
  /** 表示対象として有効な予報日。 */
  selectedDate: string | null
}

/**
 * 地域 ID が一覧にあれば選択情報を返します。
 * @param id - 確認する値。
 * @returns 対応する地域。文字列でないか、対応していない ID なら null。
 */
export const findCity = (id: unknown): CitySelection | null => {
  if (typeof id !== 'string' || id.length === 0) { return null }
  for (const pref of INFO_TBL.prefs) {
    const city = pref.citys.find(item => item.id === id)
    if (city) { return { id: city.id, pref: pref.name } }
  }
  return null
}

/** URL の地域、保存した地域、東京の順で初期地域を決めます。 */
export const resolveInitialCity = (queryCity: unknown, savedCity: unknown): CitySelection => {
  return findCity(queryCity) ?? findCity(savedCity) ?? DEFAULT_SELECTION
}

const storageKey = 'nuxt-weather:city'

/** 保存した地域 ID を読み込み、ストレージが使えないときは null を返します。 */
export const loadSavedCity = (): string | null => {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

/** 次回の初期表示に使う地域 ID を保存します。ストレージが使えないときは何もしません。 */
export const saveCity = (id: string): void => {
  try {
    localStorage.setItem(storageKey, id)
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

/**
 * URL クエリを取得状態に合わせる置換内容を返します。
 * @returns null は修正不要、空オブジェクトは全パラメータ削除、それ以外は置換内容です。
 */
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
