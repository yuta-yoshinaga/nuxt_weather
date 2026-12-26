<template>
  <div>
    <PartsCommonBox
      v-for="(element, index) in elements"
      :key="index"
      :cur-title="element.title"
      :cur-propaty="element.propaty"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import type { BoxContent } from '@/types/box'

const { weather } = useWeather()

const elements = computed<{ title: string, propaty: BoxContent }[]>(() => {
  const curWeather = weather.value
  if (!curWeather) {
    return []
  }
  return [
    {
      title: '予報の発表日時',
      propaty: curWeather.publicTimeFormatted
    },
    {
      title: '予報を発表した気象台',
      propaty: curWeather.publishingOffice
    },
    {
      title: 'タイトル・見出し',
      propaty: curWeather.title
    },
    {
      title:
        'リクエストされたデータの地域に該当する気象庁 HP の天気予報のURL',
      propaty: curWeather.link ? { type: 'link', href: curWeather.link } : ''
    }
  ]
})
</script>
