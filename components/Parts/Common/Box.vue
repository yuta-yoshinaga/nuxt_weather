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

type Props = {
  curTitle: string
  curPropaty: string | null
} & (
  | { callback: (param: string) => void, callbackParam: string }
  | { callback?: undefined, callbackParam?: string }
)

const props = defineProps<Props>()

const emit = defineEmits(['clickEvent']) // Define custom event

const clickEvent = () => {
  if (props.callback) {
    props.callback(props.callbackParam)
  }
  emit('clickEvent', props.callbackParam) // Emit a custom event as well
}
</script>
