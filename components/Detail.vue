<template>
  <div data-view="detail">
    <button class="button is-link" @click="openList()">
      戻る
    </button>
    <h1 v-if="weather" tabindex="-1" class="title mt-4">
      {{ weather.location.prefecture }} {{ weather.location.city }}の天気
    </h1>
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
    <button class="button is-link" @click="openList()">
      戻る
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted } from 'vue'
import { useWeather } from '@/composables/useWeather'
import type { BoxContent } from '@/types/box'

const { selectedDate, openList, getCurForecast, weather } = useWeather()
const props = defineProps<{ focusOnMount?: boolean }>()

onMounted(() => {
  if (props.focusOnMount) {
    void nextTick(() => document.querySelector<HTMLHeadingElement>('h1[tabindex="-1"]')?.focus())
  }
})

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
</script>
