<template>
  <div>
    <div class="columns is-mobile is-multiline">
      <div class="column is-half-mobile is-one-third-tablet">
        <label class="label" for="pref-select">都道府県</label>
        <div class="select">
          <select id="pref-select" v-model="curPref" @change="prefChange">
            <option v-for="(pref, index) in INFO_TBL.prefs" :key="index">
              {{ pref.name }}
            </option>
          </select>
        </div>
      </div>
      <div class="column is-half-mobile is-one-third-tablet">
        <label class="label" for="city-select">地域</label>
        <div class="select">
          <select id="city-select" v-model="curCity">
            <option
              v-for="(city, index) in filteredCitys"
              :key="index"
              :value="city.id"
            >
              {{ city.name }}
            </option>
          </select>
        </div>
      </div>
      <div class="column is-full-mobile is-one-third-tablet input-actions">
        <button :class="btnClass" :disabled="canSendBtn" @click="getWeather">
          取得
        </button>
        <button type="button" class="button ml-2" :class="{ 'is-loading': locating }" :disabled="locating || loading" @click="locate">
          現在地から選ぶ
        </button>
        <p v-if="message" class="mt-2" :role="isError ? 'alert' : 'status'">
          {{ message }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { INFO_TBL } from '@/utils/consts'
import { useCurrentLocation } from '@/composables/useCurrentLocation'

const { loading, curPref, curCity, setCurCity, loadCity } = useWeather()
const { locating, message, isError, locate, cancel } = useCurrentLocation()

const btnClass = computed(() => {
  return {
    button: true,
    'is-primary': true,
    'is-loading': loading.value
  }
})

const canSendBtn = computed(() => {
  return !(curPref.value && curCity.value && !loading.value)
})

const filteredCitys = computed(() => {
  const selectedPref = INFO_TBL.prefs.find(pref => pref.name === curPref.value)
  return selectedPref ? selectedPref.citys : []
})

const prefChange = () => {
  cancel()
  setCurCity(null)
}

const getWeather = async () => {
  cancel()
  if (curCity.value) {
    await loadCity(curCity.value)
  }
}
</script>
