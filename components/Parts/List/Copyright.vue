<template>
  <div class="box">
    <div class="field">
      <h2 class="label">
        データの提供元
      </h2>
      <div class="control">
        <PartsCommonBox
          v-for="(element, index) in copyrightInfo.elements"
          :key="index"
          :cur-title="element.title"
          :cur-propaty="element.propaty"
        />
        <PartsCommonBoxWrap
          label="元になっている気象データ"
          :elements="copyrightSrcInfo.elements"
          :is-colums="true"
          heading-level="h3"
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
        title: '著作権表示',
        propaty: curWeather.copyright.title
      },
      {
        title: '提供元の URL',
        propaty: curWeather.copyright.link ? { type: 'link', href: curWeather.copyright.link } : ''
      },
      {
        title: '提供元のロゴ',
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
        title: 'リンク',
        propaty: provider.link ? { type: 'link', href: provider.link } : ''
      },
      {
        title: '名称',
        propaty: provider.name
      },
      {
        title: '説明',
        propaty: provider.note
      }
    ]
  }
})
</script>
