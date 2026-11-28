export const METERS_PER_FOOT = 0.3048

export type DistanceUnit = 'm' | 'ft'

export function metersToFeet(meters: number): number {
  return meters / METERS_PER_FOOT
}

export function feetToMeters(feet: number): number {
  return feet * METERS_PER_FOOT
}

export function formatDistance(meters: number, unit: DistanceUnit): string {
  if (!Number.isFinite(meters)) return '∞'
  if (unit === 'ft') {
    const feet = metersToFeet(meters)
    const digits = feet >= 100 ? 0 : 1
    return `${feet.toFixed(digits)} ft`
  }
  const digits = meters >= 100 ? 1 : 2
  return `${meters.toFixed(digits)} m`
}

export function formatFStop(fNumber: number): string {
  const tenths = Math.round(fNumber * 10) / 10
  const text = Number.isInteger(tenths) ? tenths.toFixed(0) : tenths.toFixed(1)
  return `f/${text}`
}

export function formatFocalLength(mm: number): string {
  return `${Math.round(mm)} mm`
}

export function formatCoc(mm: number): string {
  return `${mm.toFixed(4)} mm`
}

/** "0.46 m behind the horse's eye" / "0.20 m toward the nose". */
export function formatOffsetFromEye(offsetM: number, unit: DistanceUnit): string {
  if (Math.abs(offsetM) < 0.005) return "On the horse's eye"
  const distance = formatDistance(Math.abs(offsetM), unit)
  if (offsetM > 0) return `${distance} behind the horse's eye`
  return `${distance} toward the nose`
}
