<template>
  <div v-if="weather" class="share-control">
    <button class="button" type="button" data-share @click="share">
      共有
    </button>
    <p v-if="message === 'success'" role="status">
      URL をコピーしました。
    </p>
    <p v-else-if="message === 'error'" role="alert">
      コピーできませんでした。アドレスバーの URL を使ってください。
    </p>
  </div>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'
import { useShare } from '@/composables/useShare'

const { weather } = useWeather()
const { message, share } = useShare()
</script>
