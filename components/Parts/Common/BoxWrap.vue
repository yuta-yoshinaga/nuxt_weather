<template>
  <div class="box">
    <div class="field">
      <component :is="headingLevel" class="label">
        {{ label }}
      </component>
      <div v-if="isColums" class="control columns">
        <div v-for="(element, index) in elements" :key="index" class="column">
          <PartsCommonBox
            :cur-title="element.title"
            :cur-propaty="element.propaty"
          />
        </div>
      </div>
      <div v-else class="control">
        <PartsCommonBox
          v-for="(element, index) in elements"
          :key="index"
          :cur-title="element.title"
          :cur-propaty="element.propaty"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { BoxContent } from '@/types/box'

interface Element {
  title: string
  propaty: BoxContent
}

withDefaults(defineProps<{
  label: string
  elements: Element[]
  isColums?: boolean
  headingLevel?: 'h2' | 'h3'
}>(), { headingLevel: 'h2' })
</script>
