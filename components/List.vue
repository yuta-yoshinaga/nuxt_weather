<template>
  <div>
    <h1 tabindex="-1" class="title">
      天気予報
    </h1>
    <PartsListInput />
    <PartsListError />
    <p v-if="loading" role="status">
      天気を取得しています…
    </p>
    <div v-if="weather" :aria-busy="loading" :class="{ 'is-stale': loading }">
      <PartsListSummary ref="summary" />
      <PartsListFavorites @switched="focusSummary" />
      <PartsListHead />
      <PartsListDescription />
      <PartsListForecasts />
      <PartsListArea />
      <PartsListCopyright />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, nextTick, ref } from 'vue'
import { useWeather } from '@/composables/useWeather'

// Composable から必要なものを全て取り出す
const props = defineProps<{ focusOnMount?: boolean, returnDate?: string | null }>()
const { weather, city, loading, fetchWeather } = useWeather()
const summary = ref<{ focusHeading: () => void } | null>(null)
const focusSummary = () => summary.value?.focusHeading()

// 初期表示時にデータを取得
onMounted(() => {
  if (props.focusOnMount) {
    void nextTick(() => {
      const date = props.returnDate
      const button = date ? document.querySelector<HTMLButtonElement>(`.summary button[data-forecast-date="${date}"]`) : null
      const heading = document.querySelector<HTMLHeadingElement>('h1[tabindex="-1"]')
      if (button) {
        button.focus()
      } else {
        heading?.focus()
      }
    })
  }
  if (!weather.value) {
    fetchWeather(city.value)
  }
})
</script>
