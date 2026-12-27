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

    expect(fetchMock).toHaveBeenCalledWith('/api/forecast', {
      baseURL: 'https://weather.tsukumijima.net',
      params: { city: '270000' }
    })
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
})
