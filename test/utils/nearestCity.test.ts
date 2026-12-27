import { describe, expect, it } from 'vitest'
import { CITY_LOCATIONS } from '@/utils/cityLocations'
import { findNearestCity } from '@/utils/nearestCity'
import { INFO_TBL } from '@/utils/consts'

describe('findNearestCity', () => {
  const infoIds = INFO_TBL.prefs.flatMap(pref => pref.citys.map(city => city.id))

  it('has exactly the INFO_TBL ids and Japanese coordinates', () => {
    expect(Object.keys(CITY_LOCATIONS).sort()).toEqual(infoIds.sort())
    for (const [latitude, longitude] of Object.values(CITY_LOCATIONS)) {
      expect(latitude).toBeGreaterThanOrEqual(24)
      expect(latitude).toBeLessThanOrEqual(46)
      expect(longitude).toBeGreaterThanOrEqual(122)
      expect(longitude).toBeLessThanOrEqual(146)
    }
  })

  it('returns the region at each stored location', () => {
    for (const [id, [latitude, longitude]] of Object.entries(CITY_LOCATIONS)) {
      expect(findNearestCity(latitude, longitude)?.id).toBe(id)
    }
  })

  it('finds Takamatsu near the station', () => {
    expect(findNearestCity(34.35, 134.05)).toEqual({ id: '370000', pref: '香川県' })
  })

  it.each([[37.57, 126.98], [Number.NaN, 134], [34, Number.POSITIVE_INFINITY]])('rejects unsupported coordinates %s, %s', (latitude, longitude) => {
    expect(findNearestCity(latitude, longitude)).toBeNull()
  })
})
