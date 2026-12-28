import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import { makeJmaWeekly } from '../fixtures/weekly'
import { useWeeklyStore } from '@/stores/weekly'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)

describe('weekly store', () => {
  let clock = Date.UTC(2040, 0, 1)
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(clock); clock += 7_200_000; setActivePinia(createPinia()); fetchMock.mockReset() })
  afterEach(() => { vi.useRealTimers() })

  it('fetches and caches the same office response', async () => {
    fetchMock.mockResolvedValue(makeJmaWeekly())
    const store = useWeeklyStore()
    await store.fetchWeekly('130010')
    await store.fetchWeekly('130010')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(store.status).toBe('ready')
    expect(store.forecast?.days).toHaveLength(7)
  })

  it('selects a different area within the shared Amami and Kagoshima office file', async () => {
    fetchMock.mockResolvedValue(makeJmaWeekly('460040', '奄美地方', '88837', '名瀬'))
    const store = useWeeklyStore()
    await store.fetchWeekly('460040')
    expect(store.forecast?.areaName).toBe('奄美地方')
    await store.fetchWeekly('460010')
    expect(store.forecast?.areaName).toBe('薩摩地方')
  })

  it('uses a second candidate area when it is the only area in the response', async () => {
    fetchMock.mockResolvedValue(makeJmaWeekly('020100', '津軽'))
    const store = useWeeklyStore()
    await store.fetchWeekly('020010')
    expect(store.forecast?.areaName).toBe('津軽')
  })

  it('retains a forecast and ready status while refreshing and after a refresh failure', async () => {
    fetchMock.mockResolvedValueOnce(makeJmaWeekly())
    const store = useWeeklyStore()
    await store.fetchWeekly('130010')
    const previous = store.forecast
    await vi.advanceTimersByTimeAsync(3_600_001)
    let rejectRequest!: (error: Error) => void
    fetchMock.mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectRequest = reject }))
    const refresh = store.fetchWeekly('130010')
    await Promise.resolve()
    expect(store.forecast?.areaName).toBe(previous?.areaName)
    expect(store.status).toBe('ready')
    rejectRequest(new Error('offline'))
    await refresh
    expect(store.forecast?.areaName).toBe(previous?.areaName)
    expect(store.status).toBe('ready')
  })

  it('clears the previous area only when the selected region changes', async () => {
    fetchMock.mockResolvedValueOnce(makeJmaWeekly())
    const store = useWeeklyStore()
    await store.fetchWeekly('130010')
    const previous = store.forecast
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    void store.fetchWeekly('270000')
    expect(store.forecast).toBeNull()
    expect(store.status).toBe('loading')
    expect(previous?.areaName).toBe('東京地方')
  })

  it('fails after 15 seconds when no forecast has been received', async () => {
    fetchMock.mockImplementation((_url, options) => new Promise((_resolve, reject) => { options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }) }))
    const store = useWeeklyStore()
    const pending = store.fetchWeekly('130010')
    await vi.advanceTimersByTimeAsync(15_000)
    expect(store.status).toBe('failed')
    await pending
  })

  it('increments the request version for an unsupported city', async () => {
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const store = useWeeklyStore()
    void store.fetchWeekly('130010')
    await store.fetchWeekly('999999')
    expect(store.city).toBe('999999')
    expect(store.status).toBe('failed')
  })

  it('discards a delayed response after a different region request', async () => {
    let resolve!: (data: unknown) => void
    fetchMock.mockImplementationOnce(() => new Promise((done) => { resolve = done })).mockResolvedValueOnce(makeJmaWeekly('130020', '伊豆諸島北部'))
    const store = useWeeklyStore()
    const first = store.fetchWeekly('130010')
    await Promise.resolve()
    await store.fetchWeekly('130020')
    resolve(makeJmaWeekly('130010', '東京地方'))
    await first
    expect(store.city).toBe('130020')
    expect(store.forecast?.areaName).toBe('伊豆諸島北部')
  })

  it('fetches again after one hour', async () => {
    fetchMock.mockResolvedValue(makeJmaWeekly())
    const store = useWeeklyStore()
    await store.fetchWeekly('130010')
    await vi.advanceTimersByTimeAsync(3_600_001)
    await store.fetchWeekly('130010')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('leaves no forecast after a first request fails', async () => {
    fetchMock.mockRejectedValue(new Error('offline'))
    const store = useWeeklyStore()
    await vi.advanceTimersByTimeAsync(3_600_001)
    await store.fetchWeekly('130010')
    expect(store.status).toBe('failed')
    expect(store.forecast).toBeNull()
  })
})
