import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import FetchStatus from '@/components/Parts/Common/FetchStatus.vue'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)

describe('FetchStatus', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
  })

  it('shows kept weather details only when weather remains, including an unbroken region name', async () => {
    const store = useWeatherStore()
    store.error = new Error('failed')
    const wrapper = mount(FetchStatus)
    expect(wrapper.find('[data-kept-weather]').exists()).toBe(false)
    store.weather = makeWeather({ location: { area: '', prefecture: '県'.repeat(100), district: '', city: '市'.repeat(100) }, publicTimeFormatted: '' })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-kept-weather]').text()).toContain('前に取得した')
    expect(wrapper.get('[data-kept-weather]').text()).toContain('県'.repeat(100))
    expect(wrapper.get('[data-kept-weather]').attributes('class')).toContain('kept-weather')
  })

  it('focuses the heading after success only if focus fell to body', async () => {
    const heading = document.createElement('h1')
    heading.tabIndex = -1
    document.body.append(heading)
    const store = useWeatherStore()
    store.error = new Error('failed')
    fetchMock.mockResolvedValue(makeWeather())
    const wrapper = mount(FetchStatus, { attachTo: document.body })
    document.body.focus()
    await wrapper.get('[data-retry]').trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(heading))
    wrapper.unmount()
    heading.remove()
  })

  it('focuses the retry button after failure and leaves user moved focus alone', async () => {
    const store = useWeatherStore()
    store.error = new Error('failed')
    fetchMock.mockRejectedValue(new Error('offline'))
    const wrapper = mount(FetchStatus, { attachTo: document.body })
    document.body.focus()
    await wrapper.get('[data-retry]').trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('[data-retry]').element))

    let rejectRequest: (error: Error) => void = () => {}
    fetchMock.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectRequest = reject }))
    const other = document.createElement('button')
    document.body.append(other)
    await wrapper.get('[data-retry]').trigger('click')
    other.focus()
    rejectRequest(new Error('offline'))
    await vi.waitFor(() => expect(store.loading).toBe(false))
    expect(document.activeElement).toBe(other)
    wrapper.unmount()
    other.remove()
  })
})
