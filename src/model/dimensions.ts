/**
 * Dressage-size warmblood and an average adult rider.
 *
 * Positions are horizontal meters from the muzzle toward the tail. That is the
 * axis a camera walks around. They are a straight photographic model, not a
 * tracing of the spine.
 *
 * Horse
 * - Withers 1.65 m is about 16.1 hands (1 hand = 4 in = 0.1016 m), inside the
 *   16–17 hh range this tool is built for.
 * - Muzzle to point of buttock is 2.45 m, inside the 2.4–2.5 m nose-to-tail
 *   length. Conformation texts take point-of-shoulder to point-of-buttock as
 *   about equal to withers height; the extra length here is the head and the
 *   neck's forward reach.
 * - Head length 0.64 m is a bit under two-fifths of withers height, the usual
 *   proportion quoted for a riding horse.
 * - The eye sits 0.38 m from the muzzle along the face (Peter Goody, Horse Anatomy).
 *   That 0.38 m is the face length used for head carriage, not a horizontal gap.
 * - Withers are placed 1.10 m back from the muzzle when the face is horizontal.
 *
 * Rider
 * - The eye/torso reference is 0.20 m behind the withers, in the saddle rather
 *   than over the withers (dressage seat: ear, shoulder, hip, and heel aligned).
 * - Seated eye height for an average adult is modeled as 0.75 m above the
 *   withers. Sitting eye height above a seat is on the order of 0.74–0.80 m
 *   (Pheasant & Haslegrave, Bodyspace); the saddle and the dip of the back
 *   roughly cancel, so withers + 0.75 m stands in for the mounted eye.
 *
 * Vertical gaps change straight-line distance by about a centimeter or two at
 * show distances. The in-focus check uses distance along the camera axis.
 * Heights stay in the model so that slant range can be checked, and so a later
 * side view has something to draw.
 */

export const HORSE = {
  withersHeightM: 1.65,
  noseToHindquartersM: 2.45,
  headLengthM: 0.64,
  eyeFromNoseM: 0.38,
  withersFromNoseM: 1.1,
  noseHeightM: 1.45,
  eyeHeightM: 1.7,
  hindquartersHeightM: 1.5,
} as const

export const RIDER = {
  /** Meters behind the withers, toward the tail. */
  setbackFromWithersM: 0.2,
  /** Eye height above the withers. */
  eyeAboveWithersM: 0.75,
} as const

/** Top-down silhouette, meters. Drawing only. */
export const SILHOUETTE = {
  bodyCenterFromNoseM: 1.55,
  bodyHalfLengthM: 0.78,
  bodyHalfWidthM: 0.28,
  headCenterFromNoseM: 0.32,
  headHalfLengthM: 0.3,
  headHalfWidthM: 0.11,
  riderRadiusM: 0.16,
} as const

export type LandmarkId = 'nose' | 'horseEye' | 'rider' | 'hindquarters'

export interface Landmark {
  id: LandmarkId
  label: string
  /** Lower-case noun phrase for sentences: "the rider". */
  sentence: string
  alongM: number
  heightM: number
}

/** Face angle from vertical. 0° is a vertical face; 90° is a horizontal face. */
export const DEFAULT_FACE_ANGLE_DEG = 10

export const FACE_PRESETS = [
  { id: 'bit', label: 'On the bit', angleDeg: 10 },
  { id: 'relaxed', label: 'Relaxed', angleDeg: 30 },
  { id: 'stretched', label: 'Stretched', angleDeg: 55 },
] as const

/**
 * Horizontal distance from the eye forward to the nose.
 * A vertical face puts the nose almost under the eye; the gap grows as the
 * face tips toward horizontal: eye-to-muzzle × sin(angle from vertical).
 */
export interface HorseSize {
  /** Nose to hindquarters, meters. Default is the 2.45 m warmblood. */
  bodyLengthM: number
  /** Rider setback behind the withers, meters. */
  riderSetbackM: number
}

export const DEFAULT_HORSE_SIZE: HorseSize = {
  bodyLengthM: HORSE.noseToHindquartersM,
  riderSetbackM: RIDER.setbackFromWithersM,
}

export function bodyScale(size: HorseSize): number {
  return size.bodyLengthM / HORSE.noseToHindquartersM
}

export function horizontalEyeToNoseM(
  faceAngleFromVerticalDeg: number,
  size: HorseSize = DEFAULT_HORSE_SIZE,
): number {
  const angle = Math.min(80, Math.max(0, faceAngleFromVerticalDeg))
  return HORSE.eyeFromNoseM * bodyScale(size) * Math.sin((angle * Math.PI) / 180)
}

export function landmarksForCarriage(
  faceAngleFromVerticalDeg: number,
  size: HorseSize = DEFAULT_HORSE_SIZE,
): Landmark[] {
  const scale = bodyScale(size)
  const eyeFromNoseM = HORSE.eyeFromNoseM * scale
  const noseAlongM = eyeFromNoseM - horizontalEyeToNoseM(faceAngleFromVerticalDeg, size)
  return [
    {
      id: 'nose',
      label: 'Nose',
      sentence: 'the nose',
      alongM: noseAlongM,
      heightM: HORSE.noseHeightM,
    },
    {
      id: 'horseEye',
      label: "Horse's eye",
      sentence: "the horse's eye",
      alongM: eyeFromNoseM,
      heightM: HORSE.eyeHeightM,
    },
    {
      id: 'rider',
      label: 'Rider',
      sentence: 'the rider',
      alongM: HORSE.withersFromNoseM * scale + size.riderSetbackM,
      heightM: HORSE.withersHeightM + RIDER.eyeAboveWithersM,
    },
    {
      id: 'hindquarters',
      label: 'Hindquarters',
      sentence: 'the hindquarters',
      alongM: size.bodyLengthM,
      heightM: HORSE.hindquartersHeightM,
    },
  ]
}

/** Default shot: on the bit, about 10° from vertical. */
export const LANDMARKS: readonly Landmark[] = landmarksForCarriage(DEFAULT_FACE_ANGLE_DEG)

export function landmark(id: LandmarkId, points: readonly Landmark[] = LANDMARKS): Landmark {
  const found = points.find((item) => item.id === id)
  if (!found) throw new Error(`Unknown landmark ${id}`)
  return found
}

/** Height of a point on the body axis, interpolated between landmarks. */
export function heightAtAlongM(alongM: number, points: readonly Landmark[] = LANDMARKS): number {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) return HORSE.withersHeightM
  if (alongM <= first.alongM) return first.heightM
  if (alongM >= last.alongM) return last.heightM
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (!a || !b) continue
    if (alongM >= a.alongM && alongM <= b.alongM) {
      const span = b.alongM - a.alongM
      const t = span === 0 ? 0 : (alongM - a.alongM) / span
      return a.heightM + t * (b.heightM - a.heightM)
    }
  }
  return first.heightM
}
