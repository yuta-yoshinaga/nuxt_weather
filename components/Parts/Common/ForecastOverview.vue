<template>
  <div>
    <div class="summary-weather">
      <img v-if="isHttpUrl(forecast.image.url)" :src="forecast.image.url" alt="" :width="forecast.image.width" :height="forecast.image.height">
      <span>{{ forecast.telop }}</span>
    </div>
    <p class="summary-temperature">
      最高 <span class="is-max">{{ displayTemperature(forecast.temperature.max.celsius) }}</span> / 最低 <span class="is-min">{{ displayTemperature(forecast.temperature.min.celsius) }}</span>
    </p>
    <p v-if="showFahrenheit" class="forecast-fahrenheit">
      華氏 最高 {{ displayTemperature(forecast.temperature.max.fahrenheit, '°F') }} / 最低 {{ displayTemperature(forecast.temperature.min.fahrenheit, '°F') }}
    </p>
    <p class="summary-rain-label">
      降水確率
    </p>
    <ul class="summary-rain">
      <li v-for="period in periods" :key="period.label">
        <span class="summary-period">{{ period.label }}</span> <span>{{ displayValue(forecast.chanceOfRain[period.key]) }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { WeatherData } from '@/types/weather'
import { displayValue } from '@/utils/formatForecast'
import { isHttpUrl } from '@/utils/isHttpUrl'

defineProps<{
  forecast: WeatherData['forecasts'][number]
  showFahrenheit?: boolean
}>()

type ChanceKey = 'T00_06' | 'T06_12' | 'T12_18' | 'T18_24'
const periods: Array<{ label: string, key: ChanceKey }> = [
  { label: '0-6時', key: 'T00_06' },
  { label: '6-12時', key: 'T06_12' },
  { label: '12-18時', key: 'T12_18' },
  { label: '18-24時', key: 'T18_24' }
]
const displayTemperature = (value: string | null, unit = '℃') => value === null || value === '' ? displayValue(value) : `${value}${unit}`
</script>
