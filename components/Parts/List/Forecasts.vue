<template>
  <div class="box">
    <div class="field">
      <h2 class="label">
        日ごとの予報
      </h2>
      <div class="control columns">
        <div
          v-for="(forecast, index) in weather?.forecasts"
          :key="index"
          class="column"
        >
          <PartsCommonBox cur-title="予報日">
            <button class="button is-link" type="button" @click="openDetail(forecast.date)">
              {{ forecast.date }}
            </button>
          </PartsCommonBox>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'

const { weather, openDetail } = useWeather()
</script>
