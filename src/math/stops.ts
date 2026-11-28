/** Engraved 1/3-stop f-numbers, the values cameras and DoF charts actually use. */
export const THIRD_STOPS: readonly number[] = [
  1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3,
  7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22, 25, 29, 32,
]

export const SHUTTER_SPEEDS: readonly { seconds: number; label: string }[] = [
  { seconds: 1 / 8000, label: '1/8000' },
  { seconds: 1 / 4000, label: '1/4000' },
  { seconds: 1 / 2000, label: '1/2000' },
  { seconds: 1 / 1000, label: '1/1000' },
  { seconds: 1 / 500, label: '1/500' },
  { seconds: 1 / 250, label: '1/250' },
  { seconds: 1 / 125, label: '1/125' },
  { seconds: 1 / 60, label: '1/60' },
  { seconds: 1 / 30, label: '1/30' },
]

export const ISO_VALUES: readonly number[] = [
  64, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600,
]

/** Stops the lens can actually set: nothing wider than its maximum aperture. */
export function stopsAtLeast(minFNumber: number): number[] {
  const allowed = THIRD_STOPS.filter((stop) => stop + 1e-9 >= minFNumber)
  const narrowest = THIRD_STOPS[THIRD_STOPS.length - 1]
  if (allowed.length === 0 && narrowest !== undefined) return [narrowest]
  return allowed
}

/** Closest allowed stop. On a tie, pick the narrower one (larger f-number). */
export function nearestStop(fNumber: number, allowed: readonly number[]): number {
  const first = allowed[0]
  if (first === undefined) return fNumber
  let best = first
  let bestDistance = Math.abs(first - fNumber)
  for (const stop of allowed) {
    const distance = Math.abs(stop - fNumber)
    if (distance < bestDistance - 1e-9 || (Math.abs(distance - bestDistance) <= 1e-9 && stop > best)) {
      best = stop
      bestDistance = distance
    }
  }
  return best
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}
