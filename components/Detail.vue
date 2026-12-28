<template>
  <div data-view="detail">
    <button class="button is-link" @click="openList()">
      戻る
    </button>
    <h1 v-if="weather" tabindex="-1" class="title mt-4">
      {{ weather.location.prefecture }} {{ weather.location.city }}の天気
    </h1>
    <div class="issue-row">
      <PartsCommonPublicTime />
      <PartsCommonShareButton />
    </div>
    <PartsCommonFetchStatus />
    <template v-if="currentForecast">
      <section class="box">
        <h2 tabindex="-1" class="title is-5 mb-3">
          {{ currentForecast.dateLabel }} {{ formatForecastDate(currentForecast.date) }}
        </h2>
        <PartsCommonForecastOverview :forecast="currentForecast" />
      </section>
      <nav aria-label="日付の移動" class="date-navigation">
        <button
          v-if="previousForecast"
          class="button"
          data-day="prev"
          type="button"
          :aria-label="`前の日 ${formatForecastDate(previousForecast.date)}`"
          @click="moveTo(previousForecast.date)"
        >
          <span>前の日</span>
          <span>{{ formatForecastDate(previousForecast.date) }}</span>
        </button>
        <button
          v-if="nextForecast"
          class="button"
          data-day="next"
          type="button"
          :aria-label="`次の日 ${formatForecastDate(nextForecast.date)}`"
          @click="moveTo(nextForecast.date)"
        >
          <span>次の日</span>
          <span>{{ formatForecastDate(nextForecast.date) }}</span>
        </button>
      </nav>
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
import { computed, nextTick, onMounted, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { displayValue, formatForecastDate } from '@/utils/formatForecast'

const { selectedDate, openList, openDetail, getCurForecast, weather } = useWeather()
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
const forecastIndex = computed(() => weather.value?.forecasts.findIndex(forecast => forecast.date === selectedDate.value) ?? -1)
const previousForecast = computed(() => forecastIndex.value > 0 ? weather.value?.forecasts[forecastIndex.value - 1] : undefined)
const nextForecast = computed(() => forecastIndex.value >= 0 ? weather.value?.forecasts[forecastIndex.value + 1] : undefined)
const moveTo = (date: string) => openDetail(date, { replace: true })
watch(selectedDate, (date, previous) => {
  if (date && previous && date !== previous) {
    void nextTick(() => document.querySelector<HTMLHeadingElement>('[data-view="detail"] section:first-of-type h2')?.focus())
  }
})
</script>
