import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'
import { useShare } from '@/composables/useShare'

const saved = { share: Object.getOwnPropertyDescriptor(navigator, 'share'), clipboard: Object.getOwnPropertyDescriptor(navigator, 'clipboard') }
const restore = (key: 'share' | 'clipboard') => saved[key] ? Object.defineProperty(navigator, key, saved[key]) : Reflect.deleteProperty(navigator, key)
let activePinia = createPinia()
let mountedShare: ReturnType<typeof useShare> | undefined
const harness = defineComponent({ setup () { const state = useShare(); mountedShare = state; const text = ref(''); return () => h('button', { onClick: async () => { await state.share(); text.value = state.message.value ?? '' } }, text.value) } })

describe('useShare', () => {
  beforeEach(() => {
    activePinia = createPinia()
    setActivePinia(activePinia)
    const store = useWeatherStore()
    store.weather = makeWeather()
    store.weatherCity = '130010'
  })
  afterEach(() => { restore('share'); restore('clipboard') })
  it('uses the native share API with the canonical URL and title', async () => {
    const native = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { configurable: true, value: native })
    const wrapper = await mountSuspended(harness, { route: '/', global: { plugins: [activePinia] } })
    await wrapper.get('button').trigger('click')
    expect(native).toHaveBeenCalledWith({ title: '東京都 東京の天気', url: `${location.origin}${location.pathname}?city=130010` })
  })
  it('ignores a second share while the first native share is pending', async () => {
    let resolveShare: (() => void) | undefined
    const native = vi.fn(() => new Promise<void>((resolve) => { resolveShare = resolve }))
    Object.defineProperty(navigator, 'share', { configurable: true, value: native })
    await mountSuspended(harness, { route: '/', global: { plugins: [activePinia] } })
    const first = mountedShare?.share()
    await mountedShare?.share()
    expect(native).toHaveBeenCalledTimes(1)
    resolveShare?.()
    await first
  })
  it('does not show a message when native share is dismissed', async () => {
    const abort = Object.assign(new Error('dismissed'), { name: 'AbortError' })
    Object.defineProperty(navigator, 'share', { configurable: true, value: vi.fn().mockRejectedValue(abort) })
    const wrapper = await mountSuspended(harness, { route: '/', global: { plugins: [activePinia] } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('button').text()).toBe('')
  })
  it('falls back to clipboard after another native share error', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { configurable: true, value: vi.fn().mockRejectedValue(new Error('no')) })
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const wrapper = await mountSuspended(harness, { route: '/', global: { plugins: [activePinia] } })
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('button').text()).toBe('success'))
    expect(writeText).toHaveBeenCalledWith(`${location.origin}${location.pathname}?city=130010`)
  })
  it('copies a canonical detail URL when native share is unavailable', async () => {
    restore('share')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const wrapper = await mountSuspended(harness, { route: '/?city=130010&date=2026-12-26', global: { plugins: [activePinia] } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('button').text()).toBe('success')
    expect(writeText).toHaveBeenCalledWith(`${location.origin}${location.pathname}?city=130010&date=2026-12-26`)
  })
  it('reports an error when clipboard is unavailable', async () => {
    restore('share')
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    const wrapper = await mountSuspended(harness, { route: '/', global: { plugins: [activePinia] } })
    await wrapper.get('button').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('button').text()).toBe('error'))
  })
})
