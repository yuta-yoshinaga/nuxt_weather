import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import List from '@/components/List.vue'
import Detail from '@/components/Detail.vue'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)
let activePinia = createPinia()

const forecasts = () => ['今日', '明日', '明後日'].map((dateLabel, index) => {
  const forecast = makeWeather().forecasts[0]
  if (!forecast) {
    throw new Error('fixture missing forecast')
  }
  return { ...forecast, date: `2026-12-${27 + index}`, dateLabel }
})

describe('List summary', () => {
  beforeEach(() => {
    activePinia = createPinia()
    setActivePinia(activePinia)
    fetchMock.mockReset()
    const base = makeWeather()
    useWeatherStore().weather = makeWeather({ ...base, forecasts: forecasts() })
  })

  it('renders the three day summary and navigates to selected detail', async () => {
    const wrapper = await mountSuspended(List, { global: { plugins: [activePinia] }, route: '/' })
    expect(wrapper.html()).not.toContain('<parts-')
    expect(wrapper.get('h2').text()).toBe('東京都 東京の天気')
    expect(wrapper.get('h2').classes()).toContain('mt-5')
    expect(wrapper.findAll('.summary .box').map(day => day.text().includes('降水確率'))).toEqual([true, true, true])
    expect(wrapper.text()).toContain('今日 12月27日(日)')
    expect(wrapper.text()).toContain('晴れ')
    expect(wrapper.text()).toContain('最高 18℃ / 最低 10℃')
    for (const range of ['0-6時 0%', '6-12時 0%', '12-18時 10%', '18-24時 10%']) {
      expect(wrapper.text()).toContain(range)
    }
    expect(wrapper.get('.summary .box img').attributes()).toMatchObject({ alt: '', width: '1', height: '1' })
    expect(wrapper.get('button.is-small').attributes('aria-label')).toBe('12月27日(日)の詳細')
    await wrapper.get('button.is-small').trigger('click')
    await vi.waitFor(() => expect(useRoute().query.date).toBe('2026-12-27'))
  })

  it('renders missing temperatures and precipitation as em dashes and rejects unsafe image URLs', async () => {
    const original = forecasts()
    const first = original[0]
    const second = original[1]
    if (!first || !second) {
      throw new Error('fixture missing forecast')
    }
    first.temperature.min.celsius = null
    first.chanceOfRain = { T00_06: '--%', T06_12: '--%', T12_18: '--%', T18_24: '--%' }
    second.image.url = 'data:text/html,x'
    second.telop = '<img src=x onerror=alert(1)>'
    useWeatherStore().weather = makeWeather({ forecasts: original })
    const wrapper = await mountSuspended(List, { global: { plugins: [activePinia] }, route: '/' })
    expect(wrapper.text()).toContain('最高 18℃ / 最低 —')
    expect(wrapper.text()).toContain('0-6時 —')
    expect(wrapper.findAll('.summary .box img')).toHaveLength(2)
    expect(wrapper.find('img[onerror]').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>')
  })

  it('renders a missing day description as an em dash and omits its image', async () => {
    const original = forecasts()
    const first = original[0]
    if (!first) { throw new Error('fixture missing forecast') }
    const nullableForecasts = [
      { ...first, telop: null, image: { ...first.image, url: null } },
      ...original.slice(1)
    ]
    useWeatherStore().weather = makeWeather({ forecasts: nullableForecasts })
    const wrapper = await mountSuspended(List, { global: { plugins: [activePinia] }, route: '/' })

    expect(wrapper.findAll('.summary-weather')[0]?.text()).toBe('—')
    expect(wrapper.findAll('.summary .box img')).toHaveLength(2)
  })

  it('shows the busy status while keeping existing weather visible', async () => {
    const store = useWeatherStore()
    store.loading = true
    const wrapper = await mountSuspended(List, { global: { plugins: [activePinia] }, route: '/' })
    expect(wrapper.get('[role="status"]').text()).toBe('天気を取得しています…')
    expect(wrapper.get('[aria-busy="true"]').classes()).toContain('is-stale')
    expect(wrapper.get('[aria-busy="true"] .summary').text()).toContain('晴れ')
  })

  it('shows the weather location after the detail back button', async () => {
    const wrapper = await mountSuspended(Detail, { global: { plugins: [activePinia] }, route: '/?date=2026-12-27' })
    expect(wrapper.get('button + h1').text()).toBe('東京都 東京の天気')
    expect(wrapper.get('button + h1').classes()).toContain('mt-4')
  })
})
