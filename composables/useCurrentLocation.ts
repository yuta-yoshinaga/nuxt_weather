import { onScopeDispose, ref, watch } from 'vue'
import { useWeather } from '@/composables/useWeather'
import { findNearestCity } from '@/utils/nearestCity'
import { INFO_TBL } from '@/utils/consts'

const unavailableMessage = '現在地を確認できませんでした。都道府県と地域を選んでください。'
const deniedMessage = '位置情報の利用が許可されていません。都道府県と地域を選んでください。'
const tooFarMessage = '現在地の近くに対応する地域がありません。都道府県と地域を選んでください。'

/** 現在地から選択欄を更新する操作と案内状態を返します。 */
export const useCurrentLocation = () => {
  const { curPref, curCity, chooseCity } = useWeather()
  const locating = ref(false)
  const message = ref('')
  const isError = ref(false)
  let generation = 0
  let applyingSelection = false

  const cancel = () => {
    generation += 1
    locating.value = false
    message.value = ''
    isError.value = false
  }

  const stopWatching = watch([curPref, curCity], () => {
    if (applyingSelection) { return }
    cancel()
  }, { flush: 'sync' })
  onScopeDispose(() => {
    cancel()
    stopWatching()
  })

  const locate = () => {
    cancel()
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      message.value = unavailableMessage
      isError.value = true
      return
    }

    const currentGeneration = generation
    locating.value = true
    navigator.geolocation.getCurrentPosition((position) => {
      if (currentGeneration !== generation) { return }
      const selected = findNearestCity(position.coords.latitude, position.coords.longitude)
      if (selected) {
        const cityName = INFO_TBL.prefs.find(pref => pref.name === selected.pref)?.citys.find(city => city.id === selected.id)?.name ?? selected.id
        applyingSelection = true
        chooseCity(selected)
        applyingSelection = false
        message.value = `現在地に近い「${selected.pref} ${cityName}」を選びました。「取得」を押すと天気を表示します。`
        isError.value = false
      } else {
        message.value = tooFarMessage
        isError.value = true
      }
      locating.value = false
    }, (error) => {
      if (currentGeneration !== generation) { return }
      message.value = error.code === 1 ? deniedMessage : unavailableMessage
      isError.value = true
      locating.value = false
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 })
  }

  return {
    /** 位置情報の結果を待っている間に true になります。 */
    locating,
    /** 利用者に見せる案内で、案内がないときは空文字です。 */
    message,
    /** {@link message} が失敗の案内なら true です。 */
    isError,
    /** 位置情報から最寄り地域を選択欄に設定しますが、天気は取得しません。結果を待つ間に選択欄が変わったら、その結果は捨てます。 */
    locate,
    /** 待っている結果を捨て、案内を消します。 */
    cancel
  }
}
