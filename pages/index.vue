<template>
  <div>
    <component :is="activeComponent" :focus-on-mount="focusOnMount" :return-date="returnDate" />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { correctQuery, loadSavedCity, resolveInitialCity } from '@/utils/city'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { pageTitle } from '@/utils/pageTitle'
import { useWeeklyStore } from '@/stores/weekly'

useAutoRefresh()

// Composable から状態を取得
const { currentView, selectedDate, weather, weatherCity, hasFetched, selectCity, fetchedAt } = useWeather()
useHead(() => ({ title: pageTitle(weather.value, selectedDate.value) }))
const route = useRoute()

if (!weather.value) { selectCity(resolveInitialCity(route.query.city, loadSavedCity())) }

// 表示できない date は隠すだけでなく URL から消す。残すと、次に天気を取得したとき勝手に詳細へ切り替わる。
const correctedQuery = computed(() => correctQuery({
  query: route.query,
  hasWeather: weather.value !== null,
  weatherCity: weatherCity.value,
  hasFetched: hasFetched.value,
  selectedDate: selectedDate.value
}))

// 起動中の共有 URL を待ち、取得完了後は表示中の地域と日付に URL を合わせる。
watch(correctedQuery, (query) => {
  if (query !== null) { navigateTo({ query }, { replace: true }) }
}, { immediate: true })

const weekly = useWeeklyStore()
watch([fetchedAt, weatherCity], ([at, city]) => {
  if (at !== null && city) { void weekly.fetchWeekly(city) }
}, { immediate: true })

// 動的コンポーネントの定義
const ListComponent = defineAsyncComponent(() => import('@/components/List.vue'))
const DetailComponent = defineAsyncComponent(() => import('@/components/Detail.vue'))

// currentView の値に応じて表示するコンポーネントを切り替える
const activeComponent = computed(() => {
  return currentView.value === 'detail' ? DetailComponent : ListComponent
})

const focusOnMount = ref(false)
const returnDate = ref<string | null>(null)

// 画面の切り替えで押したボタンが消えるので、次の画面にフォーカス先を渡す。
// 最初の取得で共有 URL の詳細に切り替わるときは、利用者の操作ではないので動かさない。
watch([currentView, selectedDate, hasFetched], ([view], [previousView, previousDate, wasFetched]) => {
  if (view === previousView) { return }
  focusOnMount.value = wasFetched
  returnDate.value = view === 'list' ? previousDate : null
})
</script>
