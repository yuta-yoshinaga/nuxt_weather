<template>
  <div class="box">
    <div class="field">
      <label class="label">copyright</label>
      <div class="control">
        <PartsCommonBox
          v-for="(element, index) in copyrightInfo.elements"
          :key="index"
          :cur-title="element.title"
          :cur-propaty="element.propaty"
        />
        <PartsCommonBoxWrap
          label="天気予報 API（livedoor天気互換）で使用している気象データの配信元（気象庁）"
          :elements="copyrightSrcInfo.elements"
          :is-colums="true"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import type { BoxContent } from '@/types/box'

const { weather } = useWeather()

const copyrightInfo = computed<{ elements: { title: string, propaty: BoxContent }[] }>(() => {
  const curWeather = weather.value
  if (!curWeather || !curWeather.copyright) {
    return { elements: [] }
  }
  return {
    elements: [
      {
        title: 'コピーライトの文言',
        propaty: curWeather.copyright.title
      },
      {
        title: '天気予報 API（livedoor 天気互換）の URL',
        propaty: curWeather.copyright.link ? { type: 'link', href: curWeather.copyright.link } : ''
      },
      {
        title: '天気予報 API（livedoor 天気互換）のアイコン',
        propaty: curWeather.copyright.image
          ? {
              type: 'image',
              src: curWeather.copyright.image.url,
              alt: curWeather.copyright.image.title,
              width: curWeather.copyright.image.width,
              height: curWeather.copyright.image.height
            }
          : ''
      }
    ]
  }
})

const copyrightSrcInfo = computed<{ elements: { title: string, propaty: BoxContent }[] }>(() => {
  const curWeather = weather.value
  if (!curWeather || !curWeather.copyright || !curWeather.copyright.provider?.[0]) {
    return { elements: [] }
  }
  const provider = curWeather.copyright.provider[0]
  return {
    elements: [
      {
        title: 'link',
        propaty: provider.link ? { type: 'link', href: provider.link } : ''
      },
      {
        title: 'name',
        propaty: provider.name
      },
      {
        title: 'note',
        propaty: provider.note
      }
    ]
  }
})
</script>
