import { defineStore } from 'pinia'
import type { WeatherData } from '@/types/weather'

interface City {
  name: string
  id: string
}

const DEFAULT_PREF = '東京都'
const DEFAULT_CITY = '130010'

export const useWeatherStore = defineStore('weather', {
  state: () => ({
    // state
    city: DEFAULT_CITY, // Tokyo
    weather: null as WeatherData | null,
    error: null as Error | null,
    loading: false,
    currentView: 'list', // 'list' or 'detail'
    selectedDate: null as string | null,
    curPref: DEFAULT_PREF as string | null,
    curCity: DEFAULT_CITY as string | null,
    citys: [] as City[] // Added citys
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
      } catch (e) {
        this.error = e instanceof Error ? e : new Error(String(e))
        this.weather = null
      } finally {
        this.loading = false
      }
    },

    setCurrentView (view: 'list' | 'detail') {
      this.currentView = view
    },

    setCity (cityCode: string) {
      this.city = cityCode
    },

    setSelectedDate (date: string) {
      this.selectedDate = date
    },

    setCurPref (pref: string) { // Added setCurPref action
      this.curPref = pref
    },

    setCurCity (city: string | null) { // Added setCurCity action
      this.curCity = city
    },

    setCitys (citys: City[]) { // Added setCitys action
      this.citys = citys
    }
  }
})
