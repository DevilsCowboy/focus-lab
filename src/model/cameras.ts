export interface CameraBody {
  id: string
  label: string
  sensorWidthMm: number
  sensorHeightMm: number
  /** Crop note shown in the camera section. */
  formatLabel: string
}

/**
 * Sensor sizes from the manufacturer specifications as reported on each
 * camera's Wikipedia infobox (Nikon D850, Z9, Z8, Z6 III, D780, D500;
 * Canon EOS R5; Sony α7 IV), checked November 2026.
 * D500 is Nikon DX, a 1.5× crop.
 */
export const CAMERAS: readonly CameraBody[] = [
  {
    id: 'd850',
    label: 'Nikon D850',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'FX',
  },
  {
    id: 'z9',
    label: 'Nikon Z9',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'FX',
  },
  {
    id: 'z8',
    label: 'Nikon Z8',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'FX',
  },
  {
    id: 'z6iii',
    label: 'Nikon Z6 III',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'FX',
  },
  {
    id: 'd780',
    label: 'Nikon D780',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'FX',
  },
  {
    id: 'd500',
    label: 'Nikon D500 (DX, 1.5×)',
    sensorWidthMm: 23.5,
    sensorHeightMm: 15.7,
    formatLabel: 'DX · 1.5×',
  },
  {
    id: 'r5',
    label: 'Canon R5',
    sensorWidthMm: 36,
    sensorHeightMm: 24,
    formatLabel: 'Full frame',
  },
  {
    id: 'a7iv',
    label: 'Sony A7 IV',
    sensorWidthMm: 35.9,
    sensorHeightMm: 23.9,
    formatLabel: 'Full frame',
  },
  {
    id: 'custom',
    label: 'Custom',
    sensorWidthMm: 36,
    sensorHeightMm: 24,
    formatLabel: 'Custom',
  },
]

export function cameraById(id: string): CameraBody | undefined {
  return CAMERAS.find((camera) => camera.id === id)
}
