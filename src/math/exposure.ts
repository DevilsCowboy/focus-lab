/**
 * Starting ISO from tabulated EV100 values.
 *
 * EV at ISO 100 is log2(N² / t). A scene EV and a chosen f-stop and shutter
 * imply
 *
 *   ISO = 100 × 2^(EV_settings − EV_scene)
 *
 * Sunny 16 is the EV 15 row: f/16 at 1/ISO seconds in full sun.
 * These are estimates. Check a meter.
 */

export type LightingId = 'fullSun' | 'partialShade' | 'fullShade' | 'overcast' | 'indoor'
export type ShadowId = 'none' | 'partial' | 'full'

export interface LightingOption {
  id: LightingId
  label: string
  /** Scene EV at ISO 100, before the shadow adjustment. */
  ev100: number
}

export interface ShadowOption {
  id: ShadowId
  label: string
}

/**
 * EV100 values from the Wikipedia / ANSI table:
 * full sun 15, hazy / partial shade 14, open shade 12, heavy overcast 12.
 * Indoor arena uses EV 8, the low end of Wikipedia's indoor sports row,
 * which matches a lit arena far better than daylight.
 */
export const LIGHTING: readonly LightingOption[] = [
  { id: 'fullSun', label: 'Full sun', ev100: 15 },
  { id: 'partialShade', label: 'Partial shade', ev100: 14 },
  { id: 'fullShade', label: 'Full shade', ev100: 12 },
  { id: 'overcast', label: 'Overcast', ev100: 12 },
  { id: 'indoor', label: 'Indoor arena', ev100: 8 },
]

export const SHADOWS: readonly ShadowOption[] = [
  { id: 'none', label: 'No shadows' },
  { id: 'partial', label: 'Partial shadows' },
  { id: 'full', label: 'Full shadows' },
]

export function lightingById(id: string): LightingOption {
  return LIGHTING.find((item) => item.id === id) ?? LIGHTING[0]!
}

export function shadowById(id: string): ShadowOption {
  return SHADOWS.find((item) => item.id === id) ?? SHADOWS[0]!
}

/**
 * Shadow drop on top of the lighting row.
 * Full sun with full shadows is treated as open shade: EV 15 − 3 = 12.
 * Overcast and indoor already have weak or no sun shadows, so the drop is smaller.
 */
export function shadowDropEv(lighting: LightingId, shadows: ShadowId): number {
  if (shadows === 'none') return 0
  const outdoorSun = lighting === 'fullSun' || lighting === 'partialShade' || lighting === 'fullShade'
  if (shadows === 'partial') return outdoorSun ? 1 : 0.5
  return outdoorSun ? 3 : 1
}

export function sceneEv100(lighting: LightingId, shadows: ShadowId): number {
  return lightingById(lighting).ev100 - shadowDropEv(lighting, shadows)
}

/** EV of the camera settings at ISO 100. */
export function settingsEv100(fNumber: number, shutterSeconds: number): number {
  if (!(fNumber > 0) || !(shutterSeconds > 0)) throw new Error('Exposure settings must be positive')
  return Math.log2((fNumber * fNumber) / shutterSeconds)
}

export function suggestedIso(args: {
  lighting: LightingId
  shadows: ShadowId
  fNumber: number
  shutterSeconds: number
}): number {
  const evSettings = settingsEv100(args.fNumber, args.shutterSeconds)
  const evScene = sceneEv100(args.lighting, args.shadows)
  return 100 * 2 ** (evSettings - evScene)
}

/** Closest ISO from the camera list. On a tie, pick the higher ISO. */
export function nearestIso(iso: number, allowed: readonly number[]): number {
  const first = allowed[0]
  if (first === undefined) return iso
  let best = first
  let bestDistance = Math.abs(Math.log2(first / iso))
  for (const value of allowed) {
    const distance = Math.abs(Math.log2(value / iso))
    if (distance < bestDistance - 1e-9 || (Math.abs(distance - bestDistance) <= 1e-9 && value > best)) {
      best = value
      bestDistance = distance
    }
  }
  return best
}
