import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'
import { useCurrentLocation } from '@/composables/useCurrentLocation'
import { useWeatherStore } from '@/stores/weather'

type PositionCallback = Parameters<Geolocation['getCurrentPosition']>[0]
type ErrorCallback = Parameters<Geolocation['getCurrentPosition']>[1]
const getCurrentPosition = vi.fn<(success: PositionCallback, error?: ErrorCallback | null, options?: PositionOptions) => void>()
const position = (latitude: number, longitude: number): GeolocationPosition => ({
  coords: { latitude, longitude, accuracy: 1, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) },
  timestamp: 0,
  toJSON: () => ({})
})

const installGeolocation = (enabled: boolean) => {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: enabled ? { getCurrentPosition } : undefined })
}

const harness = defineComponent({
  setup () { return useCurrentLocation() },
  template: '<div />'
})

describe('useCurrentLocation', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    getCurrentPosition.mockReset()
    installGeolocation(true)
  })
  afterEach(() => { vi.restoreAllMocks() })

  it('chooses the nearest city without fetching weather', () => {
    const wrapper = mount(harness)
    const store = useWeatherStore()
    const locate = wrapper.vm.locate
    locate()
    expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 })
    const succeed = getCurrentPosition.mock.calls[0]?.[0]
    succeed?.(position(34.35, 134.05))
    expect(store.curPref).toBe('香川県')
    expect(store.curCity).toBe('370000')
    expect(store.city).toBe('130010')
    expect(store.weatherCity).toBeNull()
    expect(wrapper.vm.message).toBe('現在地に近い「香川県 高松」を選びました。「取得」を押すと天気を表示します。')
  })

  it.each([[1, '位置情報の利用が許可されていません。都道府県と地域を選んでください。'], [2, '現在地を確認できませんでした。都道府県と地域を選んでください。'], [3, '現在地を確認できませんでした。都道府県と地域を選んでください。']])('reports geolocation error %s', (code, expected) => {
    const wrapper = mount(harness)
    wrapper.vm.locate()
    const fail = getCurrentPosition.mock.calls[0]?.[1]
    fail?.({ code, message: 'error', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 })
    expect(wrapper.vm.message).toBe(expected)
    expect(wrapper.vm.isError).toBe(true)
  })

  it('handles unsupported geolocation and remote coordinates', () => {
    installGeolocation(false)
    const unsupported = mount(harness)
    unsupported.vm.locate()
    expect(unsupported.vm.message).toBe('現在地を確認できませんでした。都道府県と地域を選んでください。')
    expect(unsupported.vm.isError).toBe(true)
    unsupported.unmount()

    installGeolocation(true)
    const wrapper = mount(harness)
    wrapper.vm.locate()
    getCurrentPosition.mock.calls[0]?.[0](position(37.57, 126.98))
    expect(wrapper.vm.message).toBe('現在地の近くに対応する地域がありません。都道府県と地域を選んでください。')
    expect(wrapper.vm.isError).toBe(true)
  })

  it('discards a result after the selection changes or the view unmounts', () => {
    const wrapper = mount(harness)
    wrapper.vm.locate()
    const succeed = getCurrentPosition.mock.calls[0]?.[0]
    useWeatherStore().chooseCity({ id: '270000', pref: '大阪府' })
    succeed?.(position(34.35, 134.05))
    expect(wrapper.vm.message).toBe('')
    expect(useWeatherStore().curCity).toBe('270000')
    wrapper.unmount()
  })

  it('does not show a result after unmount', () => {
    const wrapper = mount(harness)
    wrapper.vm.locate()
    const succeed = getCurrentPosition.mock.calls[0]?.[0]
    wrapper.unmount()
    succeed?.(position(34.35, 134.05))
    expect(useWeatherStore().curCity).toBe('130010')
  })
})
