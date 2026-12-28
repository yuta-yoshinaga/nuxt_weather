<template>
  <p v-if="loading" role="status">
    天気を取得しています…
  </p>
  <article v-if="error" class="message is-danger" role="alert">
    <div class="message-header">
      <p>エラー</p>
    </div>
    <div class="message-body">
      <p>天気を取得できませんでした。時間をおいて、もう一度お試しください。</p>
      <p v-if="weather" data-kept-weather class="kept-weather">
        {{ keptMessage }}
      </p>
      <button type="button" class="button mt-3" data-retry @click="onRetry">
        再試行
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { useWeather } from '@/composables/useWeather'

const { error, loading, weather, retry } = useWeather()
const keptMessage = computed(() => {
  const current = weather.value
  if (!current) { return '' }
  const region = `${current.location.prefecture} ${current.location.city}`
  return current.publicTimeFormatted
    ? `表示しているのは、${current.publicTimeFormatted} に発表された ${region} の予報です。`
    : `表示しているのは、前に取得した ${region} の予報です。`
})
const onRetry = async () => {
  await retry()
  await nextTick()
  if (document.activeElement !== document.body) { return }
  if (error.value) {
    document.querySelector<HTMLButtonElement>('[data-retry]')?.focus()
  } else {
    document.querySelector<HTMLHeadingElement>('h1[tabindex="-1"]')?.focus()
  }
}
</script>

<style scoped>
.kept-weather { overflow-wrap: anywhere; }
</style>
