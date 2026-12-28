<template>
  <section class="box weekly">
    <h2 ref="heading" tabindex="-1" class="title is-5 mb-3">
      この先の天気
    </h2>
    <p v-if="weekly.status === 'loading' || weekly.status === 'idle'">
      この先の天気を取得しています…
    </p>
    <template v-else-if="weekly.status === 'failed' || days.length === 0">
      <p>この先の天気は取得できませんでした。</p>
      <button v-if="weekly.status === 'failed'" type="button" class="button mt-3" @click="onRetry">
        この先の天気を再取得
      </button>
    </template>
    <template v-else>
      <p class="weekly-area">
        <span>予報の区域: {{ displayValue(weekly.forecast?.areaName ?? null) }}。</span><span v-if="weekly.forecast?.stationName">気温は{{ weekly.forecast.stationName }}の予報です。</span><span v-if="publicTime">{{ publicTime }} 発表</span>
      </p>
      <div class="weekly-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">
                日付
              </th>
              <th scope="col">
                天気
              </th>
              <th scope="col">
                最高 / 最低
              </th>
              <th scope="col">
                降水確率 / 信頼度
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="day in days" :key="day.date">
              <th scope="row" class="weekly-date" :data-weekly-date="day.date">
                <span>{{ formatForecastDate(day.date).split('(')[0] }}<wbr>({{ formatForecastDate(day.date).split('(')[1] }}</span>
              </th>
              <td>
                <div class="weekly-weather">
                  <img v-if="day.iconUrl" :src="day.iconUrl" alt="" width="80" height="60"><span>{{ displayValue(day.telop) }}</span>
                </div>
              </td>
              <td><span class="weekly-max">{{ displayTemp(day.max) }}</span><span aria-hidden="true"> / </span><span class="weekly-min">{{ displayTemp(day.min) }}</span></td>
              <td>{{ day.pop === null || day.pop === '' ? '—' : `${day.pop}%` }}<small v-if="day.reliability !== null" class="weekly-reliability">信頼度 {{ displayValue(day.reliability) }}</small></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="weekly-reliability-note">
        信頼度は A が高く、C が低い。
      </p>
      <p class="weekly-source">
        出典: <a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noopener noreferrer">気象庁ホームページの週間天気予報を加工して作成</a>
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useWeeklyStore } from '@/stores/weekly'
import { useWeatherStore } from '@/stores/weather'
import { daysAfter } from '@/utils/weekly'
import { displayValue, formatForecastDate, formatPublicTime } from '@/utils/formatForecast'

const weekly = useWeeklyStore()
const weather = useWeatherStore()
const heading = ref<HTMLHeadingElement | null>(null)
const publicTime = computed(() => formatPublicTime(weekly.forecast?.reportDatetime))
const days = computed(() => weekly.forecast && weather.weather?.forecasts.length ? daysAfter(weekly.forecast.days, weather.weather.forecasts.at(-1)?.date ?? '') : [])
const displayTemp = (value: string | null) => value === null ? displayValue(value) : `${value}℃`
const onRetry = async () => {
  const city = weather.weatherCity
  if (!city) { return }
  const retryButton = document.activeElement
  await weekly.fetchWeekly(city)
  await nextTick()
  if (document.activeElement !== document.body && document.activeElement !== retryButton) { return }
  const target = heading.value
  if (target?.isConnected) { target.focus() }
}
</script>
