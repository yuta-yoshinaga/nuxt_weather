<template>
  <p v-if="formatted" class="public-time" data-public-time>
    {{ formatted }} 発表
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { formatPublicTime } from '@/utils/formatForecast'

const { weather } = useWeather()
const formatted = computed(() => weather.value ? formatPublicTime(weather.value.publicTime ?? '') : '')
</script>
