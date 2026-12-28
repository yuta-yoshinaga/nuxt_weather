import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, nextTick } from 'vue'
import { useWeatherStore } from '@/stores/weather'
import { useAutoRefresh } from '@/composables/useAutoRefresh'

describe('useAutoRefresh', () => {
  it('表示中だけ更新し、unmount 後は listener を外す', () => {
    setActivePinia(createPinia())
    const store = useWeatherStore()
    const refresh = vi.spyOn(store, 'refreshIfStale').mockImplementation(() => Promise.resolve())
    const wrapper = mount(defineComponent({ setup () { useAutoRefresh(); return () => null } }))
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(refresh).not.toHaveBeenCalled()
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(refresh).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(refresh).toHaveBeenCalledTimes(1)
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
  })

  it('自動更新後にフォーカスが body へ落ちたら元の要素へ戻す', async () => {
    setActivePinia(createPinia())
    let resolveRefresh!: () => void
    const refresh = vi.spyOn(useWeatherStore(), 'refreshIfStale').mockImplementation(() => new Promise((resolve) => { resolveRefresh = resolve }))
    const wrapper = mount(defineComponent({ setup () { useAutoRefresh(); return () => null } }))
    const button = document.createElement('button')
    document.body.append(button)
    Object.defineProperty(document, 'activeElement', { configurable: true, value: button })
    const focus = vi.spyOn(button, 'focus')
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(refresh).toHaveBeenCalledOnce()
    Object.defineProperty(document, 'activeElement', { configurable: true, value: document.body })
    resolveRefresh()
    await nextTick()
    await Promise.resolve()
    expect(focus).toHaveBeenCalledOnce()
    wrapper.unmount()
    button.remove()
    Reflect.deleteProperty(document, 'activeElement')
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
  })

  it('待機中に unmount されたらフォーカスを戻さない', async () => {
    setActivePinia(createPinia())
    let resolveRefresh!: () => void
    vi.spyOn(useWeatherStore(), 'refreshIfStale').mockImplementation(() => new Promise((resolve) => { resolveRefresh = resolve }))
    const wrapper = mount(defineComponent({ setup () { useAutoRefresh(); return () => null } }))
    const button = document.createElement('button')
    document.body.append(button)
    button.focus()
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(document, 'activeElement', { configurable: true, value: document.body })
    wrapper.unmount()
    resolveRefresh()
    await nextTick()
    await Promise.resolve()
    expect(document.activeElement).toBe(document.body)
    button.remove()
    Reflect.deleteProperty(document, 'activeElement')
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
  })
})
