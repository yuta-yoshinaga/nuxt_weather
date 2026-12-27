import { CITY_LOCATIONS } from '@/utils/cityLocations'
import { findCity, type CitySelection } from '@/utils/city'

const EARTH_RADIUS_KM = 6371
const MAX_DISTANCE_KM = 200
const toRadians = (degrees: number) => degrees * Math.PI / 180

/**
 * 大圏距離で最も近い対応地域を返します。200 km より遠い場合や座標が有限値でない場合は null です。
 * @param latitude - 現在地の緯度。
 * @param longitude - 現在地の経度。
 */
export const findNearestCity = (latitude: number, longitude: number): CitySelection | null => {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) { return null }

  const lat1 = toRadians(latitude)
  let nearestId: string | null = null
  let nearestDistance = Number.POSITIVE_INFINITY

  for (const [id, [cityLatitude, cityLongitude]] of Object.entries(CITY_LOCATIONS)) {
    const lat2 = toRadians(cityLatitude)
    const deltaLat = lat2 - lat1
    const deltaLongitude = toRadians(cityLongitude - longitude)
    const haversine = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLongitude / 2) ** 2
    const distance = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, haversine)))
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestId = id
    }
  }

  return nearestDistance <= MAX_DISTANCE_KM && nearestId ? findCity(nearestId) : null
}
