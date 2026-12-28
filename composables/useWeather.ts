import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useWeatherStore } from '@/stores/weather'
import { findCity, saveCity } from '@/utils/city'

/** 天気 store と URL を連携する表示用状態および操作を返します。 */
export const useWeather = () => {
  const store = useWeatherStore()
  const route = useRoute()

  const { weather, city, weatherCity, fetchedAt, hasFetched, error, loading, curPref, curCity } = storeToRefs(store)
  /** URL の `?date=` が表示中の天気に対応し、予報日にも存在するときだけ日付を返します。 */
  const selectedDate = computed<string | null>(() => {
    const date = route.query.date
    const routeCity = route.query.city
    return typeof date === 'string' && (routeCity === undefined || routeCity === weatherCity.value) && weather.value?.forecasts.some(forecast => forecast.date === date) ? date : null
  })
  /** {@link selectedDate} があるとき detail、なければ list を返します。 */
  const currentView = computed<'list' | 'detail'>(() => selectedDate.value ? 'detail' : 'list')

  const { fetchWeather, setCurCity, selectCity, chooseCity } = store
  /**
   * 地域の選択、天気取得、成功時の保存を行います。
   * @param id - 天気予報 API の地域 ID。
   * @returns 対応地域の天気を取得できたとき true。
   */
  const loadCity = async (id: string): Promise<boolean> => {
    const selected = findCity(id)
    if (!selected) { return false }
    selectCity(selected)
    const succeeded = await fetchWeather(selected.id)
    if (!succeeded) { return false }
    saveCity(selected.id)
    return true
  }
  /** 最後の取得を再試行し、自動更新の失敗なら表示地域だけを再取得します。 */
  const retry = (): Promise<boolean> => store.lastAttempt?.auto
    ? fetchWeather(store.lastAttempt.city, { auto: true })
    : loadCity(store.lastAttempt?.city ?? city.value)

  /**
   * 指定日の詳細表示に対応する URL へ移動します。
   * @param date - 表示する予報日。
   * @param options - replace が true なら日付移動で現在の履歴を置き換えます。
   */
  const openDetail = (date: string, options: { replace?: boolean } = {}) => navigateTo({ query: { ...(weatherCity.value ? { city: weatherCity.value } : {}), date } }, options)
  /** 日付指定を外して一覧表示の URL へ移動します。 */
  const openList = () => navigateTo({ query: weatherCity.value ? { city: weatherCity.value } : {} })

  /**
   * 指定日の予報を取得します。
   * @param date - 予報日。
   * @returns 該当する予報がない場合は undefined。
   */
  const getCurForecast = (date: string) => {
    return store.getForecastByDate(date)
  }

  return {
    // コンポーネントで使う state, getters, actions, ヘルパーを返す
    /** 現在表示している天気データ。まだ取得していないときは null です。 */
    weather,
    /** 次に取得する対象として選んだ地域 ID。 */
    city,
    /** 現在の {@link weather} の地域 ID。まだ取得していないときは null です。 */
    weatherCity,
    /** 表示中の天気を最後に取得できた時刻。 */
    fetchedAt,
    /** 成功・失敗を問わず、取得を一度試し終えると true です。 */
    hasFetched,
    currentView,
    /** 天気取得に失敗したときのエラー。失敗していないときは null です。 */
    error,
    /** 天気取得中に true です。 */
    loading,
    selectedDate,
    /** 地域選択欄の都道府県。未選択時は null です。 */
    curPref,
    /** 地域選択欄の地域 ID。未選択時は null です。 */
    curCity,
    /** 地域の天気を取得します。失敗しても表示中の天気を保ち、自動更新時は選択欄と保存を変更しません。 */
    fetchWeather,
    loadCity,
    retry,
    openDetail,
    openList,
    /** 地域選択欄の地域 ID だけを変更します。 */
    setCurCity,
    /** 選択欄と取得対象地域を変更しますが、天気は取得しません。 */
    selectCity,
    /** 選択欄だけを変更し、取得対象地域や天気は変更しません。 */
    chooseCity,
    getCurForecast
  }
}
