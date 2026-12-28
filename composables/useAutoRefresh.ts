import { nextTick, onMounted, onUnmounted } from 'vue'
import { useWeatherStore } from '@/stores/weather'

/** タブが表示に戻ったとき、必要な場合だけ天気を再取得します。 */
export const useAutoRefresh = (): void => {
  const store = useWeatherStore()
  let mounted = true
  const onVisibilityChange = () => {
    if (document.visibilityState !== 'visible') { return }
    const previouslyFocused = document.activeElement
    if (previouslyFocused === document.body) {
      void store.refreshIfStale()
      return
    }
    void (async () => {
      await store.refreshIfStale()
      await nextTick()
      if (!mounted || document.activeElement !== document.body) { return }
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus()
        return
      }
      const fallback = store.error
        ? document.querySelector<HTMLElement>('[data-retry]')
        : document.querySelector<HTMLElement>('h1[tabindex="-1"]')
      fallback?.focus()
    })()
  }
  onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
  onUnmounted(() => {
    mounted = false
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })
}
