<template>
  <div class="box">
    <div class="field">
      <label class="label">{{ curTitle }}</label>
      <div class="control" @click="clickEvent" v-html="curPropaty" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits } from 'vue'

const props = defineProps<{
  curTitle: string,
  curPropaty: string | null,
  callback?: Function,
  callbackParam?: any
}>()

const emit = defineEmits(['clickEvent']) // Define custom event

const clickEvent = () => {
  if (props.callback) {
    props.callback(props.callbackParam)
  }
  emit('clickEvent', props.callbackParam) // Emit a custom event as well
}
</script>
