import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useWeatherStore } from '@/stores/weather'
import { findCity, saveCity } from '@/utils/city'

export const useWeather = () => {
  const store = useWeatherStore()
  const route = useRoute()

  const { weather, city, weatherCity, hasFetched, error, loading, curPref, curCity } = storeToRefs(store)
  const selectedDate = computed<string | null>(() => {
    const date = route.query.date
    const routeCity = route.query.city
    return typeof date === 'string' && (routeCity === undefined || routeCity === weatherCity.value) && weather.value?.forecasts.some(forecast => forecast.date === date) ? date : null
  })
  const currentView = computed<'list' | 'detail'>(() => selectedDate.value ? 'detail' : 'list')

  const { fetchWeather, setCurCity, selectCity, chooseCity } = store
  const loadCity = async (id: string): Promise<boolean> => {
    const selected = findCity(id)
    if (!selected) { return false }
    selectCity(selected)
    await fetchWeather(selected.id)
    if (weatherCity.value !== selected.id) { return false }
    saveCity(selected.id)
    return true
  }
  const openDetail = (date: string) => navigateTo({ query: { ...(weatherCity.value ? { city: weatherCity.value } : {}), date } })
  const openList = () => navigateTo({ query: weatherCity.value ? { city: weatherCity.value } : {} })

  const getCurForecast = (date: string) => {
    return store.getForecastByDate(date)
  }

  return {
    // コンポーネントで使う state, getters, actions, ヘルパーを返す
    weather,
    city,
    weatherCity,
    hasFetched,
    currentView,
    error,
    loading,
    selectedDate,
    curPref,
    curCity,
    fetchWeather,
    loadCity,
    openDetail,
    openList,
    setCurCity,
    selectCity,
    chooseCity,
    getCurForecast
  }
}
