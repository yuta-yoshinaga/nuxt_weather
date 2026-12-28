import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import Weekly from '@/components/Parts/List/Weekly.vue'
import { useWeeklyStore } from '@/stores/weekly'
import { useWeatherStore } from '@/stores/weather'
import { makeJmaWeekly } from '@/test/fixtures/weekly'
import { makeWeather } from '@/test/fixtures/weather'

let pinia = createPinia()

describe('Weekly', () => {
  beforeEach(() => { pinia = createPinia(); setActivePinia(pinia) })
  it('renders missing values on visible dates and long area names', async () => {
    const store = useWeeklyStore()
    const data = makeJmaWeekly()
    const report = data[1]
    const series = report?.timeSeries
    const weatherArea = series?.[0]?.areas[0]
    const temperatureArea = series?.[1]?.areas[0]
    if (!report || !series || !weatherArea || !('weatherCodes' in weatherArea) || !temperatureArea || !('tempsMin' in temperatureArea)) { throw new Error('fixture missing weekly areas') }
    weatherArea.area.name = '非常に長い区域名'.repeat(20)
    weatherArea.pops[1] = ''
    weatherArea.reliabilities[1] = ''
    temperatureArea.tempsMin[1] = ''
    temperatureArea.tempsMax[1] = ''
    store.city = '130010'
    store.forecast = (await import('@/utils/weekly')).parseWeekly(data, '130010')
    store.status = 'ready'
    const weather = useWeatherStore()
    weather.weather = makeWeather({ forecasts: [24, 25, 26].map(day => ({
      ...makeWeather().forecasts[0]!,
      date: `2026-12-${day}`
    })) })
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain('非常に長い区域名')
    const visibleDateRow = wrapper.get('[data-weekly-date="2026-12-27"]')
    expect(visibleDateRow.element.tagName).toBe('TH')
    expect(visibleDateRow.attributes('scope')).toBe('row')
    expect(visibleDateRow.element.parentElement?.children[1]?.textContent).toContain('晴時々曇')
    expect(visibleDateRow.element.parentElement?.children[2]?.textContent).toBe('— / —')
    expect(visibleDateRow.element.parentElement?.children[3]?.textContent).toBe('—')
    expect(wrapper.find('[data-weekly-date="2026-12-26"]').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })
  it('shows hourly forecast source, station, publication time, and percent values', async () => {
    const store = useWeeklyStore()
    store.city = '130010'
    store.forecast = (await import('@/utils/weekly')).parseWeekly(makeJmaWeekly(), '130010')
    store.status = 'ready'
    const weather = useWeatherStore()
    weather.weather = makeWeather()
    weather.weatherCity = '130010'
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain('予報の区域: 東京地方。気温は東京の予報です。12月28日(月) 11:00 発表')
    expect(wrapper.text()).toContain('20%')
    expect(wrapper.text()).not.toContain('信頼度 —')
    expect(wrapper.get('img').attributes()).toMatchObject({ width: '80', height: '60' })
    expect(wrapper.text()).toContain('信頼度は A が高く、C が低い。')
  })

  it('omits an empty publication time', async () => {
    const store = useWeeklyStore()
    const parsed = (await import('@/utils/weekly')).parseWeekly(makeJmaWeekly(), '130010')
    if (!parsed) { throw new Error('fixture failed to parse') }
    parsed.reportDatetime = ''
    store.forecast = parsed
    store.status = 'ready'
    const weather = useWeatherStore()
    weather.weather = makeWeather()
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).not.toContain('発表')
  })

  it('shows an idle status as fetching', async () => {
    useWeeklyStore().status = 'idle'
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain('この先の天気を取得しています…')
  })

  it('omits station text when the representative station is missing and reliability when null', async () => {
    const store = useWeeklyStore()
    const parsed = (await import('@/utils/weekly')).parseWeekly(makeJmaWeekly(), '130010')
    if (!parsed) { throw new Error('fixture failed to parse') }
    parsed.stationName = null
    parsed.days[1]!.reliability = null
    store.forecast = parsed
    store.status = 'ready'
    const weather = useWeatherStore()
    weather.weather = makeWeather()
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).not.toContain('気温は')
    expect(wrapper.text()).not.toContain('信頼度 —')
  })

  it('shows the failure message without alert semantics', async () => {
    const store = useWeeklyStore()
    store.status = 'failed'
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain('この先の天気は取得できませんでした。')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('retries a failed weekly forecast and focuses the section heading afterward', async () => {
    const store = useWeeklyStore()
    store.status = 'failed'
    const weather = useWeatherStore()
    weather.weather = makeWeather()
    weather.weatherCity = '130010'
    const wrapper = await mountSuspended(Weekly, { attachTo: document.body, global: { plugins: [pinia] } })
    const heading = wrapper.get('h2')
    expect(heading.attributes('tabindex')).toBe('-1')
    const retry = wrapper.get('button.button')
    expect(retry.attributes('type')).toBe('button')
    expect(retry.text()).toBe('この先の天気を再取得')
    const fetchWeekly = vi.spyOn(store, 'fetchWeekly').mockImplementation(async () => {
      store.status = 'ready'
      store.forecast = (await import('@/utils/weekly')).parseWeekly(makeJmaWeekly(), '130010')
    })
    await retry.trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(heading.element))
    expect(fetchWeekly).toHaveBeenCalledWith('130010')
    wrapper.unmount()
  })

  it('does not show retry for an empty ready forecast and ignores retry without a city', async () => {
    const store = useWeeklyStore()
    store.status = 'ready'
    store.forecast = (await import('@/utils/weekly')).parseWeekly(makeJmaWeekly(), '130010')
    const weather = useWeatherStore()
    weather.weather = makeWeather({ forecasts: [] })
    const wrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()

    store.status = 'failed'
    weather.weather = null
    weather.weatherCity = null
    const noCityWrapper = await mountSuspended(Weekly, { global: { plugins: [pinia] } })
    const retry = noCityWrapper.get('button')
    const fetchWeekly = vi.spyOn(store, 'fetchWeekly')
    await retry.trigger('click')
    expect(fetchWeekly).not.toHaveBeenCalled()
    noCityWrapper.unmount()
  })
})
