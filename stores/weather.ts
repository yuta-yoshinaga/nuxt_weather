import { defineStore } from 'pinia'
import type { WeatherData } from '@/types/weather'
import { DEFAULT_SELECTION } from '@/utils/city'

export const useWeatherStore = defineStore('weather', {
  state: () => ({
    // state
    city: DEFAULT_SELECTION.id, // Tokyo
    weather: null as WeatherData | null,
    weatherCity: null as string | null,
    hasFetched: false,
    error: null as Error | null,
    loading: false,
    curPref: DEFAULT_SELECTION.pref as string | null,
    curCity: DEFAULT_SELECTION.id as string | null
  }),

  getters: {
    // getters
    getForecastByDate: state => (date: string) => {
      return state.weather?.forecasts.find(f => f.date === date)
    }
    // ... 他のゲッター
  },

  actions: {
    // actions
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

    selectCity ({ id, pref }: { id: string, pref: string }) {
      this.city = id
      this.curCity = id
      this.curPref = pref
    },

    chooseCity ({ id, pref }: { id: string, pref: string }) {
      this.curCity = id
      this.curPref = pref
    },

    setCurCity (city: string | null) {
      this.curCity = city
    }
  }
})
