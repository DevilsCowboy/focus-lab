export interface LensPreset {
  id: string
  label: string
  minFocalMm: number
  maxFocalMm: number
  /** Widest aperture as an f-number. f/2.8 is 2.8. */
  maxAperture: number
}

export const LENSES: readonly LensPreset[] = [
  {
    id: '70-200-2.8',
    label: '70–200 mm f/2.8',
    minFocalMm: 70,
    maxFocalMm: 200,
    maxAperture: 2.8,
  },
  {
    id: 'custom',
    label: 'Custom lens',
    minFocalMm: 70,
    maxFocalMm: 200,
    maxAperture: 2.8,
  },
]

export function lensById(id: string): LensPreset | undefined {
  return LENSES.find((lens) => lens.id === id)
}
