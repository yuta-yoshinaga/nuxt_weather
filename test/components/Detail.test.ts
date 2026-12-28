import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import Detail from '@/components/Detail.vue'
import List from '@/components/List.vue'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)
let activePinia = createPinia()

describe('Detail', () => {
  beforeEach(() => {
    activePinia = createPinia()
    setActivePinia(activePinia)
    fetchMock.mockReset()
    const base = makeWeather()
    const sourceForecast = base.forecasts[0]
    if (!sourceForecast) { throw new Error('fixture missing forecast') }
    const forecast = { ...sourceForecast, date: '2026-12-27', dateLabel: '明日' }
    useWeatherStore().weather = makeWeather({ ...base, forecasts: [forecast] })
    useWeatherStore().weatherCity = '130010'
  })

  it('shows the forecast overview and detailed weather in two sections', async () => {
    const wrapper = await mountSuspended(Detail, { global: { plugins: [activePinia] }, route: '/?city=130010&date=2026-12-27' })

    expect(wrapper.get('h2').text()).toBe('明日 12月27日(日)')
    expect(wrapper.text()).toContain('最高 18℃ / 最低 10℃')
    expect(wrapper.text()).not.toContain('華氏')
    expect(wrapper.text()).not.toContain('°F')
    expect(wrapper.findAll('.summary-rain li').map(item => item.text())).toEqual(['0-6時 0%', '6-12時 0%', '12-18時 10%', '18-24時 10%'])
    expect(wrapper.get('.facts').text()).toContain('風北の風')
    expect(wrapper.get('.facts').text()).toContain('波 (海に面した地域のみ)0.5メートル')
    expect(wrapper.findAll('button')).toHaveLength(2)
    expect(wrapper.find('label:not([for])').exists()).toBe(false)
  })

  it('renders missing values as em dashes without units and treats telop as text', async () => {
    const store = useWeatherStore()
    const forecast = store.weather?.forecasts[0]
    if (!forecast) { throw new Error('fixture missing forecast') }
    forecast.temperature.max.celsius = null
    forecast.temperature.min.celsius = ''
    forecast.detail.weather = null
    forecast.chanceOfRain = { T00_06: '--%', T06_12: '', T12_18: '0%', T18_24: '10%' }
    forecast.telop = '<img src=x onerror=alert(1)>'
    forecast.image.url = 'data:text/html,x'
    const wrapper = await mountSuspended(Detail, { global: { plugins: [activePinia] }, route: '/?city=130010&date=2026-12-27' })

    expect(wrapper.text()).toContain('最高 — / 最低 —')
    expect(wrapper.text()).toContain('0-6時 —')
    expect(wrapper.text()).toContain('6-12時 —')
    expect(wrapper.get('.facts').text()).toContain('天気—')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('img[onerror]').exists()).toBe(false)
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>')
  })

  it('does not show Fahrenheit in the list summary', async () => {
    const wrapper = await mountSuspended(List, { global: { plugins: [activePinia] }, route: '/' })
    expect(wrapper.text()).not.toContain('華氏')
    expect(wrapper.text()).not.toContain('°F')
  })

  it('hides both date directions when only one forecast exists', async () => {
    const wrapper = await mountSuspended(Detail, { global: { plugins: [activePinia] }, route: '/?city=130010&date=2026-12-27' })
    expect(wrapper.get('[aria-label="日付の移動"]').findAll('button')).toHaveLength(0)
    expect(wrapper.findAll('.date-navigation-spacer')).toHaveLength(0)
  })

  it('keeps a long location name as text and retains the share action', async () => {
    const store = useWeatherStore()
    if (!store.weather) { throw new Error('fixture missing weather') }
    store.weather.location.prefecture = 'とても長い都道府県の名前'
    store.weather.location.city = '改行なしの長い地域名を確認するための地名'
    const wrapper = await mountSuspended(Detail, { global: { plugins: [activePinia] }, route: '/?city=130010&date=2026-12-27' })
    expect(wrapper.get('h1').text()).toContain('改行なしの長い地域名')
    expect(wrapper.get('[data-share]').text()).toBe('共有')
    expect(wrapper.find('.issue-row [data-share]').exists()).toBe(true)
  })
})
