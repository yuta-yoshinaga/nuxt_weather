import { computed, ref, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { pageTitle } from '@/utils/pageTitle'

/** 表示中の地域と日付を含む URL の共有操作を返します。 */
export const useShare = () => {
  const { weather, weatherCity, selectedDate } = useWeather()
  const message = ref<'success' | 'error' | null>(null)
  const busy = ref(false)
  watch([weatherCity, selectedDate], () => { message.value = null })
  const title = computed(() => pageTitle(weather.value, selectedDate.value))
  const url = () => {
    const target = new URL(`${location.origin}${location.pathname}`)
    if (weatherCity.value) { target.searchParams.set('city', weatherCity.value) }
    if (selectedDate.value) { target.searchParams.set('date', selectedDate.value) }
    return target.toString()
  }
  const share = async () => {
    if (!weather.value || busy.value) { return }
    busy.value = true
    message.value = null
    const sharedUrl = url()
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: title.value, url: sharedUrl })
          return
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') { return }
        }
      }
      if (!navigator.clipboard) { message.value = 'error'; return }
      await navigator.clipboard.writeText(sharedUrl)
      message.value = 'success'
    } catch {
      message.value = 'error'
    } finally { busy.value = false }
  }
  return {
    /** 共有結果。成功・失敗の案内がないときは null です。 */
    message,
    /** 共有処理中に true となり、連続した呼び出しを防ぎます。 */
    busy,
    /** 表示中の地域と日付を共有またはコピーします。 */
    share,
    /** 現在の表示条件から組み立てた共有 URL を返します。 */
    url,
    /** タブ名と共有で使う表示名です。 */
    title
  }
}
