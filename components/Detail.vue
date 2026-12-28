<template>
  <div data-view="detail">
    <button class="button is-link" @click="openList()">
      戻る
    </button>
    <h1 v-if="weather" tabindex="-1" class="title mt-4">
      {{ weather.location.prefecture }} {{ weather.location.city }}の天気
    </h1>
    <PartsCommonPublicTime />
    <PartsCommonFetchStatus />
    <template v-if="currentForecast">
      <section class="box">
        <h2 class="title is-5 mb-3">
          {{ currentForecast.dateLabel }} {{ formatForecastDate(currentForecast.date) }}
        </h2>
        <PartsCommonForecastOverview :forecast="currentForecast" />
      </section>
      <section v-if="currentForecast.detail" class="box">
        <h2 class="title is-5 mb-3">
          くわしい天気
        </h2>
        <dl class="facts">
          <div><dt>天気</dt><dd>{{ displayValue(currentForecast.detail.weather) }}</dd></div>
          <div><dt>風</dt><dd>{{ displayValue(currentForecast.detail.wind) }}</dd></div>
          <div><dt>波 (海に面した地域のみ)</dt><dd>{{ displayValue(currentForecast.detail.wave) }}</dd></div>
        </dl>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { displayValue, formatForecastDate } from '@/utils/formatForecast'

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
</script>
