import { defineStore } from 'pinia'
import type { WeatherData } from '@/types/weather'
import { DEFAULT_SELECTION } from '@/utils/city'
import { isWeatherData } from '@/utils/weatherData'
import { shouldRefresh } from '@/utils/weatherFreshness'

/** 天気取得全体の上限時間 (ミリ秒)。 */
export const FETCH_TIMEOUT_MS = 15_000

/** 天気データ、地域選択欄、および取得状態を管理します。 */
export const useWeatherStore = defineStore('weather', {
  state: () => ({
    // state
    /** 天気取得の対象として選んだ地域 ID。 */
    city: DEFAULT_SELECTION.id, // Tokyo
    /** 取得に成功して現在表示している天気。まだ取得していないときは null です。 */
    weather: null as WeatherData | null,
    /** 現在表示中の天気の地域 ID。まだ取得していないときは null です。 */
    weatherCity: null as string | null,
    /** 現在表示している天気の最後の取得成功時刻。 */
    fetchedAt: null as number | null,
    /** 成否を問わず最後に取得を始めた時刻。 */
    lastAttemptAt: null as number | null,
    /** 最後に取得を試した地域と、自動更新としての試行かどうか。 */
    lastAttempt: null as {
      /** 取得を試した地域 ID。 */
      city: string
      /** 自動更新から始まった試行かどうか。 */
      auto: boolean
    } | null,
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
     * 地域の天気を取得します。失敗しても例外を投げず、表示中の天気を残して error に記録します。
     * @param cityCode - 取得する地域 ID。
     * @param options - auto は利用者の操作ではない取り直しのとき true。再試行で選択欄と保存を変えないために記録します。
     * @returns 取得できたとき true。
     */
    async fetchWeather (cityCode: string, { auto = false }: { auto?: boolean } = {}): Promise<boolean> {
      this.lastAttemptAt = Date.now()
      this.lastAttempt = { city: cityCode, auto }
      this.loading = true
      this.error = null
      const config = useRuntimeConfig()
      const controller = new AbortController()
      // ofetch の timeout は応答ヘッダーが届くと解除され、本文の途中で止まると効かないので使わない。
      // AbortSignal.timeout も使わない。試験の偽の時計で進められないため。
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
      try {
        const data: unknown = await $fetch<unknown>('/api/forecast', {
          baseURL: config.public.weatherApiBaseUrl,
          params: { city: cityCode },
          signal: controller.signal
        })
        if (!isWeatherData(data)) { throw new Error('天気データの形式が正しくありません') }
        this.weather = data
        this.city = cityCode
        this.weatherCity = cityCode
        this.fetchedAt = Date.now()
        return true
      } catch (e) {
        this.error = e instanceof Error ? e : new Error(String(e))
        return false
      } finally {
        clearTimeout(timer)
        this.loading = false
        this.hasFetched = true
      }
    },

    /** 表示中の天気が古いときだけ、選択欄に触れず表示地域を再取得します。 */
    async refreshIfStale (): Promise<void> {
      if (this.loading || this.weather === null || this.weatherCity === null) { return }
      if (!shouldRefresh({ now: Date.now(), fetchedAt: this.fetchedAt, lastAttemptAt: this.lastAttemptAt })) { return }
      await this.fetchWeather(this.weatherCity, { auto: true })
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
