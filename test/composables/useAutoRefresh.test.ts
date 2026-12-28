import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent } from 'vue'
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
})
