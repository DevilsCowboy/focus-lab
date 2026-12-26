/**
 * Minimum shutter to keep motion blur inside the circle of confusion.
 *
 * A subject moving across the frame at v m/s, distance s meters, focal length
 * f millimeters, paints the sensor at about (f / (s × 1000)) × v × 1000 mm/s.
 * Blur stays within the circle of confusion c when
 *
 *   t ≤ c × s / (f × v_across)
 *
 * Angle 0° is head-on: travel is toward or away from the camera, so the
 * across-frame part of the body speed is small. Angle 90° is side-on, and
 * the full speed crosses the frame. Motion toward the camera changes size
 * more than it streaks the picture, so the table uses the across-frame part.
 *
 * Hooves swing faster than the body. Clayton has said the peak hoof speed is
 * about twice the horse's speed. The table therefore sizes the shutter for
 * the legs, not the torso. Even head-on, a hoof still rises and falls in the
 * frame, so a floor keeps that vertical travel in the blur budget.
 */

export type GaitId = 'halt' | 'walk' | 'trot' | 'canter' | 'extended'

export interface Gait {
  id: GaitId
  label: string
  /** Approximate body speed, meters per second. Halt is zero. */
  speedMps: number
}

/**
 * Cited approximate speeds. Walk 1.7 m/s sits on Clayton's medium walk
 * (1.73 m/s). Trot 4 m/s sits between working (3.61) and medium (4.47).
 * Canter 5.5 m/s sits between medium (4.90) and extended canter (5.97).
 * Extended 7 m/s is a fast gallop above dressage extended canter.
 */
export const GAITS: readonly Gait[] = [
  { id: 'halt', label: 'Halt', speedMps: 0 },
  { id: 'walk', label: 'Walk', speedMps: 1.7 },
  { id: 'trot', label: 'Trot', speedMps: 4 },
  { id: 'canter', label: 'Canter', speedMps: 5.5 },
  { id: 'extended', label: 'Extended', speedMps: 7 },
]

/** Peak hoof speed relative to body speed. */
export const HOOF_SPEED_FACTOR = 2

/**
 * Head-on, body travel is along the camera axis. Hoof rise and fall still
 * cross the frame. This floor is the share of leg speed treated as
 * across-frame when the horse comes straight at the camera.
 */
export const HEAD_ON_LEG_FRACTION = 0.4

export interface ShutterInput {
  focalLengthMm: number
  subjectDistanceM: number
  angleDeg: number
  cocMm: number
  gaitSpeedMps: number
}

/** Across-frame speed used for the blur budget, including the leg factor. */
export function blurSpeedMps(gaitSpeedMps: number, angleDeg: number): number {
  if (!(gaitSpeedMps > 0)) return 0
  const radians = (angleDeg * Math.PI) / 180
  const across = Math.abs(Math.sin(radians))
  const projected = Math.max(across, HEAD_ON_LEG_FRACTION)
  return gaitSpeedMps * HOOF_SPEED_FACTOR * projected
}

/**
 * Longest shutter, in seconds, that keeps the blur at or under the circle
 * of confusion. Null when the gait is a halt and subject motion is zero.
 */
export function maxShutterSeconds(input: ShutterInput): number | null {
  const { focalLengthMm, subjectDistanceM, angleDeg, cocMm, gaitSpeedMps } = input
  if (!(focalLengthMm > 0) || !(subjectDistanceM > 0) || !(cocMm > 0)) {
    throw new Error('Shutter inputs must be positive')
  }
  const speed = blurSpeedMps(gaitSpeedMps, angleDeg)
  if (!(speed > 0)) return null
  return (cocMm * subjectDistanceM) / (focalLengthMm * speed)
}

/** Handheld rule of thumb: shutter no slower than 1 / focal length. */
export function handheldShutterSeconds(focalLengthMm: number): number {
  if (!(focalLengthMm > 0)) throw new Error('Focal length must be positive')
  return 1 / focalLengthMm
}

export function shutterIsFastEnough(currentSeconds: number, requiredSeconds: number | null): boolean {
  if (!(currentSeconds > 0)) return false
  if (requiredSeconds === null) return true
  return currentSeconds <= requiredSeconds + 1e-12
}

export function formatShutterSeconds(seconds: number | null): string {
  if (seconds === null) return 'Any'
  if (!(seconds > 0) || !Number.isFinite(seconds)) return '—'
  if (seconds >= 1) return `${seconds.toFixed(1)} s`
  const denom = Math.max(1, Math.round(1 / seconds))
  return `1/${denom}`
}
