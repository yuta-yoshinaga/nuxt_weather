<template>
  <div>
    <button class="button is-link" @click="prev()">
      戻る
    </button>
    <PartsDetailHead />
    <PartsDetailWeather />
    <PartsDetailTemperature
      title="最高気温"
      :temperature="currentForecast?.temperature.max ?? null"
    />
    <PartsDetailTemperature
      title="最低気温"
      :temperature="currentForecast?.temperature.min ?? null"
    />
    <PartsDetailChanceOfRain />
    <PartsCommonBox
      cur-title="天気アイコン"
      :cur-propaty="currentForecastImage"
    />
    <button class="button is-link" @click="prev()">
      戻る
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import type { BoxContent } from '@/types/box'

const { selectedDate, setCurrentView, getCurForecast } = useWeather()

const currentForecast = computed(() => {
  if (selectedDate.value) {
    return getCurForecast(selectedDate.value)
  }
  return null
})

const currentForecastImage = computed(() => {
  if (currentForecast.value?.image) {
    const image = currentForecast.value.image
    return { type: 'image', src: image.url, alt: image.title, width: image.width, height: image.height } satisfies BoxContent
  }
  return ''
})

const prev = () => {
  setCurrentView('list')
  // scrollTo(0, 0); // Nuxt 3 handles scroll behavior by default, or can be configured
}
</script>
