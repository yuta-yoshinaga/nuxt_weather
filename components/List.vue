<template>
  <div>
    <h1 tabindex="-1" class="title">
      天気予報
    </h1>
    <PartsListInput />
    <PartsListError />
    <p v-if="loading" role="status">
      天気を取得しています…
    </p>
    <div v-if="showFavorites" :aria-busy="loading" :class="{ 'is-stale': loading }">
      <PartsListSummary v-if="weather" ref="summary" />
      <PartsListFavorites @switched="focusSummary" />
      <template v-if="weather">
        <PartsListHead />
        <PartsListDescription />
        <PartsListForecasts />
        <PartsListArea />
        <PartsListCopyright />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, nextTick, ref } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { useFavoritesStore } from '@/stores/favorites'

// Composable から必要なものを全て取り出す
const props = defineProps<{ focusOnMount?: boolean, returnDate?: string | null }>()
const { weather, city, loading, hasFetched, fetchWeather } = useWeather()
const favorites = useFavoritesStore()
const showFavorites = computed(() => Boolean(weather.value) || (hasFetched.value && favorites.ids.length > 0))
const summary = ref<{ focusHeading: () => void } | null>(null)
const focusSummary = () => summary.value?.focusHeading()

// 初期表示時にデータを取得
onMounted(() => {
  if (props.focusOnMount) {
    void nextTick(() => {
      const date = props.returnDate
      const button = date ? document.querySelector<HTMLButtonElement>(`.summary button[data-forecast-date="${date}"]`) : null
      const heading = document.querySelector<HTMLHeadingElement>('h1[tabindex="-1"]')
      if (button) {
        button.focus()
      } else {
        heading?.focus()
      }
    })
  }
  if (!weather.value) {
    fetchWeather(city.value)
  }
})
</script>
