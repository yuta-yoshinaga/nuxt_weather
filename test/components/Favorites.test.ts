import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import List from '@/components/List.vue'
import { useFavoritesStore } from '@/stores/favorites'
import { useWeatherStore } from '@/stores/weather'
import { makeWeather } from '@/test/fixtures/weather'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)
const wrappers: Array<{ unmount: () => void }> = []
let pinia = createPinia()

describe('favorites component', () => {
  beforeEach(() => {
    localStorage.clear()
    pinia = createPinia()
    setActivePinia(pinia)
    fetchMock.mockReset().mockResolvedValue(makeWeather())
    useWeatherStore().weather = makeWeather()
    useWeatherStore().weatherCity = '130010'
  })
  afterEach(() => { wrappers.splice(0).forEach(wrapper => wrapper.unmount()) })

  const mountList = async () => {
    const wrapper = await mountSuspended(List, { attachTo: document.body, global: { plugins: [pinia] }, route: '/' })
    wrappers.push(wrapper)
    return wrapper
  }

  it('shows the empty state, adds the displayed region, and focuses its switch button', async () => {
    const wrapper = await mountList()
    expect(wrapper.get('.favorites h2').text()).toBe('登録した地域')
    expect(wrapper.text()).toContain('登録すると、ここから地域を切り替えられます。')
    expect(wrapper.get('.favorites > button').text()).toBe('東京都 東京を登録')
    await wrapper.get('.favorites > button').trigger('click')
    expect(wrapper.get('.favorites ul').text()).toContain('東京都 東京')
    expect(document.activeElement?.textContent).toBe('東京都 東京')
    expect(wrapper.get('.favorites [aria-current="true"]').text()).toBe('東京都 東京')
  })

  it('switches even to the current region, then focuses the summary heading', async () => {
    useFavoritesStore().ids = ['130010']
    const wrapper = await mountList()
    await wrapper.get('.favorites ul button').trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(wrapper.get('.summary h2').element))
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('removes a favorite and focuses the add button when the list becomes empty', async () => {
    useFavoritesStore().ids = ['130010']
    const wrapper = await mountList()
    await wrapper.get('.favorites button[aria-label="東京都 東京の登録を解除"]').trigger('click')
    expect(useFavoritesStore().ids).toEqual([])
    expect(document.activeElement?.textContent?.trim()).toBe('東京都 東京を登録')
  })

  it('disables adding at the limit and disables switching while loading', async () => {
    useFavoritesStore().ids = ['130010', '020010', '030010', '040010', '050010', '060010', '070010', '080010', '090010', '100010']
    useWeatherStore().weatherCity = '110010'
    useWeatherStore().loading = true
    const wrapper = await mountList()
    expect(wrapper.get('.favorites > button').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('登録できるのは 10 件までです。')
    expect(wrapper.get('.favorites ul button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.favorites').element.scrollWidth).toBeLessThanOrEqual(wrapper.get('.favorites').element.clientWidth)
  })

  it('focuses the next removal control, or the previous one at the end', async () => {
    useFavoritesStore().ids = ['130010', '020010', '030010']
    const wrapper = await mountList()
    await wrapper.get('[aria-label="東京都 東京の登録を解除"]').trigger('click')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('青森県 青森の登録を解除')
    await wrapper.get('[aria-label="岩手県 盛岡の登録を解除"]').trigger('click')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('青森県 青森の登録を解除')
  })
})
