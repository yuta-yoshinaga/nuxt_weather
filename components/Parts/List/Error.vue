<template>
  <div v-if="error">
    <article class="message is-danger" role="alert">
      <div class="message-header">
        <p>エラー</p>
      </div>
      <div class="message-body">
        天気を取得できませんでした。時間をおいて、もう一度お試しください。
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'

const { error } = useWeather()
</script>
