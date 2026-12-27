import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useWeatherStore } from '@/stores/weather'

export const useWeather = () => {
  const store = useWeatherStore()
  const route = useRoute()

  const { weather, city, error, loading, curPref, curCity } = storeToRefs(store)
  const selectedDate = computed<string | null>(() => {
    const date = route.query.date
    return typeof date === 'string' && weather.value?.forecasts.some(forecast => forecast.date === date) ? date : null
  })
  const currentView = computed<'list' | 'detail'>(() => selectedDate.value ? 'detail' : 'list')

  const { fetchWeather, setCity, setCurCity } = store
  const openDetail = (date: string) => navigateTo({ query: { date } })
  const openList = () => navigateTo({ query: {} })

  const getCurForecast = (date: string) => {
    return store.getForecastByDate(date)
  }

  return {
    // コンポーネントで使う state, getters, actions, ヘルパーを返す
    weather,
    city,
    currentView,
    error,
    loading,
    selectedDate,
    curPref,
    curCity,
    fetchWeather,
    openDetail,
    openList,
    setCity,
    setCurCity,
    getCurForecast
  }
}
