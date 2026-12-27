<template>
  <div>
    <div class="columns">
      <div class="column">
        <label class="label" for="pref-select">都道府県</label>
        <div class="select">
          <select id="pref-select" v-model="curPref" @change="prefChange">
            <option v-for="(pref, index) in INFO_TBL.prefs" :key="index">
              {{ pref.name }}
            </option>
          </select>
        </div>
      </div>
      <div class="column">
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
      <div class="column">
        <button :class="btnClass" :disabled="canSendBtn" @click="getWeather">
          取得
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { INFO_TBL } from '@/utils/consts'

const { loading, curPref, curCity, setCurCity, setCitys, fetchWeather, setCity: setStoreCity } = useWeather()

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
  const selectedPref = INFO_TBL.prefs.find(pref => pref.name === curPref.value)
  if (selectedPref) {
    setCitys(selectedPref.citys)
    setCurCity(null) // Reset city when prefecture changes
  }
}

const getWeather = () => {
  if (curCity.value) {
    setStoreCity(curCity.value) // Update the main city in the store
    fetchWeather(curCity.value)
  }
}
</script>
