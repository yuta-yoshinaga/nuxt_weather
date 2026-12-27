<template>
  <section class="summary">
    <h2 ref="heading" tabindex="-1" class="title is-4 mt-5">
      {{ weather?.location.prefecture }} {{ weather?.location.city }}の天気
    </h2>
    <div class="columns is-multiline">
      <div v-for="forecast in weather?.forecasts" :key="forecast.date" class="column is-one-third">
        <article class="box">
          <p class="summary-date">
            {{ forecast.dateLabel }} {{ formatForecastDate(forecast.date) }}
          </p>
          <div class="summary-weather">
            <img v-if="isHttpUrl(forecast.image.url)" :src="forecast.image.url" alt="" :width="forecast.image.width" :height="forecast.image.height">
            <span>{{ forecast.telop }}</span>
          </div>
          <p class="summary-temperature">
            最高 <span class="is-max">{{ displayTemperature(forecast.temperature.max.celsius) }}</span> / 最低 <span class="is-min">{{ displayTemperature(forecast.temperature.min.celsius) }}</span>
          </p>
          <p class="summary-rain-label">
            降水確率
          </p>
          <ul class="summary-rain">
            <li v-for="period in periods" :key="period.label">
              <span class="summary-period">{{ period.label }}</span> <span>{{ displayValue(forecast.chanceOfRain[period.key]) }}</span>
            </li>
          </ul>
          <button class="button is-small mt-3" type="button" :data-forecast-date="forecast.date" :aria-label="`${formatForecastDate(forecast.date)}の詳細`" @click="openDetail(forecast.date)">
            詳細
          </button>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { displayValue, formatForecastDate } from '@/utils/formatForecast'
import { isHttpUrl } from '@/utils/isHttpUrl'

const { weather, openDetail } = useWeather()
type ChanceKey = 'T00_06' | 'T06_12' | 'T12_18' | 'T18_24'
const periods: Array<{ label: string, key: ChanceKey }> = [
  { label: '0-6時', key: 'T00_06' },
  { label: '6-12時', key: 'T06_12' },
  { label: '12-18時', key: 'T12_18' },
  { label: '18-24時', key: 'T18_24' }
]
const displayTemperature = (value: string | null) => value === null || value === '' ? displayValue(value) : `${value}℃`
const heading = ref<HTMLHeadingElement | null>(null)
const focusHeading = () => heading.value?.focus()
defineExpose({ focusHeading })
</script>
