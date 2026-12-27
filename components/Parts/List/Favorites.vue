<template>
  <section class="favorites mb-5">
    <h2 class="title is-5">
      登録した地域
    </h2>
    <button
      v-if="weatherCity && !favoriteIds.includes(weatherCity)"
      ref="addButton"
      type="button"
      class="button"
      :disabled="favoriteIds.length >= MAX_FAVORITES"
      @click="addCurrent"
    >
      {{ addLabel }}を登録
    </button>
    <p v-if="favoriteIds.length === 0">
      登録すると、ここから地域を切り替えられます。
    </p>
    <p v-if="favoriteIds.length >= MAX_FAVORITES && weatherCity && !favoriteIds.includes(weatherCity)">
      登録できるのは 10 件までです。
    </p>
    <ul v-if="favoriteIds.length">
      <li v-for="id in favoriteIds" :key="id" class="favorite-row">
        <button
          :ref="element => setSwitchButton(id, element)"
          type="button"
          class="button"
          :disabled="loading"
          :aria-current="weatherCity === id ? 'true' : undefined"
          @click="switchCity(id)"
        >
          {{ cityLabel(id) }}
        </button>
        <button
          :ref="element => setRemoveButton(id, element)"
          type="button"
          class="button"
          :aria-label="`${cityLabel(id)}の登録を解除`"
          @click="removeFavorite(id)"
        >
          解除
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useFavoritesStore } from '@/stores/favorites'
import { MAX_FAVORITES } from '@/utils/favorites'
import { findCity } from '@/utils/city'
import { INFO_TBL } from '@/utils/consts'
import { useWeather } from '@/composables/useWeather'

const emit = defineEmits<{ switched: [] }>()
const favorites = useFavoritesStore()
const { weatherCity, loading, loadCity } = useWeather()
const favoriteIds = computed(() => favorites.ids)
const addButton = ref<HTMLButtonElement | null>(null)
const switchButtons = new Map<string, HTMLButtonElement>()
const removeButtons = new Map<string, HTMLButtonElement>()
const setSwitchButton = (id: string, element: unknown) => {
  if (element instanceof HTMLButtonElement) {
    switchButtons.set(id, element)
  } else {
    switchButtons.delete(id)
  }
}
const setRemoveButton = (id: string, element: unknown) => {
  if (element instanceof HTMLButtonElement) {
    removeButtons.set(id, element)
  } else {
    removeButtons.delete(id)
  }
}
const cityLabel = (id: string) => {
  const city = findCity(id)
  const name = INFO_TBL.prefs.flatMap(pref => pref.citys).find(item => item.id === id)?.name
  return city && name ? `${city.pref} ${name}` : id
}
const addLabel = computed(() => weatherCity.value ? cityLabel(weatherCity.value) : '')
const addCurrent = async () => {
  const id = weatherCity.value
  if (!id) { return }
  favorites.add(id)
  await nextTick()
  switchButtons.get(id)?.focus()
}
const switchCity = async (id: string) => {
  const succeeded = await loadCity(id)
  if (succeeded) {
    emit('switched')
    return
  }
  const button = switchButtons.get(id)
  await nextTick()
  if (button && (document.activeElement === document.body || document.activeElement === button)) {
    button.focus()
  }
}
const removeFavorite = async (id: string) => {
  const index = favoriteIds.value.indexOf(id)
  favorites.remove(id)
  await nextTick()
  const next = favoriteIds.value[index]
  const previous = favoriteIds.value[index - 1]
  if (next) {
    removeButtons.get(next)?.focus()
  } else if (previous) {
    removeButtons.get(previous)?.focus()
  } else {
    addButton.value?.focus()
  }
}
</script>

<style scoped>
.favorites {
  margin-top: 1.5rem;
}

.favorites > .button {
  margin-bottom: 0.5rem;
}

.favorite-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

/* 色だけに頼らず、枠の太さと太字でも表示中の地域を示す。 */
.favorite-row .button[aria-current="true"] {
  border-width: 2px;
  border-color: var(--bulma-text-strong);
  font-weight: 700;
}
</style>
