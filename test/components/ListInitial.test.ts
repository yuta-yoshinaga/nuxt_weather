import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import List from '@/components/List.vue'
import { useWeatherStore } from '@/stores/weather'
import { INFO_TBL } from '@/utils/consts'
import { makeWeather } from '../fixtures/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))

mockNuxtImport('$fetch', () => fetchMock)

describe('List initial state', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(makeWeather())
  })

  it('uses the default city from the default prefecture', () => {
    const store = useWeatherStore()
    const pref = INFO_TBL.prefs.find(item => item.name === store.curPref)

    expect(pref?.citys.some(city => city.id === store.curCity)).toBe(true)
  })

  it('fetches the selected default city once and displays both selections', async () => {
    const store = useWeatherStore()
    const wrapper = mount(List)
    await wrapper.vm.$nextTick()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[1]).toEqual(expect.objectContaining({ params: { city: store.curCity } }))
    expect(wrapper.get<HTMLSelectElement>('.column:nth-child(1) select').element.value.trim()).toBe('東京都')
    expect(wrapper.get<HTMLSelectElement>('.column:nth-child(2) select').element.value).toBe('130010')
  })

  it('does not fetch when weather already exists', async () => {
    const store = useWeatherStore()
    store.weather = makeWeather()

    mount(List)
    await Promise.resolve()

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
