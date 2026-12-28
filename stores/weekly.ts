import { defineStore } from 'pinia'
import type { WeeklyForecast } from '@/types/weekly'
import { FETCH_TIMEOUT_MS } from '@/stores/weather'
import { parseWeekly } from '@/utils/weekly'
import { WEEKLY_AREAS } from '@/utils/weeklyTables'

const CACHE_MS = 3_600_000
const cache = new Map<string, { data: unknown, savedAt: number }>()
let requestVersion = 0

/** 週間予報の取得結果と表示状態を管理します。 */
export const useWeeklyStore = defineStore('weekly', {
  state: () => ({
    /** 選択地域に対応する週間予報。地域変更時と初回失敗時は null です。 */
    forecast: null as WeeklyForecast | null,
    /** 最後に要求した地域 ID。 */
    city: null as string | null,
    /** 取得状態。同じ地域の再取得では前の予報を保ち ready のままです。 */
    status: 'idle' as 'idle' | 'loading' | 'ready' | 'failed'
  }),
  actions: {
    /** 地域に対応する週間予報を取得します。再取得に失敗した場合は前の予報を保ちます。 */
    async fetchWeekly (cityId: string): Promise<void> {
      const generation = ++requestVersion
      const sameCity = this.city === cityId
      this.city = cityId
      if (!sameCity) { this.forecast = null }
      const mapping = WEEKLY_AREAS[cityId]
      if (!mapping) { this.status = 'failed'; return }
      if (!sameCity || !this.forecast) { this.status = 'loading' }
      const cached = cache.get(mapping.office)
      if (cached && Date.now() - cached.savedAt < CACHE_MS) {
        const forecast = parseWeekly(cached.data, cityId)
        if (this.city === cityId && generation === requestVersion) {
          if (forecast) {
            this.forecast = forecast
            this.status = 'ready'
          } else { this.status = this.forecast ? 'ready' : 'failed' }
        }
        return
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
      try {
        const config = useRuntimeConfig()
        const data: unknown = await $fetch(`${config.public.jmaBaseUrl}/bosai/forecast/data/forecast/${mapping.office}.json`, { signal: controller.signal })
        if (this.city !== cityId || generation !== requestVersion) { return }
        const forecast = parseWeekly(data, cityId)
        if (!forecast) { this.status = this.forecast ? 'ready' : 'failed'; return }
        cache.set(mapping.office, { data, savedAt: Date.now() })
        this.forecast = forecast
        this.status = 'ready'
      } catch {
        if (this.city === cityId && generation === requestVersion) { this.status = this.forecast ? 'ready' : 'failed' }
      } finally {
        clearTimeout(timer)
      }
    }
  }
})
