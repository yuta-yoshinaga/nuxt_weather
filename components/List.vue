<template>
  <div>
    <h1 class="title">
      天気予報
    </h1>
    <PartsListInput />
    <PartsListError />
    <p v-if="loading" role="status">
      天気を取得しています…
    </p>
    <div v-if="weather" :aria-busy="loading" :class="{ 'is-stale': loading }">
      <PartsListSummary />
      <PartsListHead />
      <PartsListDescription />
      <PartsListForecasts />
      <PartsListArea />
      <PartsListCopyright />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useWeather } from '@/composables/useWeather'

// Composable から必要なものを全て取り出す
const { weather, city, loading, fetchWeather } = useWeather()

// 初期表示時にデータを取得
onMounted(() => {
  if (!weather.value) {
    fetchWeather(city.value)
  }
})
</script>
