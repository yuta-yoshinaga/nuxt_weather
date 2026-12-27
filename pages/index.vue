<template>
  <div>
    <component :is="activeComponent" />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'

// Composable から状態を取得
const { currentView, selectedDate } = useWeather()
const route = useRoute()

// 表示できない date は隠すだけでなく URL から消す。残すと、次に天気を取得したとき勝手に詳細へ切り替わる。
watch(() => route.query.date !== undefined && selectedDate.value === null, (isStale) => {
  if (isStale) {
    navigateTo({ query: {} }, { replace: true })
  }
}, { immediate: true })

// 動的コンポーネントの定義
const ListComponent = defineAsyncComponent(() => import('@/components/List.vue'))
const DetailComponent = defineAsyncComponent(() => import('@/components/Detail.vue'))

// currentView の値に応じて表示するコンポーネントを切り替える
const activeComponent = computed(() => {
  return currentView.value === 'detail' ? DetailComponent : ListComponent
})
</script>
