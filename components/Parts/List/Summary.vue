<template>
  <section class="summary">
    <h2 ref="heading" tabindex="-1" class="title is-4 mt-5">
      {{ weather?.location.prefecture }} {{ weather?.location.city }}の天気
    </h2>
    <div class="issue-row">
      <PartsCommonPublicTime />
      <PartsCommonShareButton />
    </div>
    <div class="columns is-multiline">
      <div v-for="forecast in weather?.forecasts" :key="forecast.date" class="column is-one-third">
        <article class="box">
          <p class="summary-date">
            {{ forecast.dateLabel }} {{ formatForecastDate(forecast.date) }}
          </p>
          <PartsCommonForecastOverview :forecast="forecast" />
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
import { formatForecastDate } from '@/utils/formatForecast'

const { weather, openDetail } = useWeather()
const heading = ref<HTMLHeadingElement | null>(null)
const focusHeading = () => heading.value?.focus()
defineExpose({ focusHeading })
</script>
