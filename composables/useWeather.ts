import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useWeatherStore } from '@/stores/weather'

export const useWeather = () => {
  const store = useWeatherStore()
  const route = useRoute()

  // state や getters をリアクティブに参照するために storeToRefs を使う
  const { weather, city, error, loading, curPref, curCity, citys } = storeToRefs(store)
  const selectedDate = computed<string | null>(() => {
    const date = route.query.date
    return typeof date === 'string' && weather.value?.forecasts.some(forecast => forecast.date === date) ? date : null
  })
  const currentView = computed<'list' | 'detail'>(() => selectedDate.value ? 'detail' : 'list')

  // actions はそのままストアから呼び出せる
  const { fetchWeather, setCity, setCurPref, setCurCity, setCitys } = store
  const openDetail = (date: string) => navigateTo({ query: { date } })
  const openList = () => navigateTo({ query: {} })

  // Mixin にあったメソッドをここで定義する
  const getDay = (date: string) => {
    // ...日付処理
    const day = new Date(date).getDay()
    return ['日', '月', '火', '水', '木', '金', '土'][day]
  }

  // Adapting from mixin.js
  const getCurWeather = () => {
    return weather.value
  }

  // This needs to be called with a date, as currentDate is not in the store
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
    citys,
    fetchWeather,
    openDetail,
    openList,
    setCity,
    setCurPref,
    setCurCity,
    setCitys,
    getDay,
    getCurWeather,
    getCurForecast
  }
}
