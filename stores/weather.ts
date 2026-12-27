import { defineStore } from 'pinia'
import type { WeatherData } from '@/types/weather'
import { DEFAULT_SELECTION } from '@/utils/city'

/** 天気データ、地域選択欄、および取得状態を管理します。 */
export const useWeatherStore = defineStore('weather', {
  state: () => ({
    // state
    /** 天気取得の対象として選んだ地域 ID。 */
    city: DEFAULT_SELECTION.id, // Tokyo
    /** 取得に成功して現在表示している天気。まだ取得していないときと、取得に失敗したときは null です。 */
    weather: null as WeatherData | null,
    /** 現在表示中の天気の地域 ID。まだ取得していないときと、取得に失敗したときは null です。 */
    weatherCity: null as string | null,
    /** 成功・失敗を問わず取得を一度試し終えると true です。 */
    hasFetched: false,
    /** 直近の取得エラー。失敗していないときは null です。 */
    error: null as Error | null,
    /** 天気取得中に true です。 */
    loading: false,
    /** 地域選択欄の都道府県。未選択時は null です。 */
    curPref: DEFAULT_SELECTION.pref as string | null,
    /** 地域選択欄の地域 ID。未選択時は null です。 */
    curCity: DEFAULT_SELECTION.id as string | null
  }),

  getters: {
    // getters
    /** 表示中の天気から指定日の予報を探します。該当日がなければ undefined です。 */
    getForecastByDate: state => (date: string) => {
      return state.weather?.forecasts.find(f => f.date === date)
    }
    // ... 他のゲッター
  },

  actions: {
    // actions
    /**
     * 地域の天気を取得します。失敗しても例外を投げず error に入れ、city は成功したときだけ変わります。
     * @param cityCode - 取得する地域 ID。
     */
    async fetchWeather (cityCode: string) {
      this.loading = true
      this.error = null
      const config = useRuntimeConfig()

      try {
        const data = await $fetch<WeatherData>('/api/forecast', {
          baseURL: config.public.weatherApiBaseUrl,
          params: { city: cityCode }
        })
        this.weather = data
        this.city = cityCode
        this.weatherCity = cityCode
      } catch (e) {
        this.error = e instanceof Error ? e : new Error(String(e))
        this.weather = null
        this.weatherCity = null
      } finally {
        this.loading = false
        this.hasFetched = true
      }
    },

    /** 選択欄と取得対象地域を変更しますが、天気は取得しません。 */
    selectCity ({ id, pref }: { id: string, pref: string }) {
      this.city = id
      this.curCity = id
      this.curPref = pref
    },

    /** 選択欄だけを変更します。 */
    chooseCity ({ id, pref }: { id: string, pref: string }) {
      this.curCity = id
      this.curPref = pref
    },

    /**
     * 地域の選択欄だけを変更します。
     * @param city - 地域 ID、または未選択を表す null。
     */
    setCurCity (city: string | null) {
      this.curCity = city
    }
  }
})
