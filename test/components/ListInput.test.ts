import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ListInput from '@/components/Parts/List/Input.vue'
import { useWeatherStore } from '@/stores/weather'

describe('ListInput', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('$fetch', vi.fn())
  })

  it('disables fetching when no city is selected', async () => {
    const wrapper = mount(ListInput)
    const store = useWeatherStore()
    store.setCurCity(null)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it('disables fetching while loading', async () => {
    const wrapper = mount(ListInput)
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()

    useWeatherStore().loading = true
    await wrapper.vm.$nextTick()

    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })
})
