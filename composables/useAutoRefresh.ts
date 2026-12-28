import { onMounted, onUnmounted } from 'vue'
import { useWeatherStore } from '@/stores/weather'

/** タブが表示に戻ったとき、必要な場合だけ天気を再取得します。 */
export const useAutoRefresh = (): void => {
  const store = useWeatherStore()
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') { void store.refreshIfStale() }
  }
  onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
  onUnmounted(() => document.removeEventListener('visibilitychange', onVisibilityChange))
}
