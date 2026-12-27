<template>
  <a v-if="isHttpUrl(href)" target="_blank" rel="noopener" :href="href">{{ href }}</a>
  <template v-else>
    {{ displayValue(href) }}
  </template>
</template>

<script setup lang="ts">
import { displayValue } from '@/utils/formatForecast'
import { isHttpUrl } from '@/utils/isHttpUrl'

defineProps<{ href: string }>()
</script>
