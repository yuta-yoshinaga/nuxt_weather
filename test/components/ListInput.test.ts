import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { makeWeather } from '../fixtures/weather'
import ListInput from '@/components/Parts/List/Input.vue'
import { useWeatherStore } from '@/stores/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))

mockNuxtImport('$fetch', () => fetchMock)

describe('ListInput', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(makeWeather())
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: () => {} } })
  })

  it('selects Tokyo by default and enables fetching', async () => {
    const wrapper = mount(ListInput)
    await wrapper.vm.$nextTick()

    expect(useWeatherStore().curPref).toBe('東京都')
    expect(useWeatherStore().curCity).toBe('130010')
    expect(wrapper.get<HTMLSelectElement>('.column:nth-child(1) select').element.value.trim()).toBe('東京都')
    expect(wrapper.get<HTMLSelectElement>('.column:nth-child(2) select').element.value).toBe('130010')
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
  })

  it('disables fetching when no city is selected', async () => {
    const wrapper = mount(ListInput)
    const store = useWeatherStore()
    store.setCurCity(null)
    await wrapper.vm.$nextTick()

    expect(store.curCity).toBeNull()
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('replaces the cities and clears the selection when the prefecture changes', async () => {
    const wrapper = mount(ListInput)
    const store = useWeatherStore()
    const prefSelect = wrapper.get('.column:nth-child(1) select')
    const citySelect = wrapper.get('.column:nth-child(2) select')
    const cityNames = () => citySelect.findAll('option').map(option => option.text())

    await prefSelect.setValue('大阪府')
    expect(cityNames()).toEqual(['大阪'])
    expect(store.curCity).toBeNull()

    await citySelect.setValue('270000')
    expect(store.curCity).toBe('270000')
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()

    await prefSelect.setValue('香川県')
    expect(cityNames()).toEqual(['高松'])
    expect(store.curCity).toBeNull()
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('keeps the selection when remounted after the detail view', async () => {
    const store = useWeatherStore()
    store.curPref = '大阪府'
    store.setCurCity('270000')
    const wrapper = mount(ListInput)
    await wrapper.vm.$nextTick()

    expect(store.curCity).toBe('270000')
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
  })

  it('disables fetching while loading', async () => {
    const store = useWeatherStore()
    store.curPref = '大阪府'
    store.setCurCity('270000')
    const wrapper = mount(ListInput)
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()

    store.loading = true
    await wrapper.vm.$nextTick()

    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('fetches the selected region when 取得 is pressed', async () => {
    const wrapper = mount(ListInput)
    const store = useWeatherStore()

    await wrapper.get('.column:nth-child(1) select').setValue('大阪府')
    await wrapper.get('.column:nth-child(2) select').setValue('270000')
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(localStorage.getItem('nuxt-weather:city')).toBe('270000'))

    expect(fetchMock).toHaveBeenCalledWith('/api/forecast', expect.objectContaining({
      baseURL: 'https://weather.tsukumijima.net',
      params: { city: '270000' },
      signal: expect.any(AbortSignal)
    }))
    expect(store.city).toBe('270000')
  })

  it('does not save a region when fetching fails', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    const wrapper = mount(ListInput)
    await wrapper.get('.column:nth-child(1) select').setValue('香川県')
    await wrapper.get('.column:nth-child(2) select').setValue('370000')
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(useWeatherStore().loading).toBe(false))
    expect(localStorage.getItem('nuxt-weather:city')).toBeNull()
  })

  it('shows current location status and clears it when the selection changes without fetching', async () => {
    const wrapper = mount(ListInput)
    const locationButton = wrapper.get('button.button.ml-2')
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (success: PositionCallback) => success({ coords: { latitude: 34.35, longitude: 134.05, accuracy: 1, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) }, timestamp: 0, toJSON: () => ({}) }) }
    })
    await locationButton.trigger('click')
    expect(wrapper.get('[role="status"]').text()).toContain('香川県 高松')
    expect(fetchMock).not.toHaveBeenCalled()
    await wrapper.get('#pref-select').setValue('大阪府')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
    await wrapper.get('#city-select').setValue('270000')
    await wrapper.get('button.button.is-primary').trigger('click')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('disables current location selection while locating or fetching weather', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: () => {} }
    })
    const wrapper = mount(ListInput)
    const locationButton = wrapper.get('button.button.ml-2')
    await locationButton.trigger('click')
    expect(locationButton.attributes('disabled')).toBeDefined()
    expect(locationButton.classes()).toContain('is-loading')

    const store = useWeatherStore()
    store.curPref = '香川県'
    store.setCurCity('370000')
    store.loading = true
    await wrapper.vm.$nextTick()
    expect(locationButton.attributes('disabled')).toBeDefined()
  })

  it('ignores a location result after fetching is pressed', async () => {
    let succeed: ((position: GeolocationPosition) => void) | undefined
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (success: (position: GeolocationPosition) => void) => { succeed = success } }
    })
    const wrapper = mount(ListInput)
    await wrapper.get('button.button.ml-2').trigger('click')
    await wrapper.get('button.button.is-primary').trigger('click')
    succeed?.({ coords: { latitude: 34.35, longitude: 134.05, accuracy: 1, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) }, timestamp: 0, toJSON: () => ({}) })

    expect(useWeatherStore().curCity).toBe('130010')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })
})
