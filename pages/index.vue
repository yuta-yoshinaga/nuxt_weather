<template>
  <div>
    <component :is="activeComponent" />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { correctQuery, loadSavedCity, resolveInitialCity } from '@/utils/city'

// Composable から状態を取得
const { currentView, selectedDate, weather, weatherCity, hasFetched, selectCity } = useWeather()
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

// 動的コンポーネントの定義
const ListComponent = defineAsyncComponent(() => import('@/components/List.vue'))
const DetailComponent = defineAsyncComponent(() => import('@/components/Detail.vue'))

// currentView の値に応じて表示するコンポーネントを切り替える
const activeComponent = computed(() => {
  return currentView.value === 'detail' ? DetailComponent : ListComponent
})
</script>
