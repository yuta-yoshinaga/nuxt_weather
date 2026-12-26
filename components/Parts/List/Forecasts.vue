<template>
  <div class="box">
    <div class="field">
      <label class="label">都道府県天気予報の予報日毎の配列</label>
      <div class="control columns">
        <div
          v-for="(forecast, index) in weather?.forecasts"
          :key="index"
          class="column"
        >
          <PartsCommonBox
            cur-title="予報日"
            :cur-propaty="getCurWetherForecast(forecast)"
            :callback="daysChange"
            :callback-param="forecast.date"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'
import type { WeatherData } from '@/types/weather'

const { weather, setCurrentView, setSelectedDate } = useWeather()

const daysChange = (date: string) => {
  setSelectedDate(date)
  setCurrentView('detail')
  // scrollTo(0, 0); // Nuxt 3 handles scroll behavior by default, or can be configured
}

const getCurWetherForecast = (forecast: WeatherData['forecasts'][number]) => {
  return `<button class="button is-link">${forecast.date}</button>`
}
</script>
