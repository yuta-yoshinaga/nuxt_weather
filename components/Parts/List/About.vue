<template>
  <section class="box">
    <h2 class="title is-5 mb-3">
      この予報について
    </h2>
    <dl class="facts">
      <div><dt>予報のタイトル</dt><dd>{{ displayValue(weather?.title ?? null) }}</dd></div>
      <div><dt>予報の発表日時</dt><dd>{{ displayValue(weather?.publicTimeFormatted ?? null) }}</dd></div>
      <div><dt>予報を発表した気象台</dt><dd>{{ displayValue(weather?.publishingOffice ?? null) }}</dd></div>
      <div>
        <dt>気象庁の天気予報ページ</dt>
        <dd><PartsCommonExternalLink :href="weather?.link ?? ''" /></dd>
      </div>
    </dl>
    <h3 class="title is-6 mt-4 mb-2">
      予報の対象地域
    </h3>
    <dl class="facts">
      <div><dt>地方名</dt><dd>{{ displayValue(weather?.location?.area ?? null) }}</dd></div>
      <div><dt>都道府県名</dt><dd>{{ displayValue(weather?.location?.prefecture ?? null) }}</dd></div>
      <div><dt>一次細分区域名</dt><dd>{{ displayValue(weather?.location?.district ?? null) }}</dd></div>
      <div><dt>地域名（気象観測所名）</dt><dd>{{ displayValue(weather?.location?.city ?? null) }}</dd></div>
    </dl>
  </section>

  <section class="box">
    <h2 class="title is-5 mb-3">
      データの提供元
    </h2>
    <dl class="facts">
      <div><dt>著作権表示</dt><dd>{{ displayValue(weather?.copyright?.title ?? null) }}</dd></div>
      <div>
        <dt>提供元の URL</dt>
        <dd><PartsCommonExternalLink :href="weather?.copyright?.link ?? ''" /></dd>
      </div>
      <div>
        <dt>提供元のロゴ</dt>
        <dd>
          <img
            v-if="weather?.copyright?.image && isHttpUrl(weather.copyright.image.url)"
            :src="weather.copyright.image.url"
            :alt="weather.copyright.image.title"
            :width="weather.copyright.image.width"
            :height="weather.copyright.image.height"
          >
          <template v-else>
            {{ displayValue(weather?.copyright?.image?.title ?? null) }}
          </template>
        </dd>
      </div>
    </dl>
    <h3 class="title is-6 mt-4 mb-2">
      元になっている気象データ
    </h3>
    <dl class="facts">
      <div>
        <dt>リンク</dt>
        <dd><PartsCommonExternalLink :href="weather?.copyright?.provider?.[0]?.link ?? ''" /></dd>
      </div>
      <div><dt>名称</dt><dd>{{ displayValue(weather?.copyright?.provider?.[0]?.name ?? null) }}</dd></div>
      <div><dt>説明</dt><dd>{{ displayValue(weather?.copyright?.provider?.[0]?.note ?? null) }}</dd></div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { useWeather } from '@/composables/useWeather'
import { displayValue } from '@/utils/formatForecast'
import { isHttpUrl } from '@/utils/isHttpUrl'

const { weather } = useWeather()
</script>
