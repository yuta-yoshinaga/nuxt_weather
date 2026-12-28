import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'
import PublicTime from '@/components/Parts/Common/PublicTime.vue'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'

describe('PublicTime', () => {
  it('発表時刻が有効なときだけ表示し、欠落時は隠す', async () => {
    const pinia = createPinia()
    const store = useWeatherStore(pinia)
    const wrapper = mount(PublicTime, { global: { plugins: [pinia] } })
    expect(wrapper.find('[data-public-time]').exists()).toBe(false)
    store.weather = makeWeather({ publicTime: '2026-12-28T05:00:00+09:00' })
    await nextTick()
    expect(wrapper.find('[data-public-time]').text()).toBe('12月28日(月) 5:00 発表')
    store.weather = makeWeather({ publicTime: '' })
    await nextTick()
    expect(wrapper.find('[data-public-time]').exists()).toBe(false)
  })
})
