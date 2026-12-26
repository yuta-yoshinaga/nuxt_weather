<template>
  <PartsCommonBoxWrap :label="title" :elements="elements" :is-colums="true" />
</template>

<script setup lang="ts">
import { computed, defineProps } from 'vue'

const props = defineProps<{
  title: string,
  temperature: {
    celsius: string | null,
    fahrenheit: string | null
  } | null
}>()

const elements = computed(() => {
  if (!props.temperature) {
    return []
  }
  return [
    {
      title: '摂氏 (°C)',
      propaty: props.temperature.celsius
    },
    {
      title: '華氏 (°F)',
      propaty: props.temperature.fahrenheit
    }
  ]
})
</script>
