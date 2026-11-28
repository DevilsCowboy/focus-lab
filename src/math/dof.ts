/**
 * Depth of field from the standard geometric formulas.
 *
 * Circle of confusion: c = sensor diagonal / 1500.
 * Full-frame sensors land near 0.029 mm (charts often round that to 0.030 mm).
 * The D500's DX sensor lands near 0.019 mm (charts often round DX to 0.020 mm).
 *
 * Hyperfocal distance, definition that includes one focal length
 * (Wikipedia "Hyperfocal distance", definition 1; Greenleaf 1950 via DOFMaster):
 *
 *   H = f² / (N c) + f
 *
 * Near and far limits of acceptable sharpness (same sources; Ray, Applied
 * Photographic Optics, gives the same geometric model):
 *
 *   near = s (H − f) / (H + s − 2f)
 *   far  = s (H − f) / (H − s)    when s < H, otherwise infinity
 *
 * f, c, and the internal distances are millimeters. s is passed in meters so
 * callers can stay in field units. H below is the millimeter hyperfocal.
 *
 * An algebraically identical pair uses H' = f² / (N c) without the added
 * focal length:
 *
 *   near = H' s / (H' + s − f)
 *   far  = H' s / (H' − (s − f))
 */

export interface DofInput {
  focalLengthMm: number
  fNumber: number
  cocMm: number
  subjectDistanceM: number
}

export interface DofResult {
  hyperfocalM: number
  nearM: number
  /** Null when the far limit is infinity (subject at or beyond the hyperfocal distance). */
  farM: number | null
  /** Null when the far limit is infinity. */
  totalM: number | null
}

export function circleOfConfusionMm(sensorWidthMm: number, sensorHeightMm: number): number {
  return Math.hypot(sensorWidthMm, sensorHeightMm) / 1500
}

export function hyperfocalMm(focalLengthMm: number, fNumber: number, cocMm: number): number {
  return (focalLengthMm * focalLengthMm) / (fNumber * cocMm) + focalLengthMm
}

export function depthOfField(input: DofInput): DofResult {
  const { focalLengthMm, fNumber, cocMm, subjectDistanceM } = input
  if (!(focalLengthMm > 0) || !(fNumber > 0) || !(cocMm > 0) || !(subjectDistanceM > 0)) {
    throw new Error('Depth of field inputs must be positive')
  }
  const subjectMm = subjectDistanceM * 1000
  const hyperfocal = hyperfocalMm(focalLengthMm, fNumber, cocMm)
  const nearMm = (subjectMm * (hyperfocal - focalLengthMm)) / (hyperfocal + subjectMm - 2 * focalLengthMm)
  const beyondHyperfocal = subjectMm >= hyperfocal
  const farMm = beyondHyperfocal
    ? null
    : (subjectMm * (hyperfocal - focalLengthMm)) / (hyperfocal - subjectMm)
  return {
    hyperfocalM: hyperfocal / 1000,
    nearM: nearMm / 1000,
    farM: farMm === null ? null : farMm / 1000,
    totalM: farMm === null ? null : (farMm - nearMm) / 1000,
  }
}
