<template>
  <div class="box">
    <div class="field">
      <p class="label">
        {{ curTitle }}
      </p>
      <div class="control">
        <slot>
          <template v-if="typeof curPropaty === 'string' || curPropaty === null">
            <span class="box-text">{{ displayValue(curPropaty) }}</span>
          </template>
          <template v-else-if="curPropaty?.type === 'link'">
            <a v-if="isHttpUrl(curPropaty.href)" target="_blank" rel="noopener" :href="curPropaty.href">{{ curPropaty.href }}</a>
            <template v-else>
              {{ curPropaty.href }}
            </template>
          </template>
          <template v-else-if="curPropaty?.type === 'image'">
            <img v-if="isHttpUrl(curPropaty.src)" :src="curPropaty.src" :alt="curPropaty.alt" :width="curPropaty.width" :height="curPropaty.height">
            <template v-else>
              {{ curPropaty.alt }}
            </template>
          </template>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BoxContent } from '@/types/box'
import { isHttpUrl } from '@/utils/isHttpUrl'
import { displayValue } from '@/utils/formatForecast'

withDefaults(defineProps<{
  curTitle: string
  curPropaty?: BoxContent
}>(), { curPropaty: '' })
</script>
