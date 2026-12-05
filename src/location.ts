// Player location for "nearby" courses. Asks for permission the first time it's needed and
// never blocks: if the player says no (or it fails), callers just get null.
import { useEffect, useState } from 'react'
import * as Location from 'expo-location'
import type { LatLng } from './golfApi'

let cached: LatLng | null = null

export function useLocation(active: boolean): LatLng | null {
  const [pos, setPos] = useState<LatLng | null>(cached)
  useEffect(() => {
    if (!active || cached) return
    let cancelled = false
    ;(async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync()
        if (status !== 'granted') return
        // A last known fix is instant and good enough for "which courses are near"; fall back to a fresh one.
        const p = (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
        cached = { lat: p.coords.latitude, lng: p.coords.longitude }
        if (!cancelled) setPos(cached)
      } catch {
        // Location is a nice-to-have here.
      }
    })()
    return () => { cancelled = true }
  }, [active])
  return pos
}
