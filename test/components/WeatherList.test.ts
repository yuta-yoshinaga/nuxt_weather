import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import List from '@/components/List.vue'
import Detail from '@/components/Detail.vue'
import IndexPage from '@/pages/index.vue'
import FetchStatus from '@/components/Parts/Common/FetchStatus.vue'
import Overview from '@/components/Parts/List/Overview.vue'
import Input from '@/components/Parts/List/Input.vue'
import { makeWeather } from '@/test/fixtures/weather'
import { useWeatherStore } from '@/stores/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)
const hostile = '<img src=x onerror=alert(1)>'

const makeUnsafeWeather = () => {
  const base = makeWeather()
  return makeWeather({
    title: hostile,
    description: { ...base.description, text: hostile },
    publishingOffice: hostile,
    link: 'javascript:alert(1)',
    forecasts: base.forecasts.map(forecast => ({ ...forecast, detail: { ...forecast.detail, weather: hostile } })),
    copyright: {
      ...base.copyright,
      title: hostile,
      link: 'javascript:alert(1)',
      provider: [{ link: 'javascript:alert(1)', name: hostile, note: hostile }]
    }
  })
}

describe('weather screens', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(makeUnsafeWeather())
  })

  it('renders API values as text and rejects unsafe links in the list', async () => {
    const wrapper = await mountSuspended(List, { route: '/' })
    await vi.waitFor(() => expect(useWeatherStore().weather).not.toBeNull())
    expect(wrapper.html()).not.toContain('<parts-')
    expect(wrapper.find('img[onerror]').exists()).toBe(false)
    expect(wrapper.find('a[href^="javascript"]').exists()).toBe(false)
    // 値を入れた箇所がすべて文字として見えること。1 か所でも消えたり要素になったりすれば数が合わない。
    expect(wrapper.text().split(hostile)).toHaveLength(5 + 1)
    expect(wrapper.text().split('javascript:alert(1)')).toHaveLength(3 + 1)
  })

  it('uses clear headings and removes labels that are not connected to controls', async () => {
    const wrapper = await mountSuspended(List, { route: '/' })
    await vi.waitFor(() => expect(useWeatherStore().weather).not.toBeNull())
    expect(wrapper.findAll('label:not([for])')).toHaveLength(0)
    expect(wrapper.get('.summary h2').text()).toContain('東京都 東京の天気')
    expect(wrapper.get('.summary h2').element.tagName).toBe('H2')
    expect(wrapper.find('.summary .issue-row [data-public-time]').exists()).toBe(true)
    expect(wrapper.find('.summary .issue-row [data-share]').exists()).toBe(true)
    expect(wrapper.get('.summary button[aria-label="12月26日(土)の詳細"]').attributes('data-forecast-date')).toBe('2026-12-26')
    for (const text of ['気象庁の天気予報ページ', '天気の概況', '発表時刻', '概況文', '予報の対象地域', 'データの提供元', '著作権表示', '提供元の URL', '提供元のロゴ', '元になっている気象データ', 'リンク', '名称', '説明']) {
      expect(wrapper.text()).toContain(text)
    }
    expect(wrapper.text()).not.toContain('予報のタイトル')
    expect(wrapper.get('.summary').element.compareDocumentPosition(wrapper.get('.overview h2').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('focuses the list heading when no previous forecast date is available', async () => {
    const wrapper = await mountSuspended(List, { route: '/', props: { focusOnMount: true, returnDate: null }, attachTo: document.body })
    await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('h1[tabindex="-1"]').element))
    wrapper.unmount()
  })
  it('changes to the selected forecast and renders detail weather as text', async () => {
    const wrapper = await mountSuspended(List, { route: '/' })
    const store = useWeatherStore()
    await vi.waitFor(() => expect(store.weather).not.toBeNull())
    await wrapper.get('.summary [data-forecast-date]').trigger('click')
    await vi.waitFor(() => expect(useRoute().query.date).toBe('2026-12-26'))

    const detail = await mountSuspended(Detail, { route: '/?date=2026-12-26' })
    expect(detail.html()).not.toContain('<parts-')
    expect(detail.find('img[onerror]').exists()).toBe(false)
    expect(detail.text()).toContain(hostile)
  })

  it('shows an error after a failed fetch and clears the loading state', async () => {
    fetchMock.mockRejectedValueOnce(new Error('通信に失敗しました'))
    const wrapper = mount(List)

    await vi.waitFor(() => expect(useWeatherStore().error?.message).toBe('通信に失敗しました'))
    expect(useWeatherStore().loading).toBe(false)
    expect(useWeatherStore().error?.message).toBe('通信に失敗しました')
    expect(wrapper.text()).toContain('天気を取得できませんでした。時間をおいて、もう一度お試しください。')
    expect(wrapper.text().split('天気を取得できませんでした。時間をおいて、もう一度お試しください。')).toHaveLength(2)
    expect(wrapper.text()).not.toContain('通信に失敗しました')
    expect(wrapper.text()).not.toContain('天気を取得しています…')
  })

  it('preserves description line breaks without adding whitespace', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useWeatherStore().weather = makeWeather({ description: { publicTime: '', publicTimeFormatted: '', headlineText: '', bodyText: '', text: '一段落目\n\n二段落目' } })
    const wrapper = await mountSuspended(Overview, { global: { plugins: [pinia] } })
    expect(wrapper.find('.box-text').text()).toBe('一段落目\n\n二段落目')
  })

  it('associates prefecture and city labels with their selects', async () => {
    const wrapper = await mountSuspended(Input)
    expect(wrapper.get('label[for="pref-select"]').text()).toBe('都道府県')
    expect(wrapper.get('#pref-select').element.tagName).toBe('SELECT')
    expect(wrapper.get('label[for="city-select"]').text()).toBe('地域')
    expect(wrapper.get('#city-select').element.tagName).toBe('SELECT')
  })

  it('renders the fetch status only when an error exists', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useWeatherStore()
    const wrapper = mount(FetchStatus, { global: { plugins: [pinia] } })
    expect(wrapper.find('.message.is-danger').exists()).toBe(false)

    store.error = new Error('表示するエラー')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.message-body').text()).toContain('天気を取得できませんでした。時間をおいて、もう一度お試しください。')
    expect(wrapper.get('[data-retry]').text()).toBe('再試行')
    expect(wrapper.get('.message').attributes('role')).toBe('alert')
  })

  it('switches the page between the list and detail views', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = await mountSuspended(IndexPage, { global: { plugins: [pinia] }, route: '/' })
    expect(wrapper.find('h1').text()).toBe('天気予報')

    await navigateTo({ query: { date: '2026-12-26' } })
    await vi.waitFor(() => expect(wrapper.find('button').text()).toBe('戻る'))
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('天気予報'))
  })

  it('renders all forecast details and returns to the list', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useWeatherStore()
    store.weather = makeWeather()
    const wrapper = await mountSuspended(Detail, { global: { plugins: [pinia] }, route: '/?date=2026-12-26' })

    expect(wrapper.findAll('label:not([for])')).toHaveLength(0)
    expect(wrapper.get('h2').text()).toBe('今日 12月26日(土)')
    expect(wrapper.text()).toContain('くわしい天気')
    expect(wrapper.text()).toContain('晴れ')
    expect(wrapper.get('.summary-temperature').text()).toBe('最高 18℃ / 最低 10℃')
    expect(wrapper.text()).not.toContain('華氏')
    expect(wrapper.text()).not.toContain('°F')
    expect(wrapper.get('.summary-rain').text()).toContain('10%')
    expect(wrapper.get('img').attributes('src')).toBe('https://example.test/sun.png')

    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(useRoute().query.date).toBeUndefined())
  })

  it('handles no selected date and null temperatures', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useWeatherStore()
    const weather = makeWeather()
    const forecast = weather.forecasts[0]
    if (forecast) {
      forecast.temperature.min.celsius = null
      forecast.temperature.max.celsius = null
    }
    store.weather = weather
    const wrapper = await mountSuspended(Detail, { global: { plugins: [pinia] }, route: '/' })
    expect(() => wrapper.text()).not.toThrow()

    const selectedDetail = await mountSuspended(Detail, { global: { plugins: [pinia] }, route: '/?date=2026-12-26' })
    expect(selectedDetail.get('.summary-temperature').text()).toBe('最高 — / 最低 —')
  })
})
