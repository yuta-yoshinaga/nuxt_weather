import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import List from '@/components/List.vue'
import Detail from '@/components/Detail.vue'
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
    const wrapper = await mountSuspended(List)
    await vi.waitFor(() => expect(useWeatherStore().weather).not.toBeNull())
    expect(wrapper.html()).not.toContain('<parts-')
    expect(wrapper.find('img[onerror]').exists()).toBe(false)
    expect(wrapper.find('a[href^="javascript"]').exists()).toBe(false)
    // 値を入れた箇所がすべて文字として見えること。1 か所でも消えたり要素になったりすれば数が合わない。
    expect(wrapper.text().split(hostile)).toHaveLength(6 + 1)
    expect(wrapper.text().split('javascript:alert(1)')).toHaveLength(3 + 1)
  })

  it('changes to the selected forecast and renders detail weather as text', async () => {
    const wrapper = await mountSuspended(List)
    const store = useWeatherStore()
    await vi.waitFor(() => expect(store.weather).not.toBeNull())
    await wrapper.get('button.button.is-link').trigger('click')
    expect(store.selectedDate).toBe('2026-12-26')
    expect(store.currentView).toBe('detail')

    const detail = await mountSuspended(Detail)
    expect(detail.html()).not.toContain('<parts-')
    expect(detail.find('img[onerror]').exists()).toBe(false)
    expect(detail.text()).toContain(hostile)
  })
})
