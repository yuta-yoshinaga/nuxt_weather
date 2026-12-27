<template>
  <section v-if="weather?.description" class="box overview">
    <h2 class="title is-5 mb-3">
      天気の概況
    </h2>
    <p class="overview-time">
      発表時刻 {{ displayValue(weather.description.publicTimeFormatted) }}
    </p>
    <h3 class="title is-6 mb-2">
      概況文
    </h3>
    <p class="box-text">
      {{ displayValue(weather.description.text) }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'
import { displayValue } from '@/utils/formatForecast'

const { weather } = useWeather()
</script>
