/**
 * Camera bodies and lenses. Sensor width and height are the manufacturer
 * figures (millimeters). Circle of confusion is always the diagonal / 1500,
 * computed at use time, not stored here.
 *
 * Sources, checked against published spec sheets and the matching Wikipedia
 * specification tables: Nikon Imaging (FX 35.9×23.9, DX 23.5×15.7), Canon
 * (full frame 36×24 or 35.9×23.9, APS-C 22.3×14.8 or 22.3×14.9), Sony (α7 IV
 * 35.9×23.9, α7R V 35.7×23.8, α1 35.9×24.0, α9 III 35.6×23.8, α6700
 * 23.3×15.5), Fujifilm (X 23.5×15.6, GFX 43.8×32.9), Panasonic (S 35.6×23.8,
 * Micro Four Thirds 17.3×13.0), OM System (17.4×13.0), Ricoh Imaging Pentax
 * (K-1 II 35.9×24.0, K-3 III 23.5×15.6), Leica (M11 / SL3 / Q3 36×24),
 * Hasselblad (X2D 43.8×32.9). Lens names, ranges, and maximum apertures are
 * the makers' current optical formulas.
 */

export type BodyKind = 'dslr' | 'mirrorless'

export interface CameraBody {
  id: string
  maker: string
  model: string
  label: string
  kind: BodyKind | 'custom'
  /** Native mount. Fixed-lens bodies use "Fixed lens". */
  mount: string
  sensorWidthMm: number
  sensorHeightMm: number
  formatLabel: string
}

export interface LensPreset {
  id: string
  maker: string
  mount: string
  label: string
  minFocalMm: number
  maxFocalMm: number
  /** Widest f-number at the short end. */
  maxAperture: number
  /** Widest f-number at the long end, when the zoom is not constant. */
  maxApertureLong?: number
}

export const DEFAULT_CAMERA_ID = 'd850'
export const DEFAULT_LENS_ID = 'nikkor-afs-70-200-28e'

function body(
  id: string,
  maker: string,
  model: string,
  kind: BodyKind,
  mount: string,
  sensorWidthMm: number,
  sensorHeightMm: number,
  formatLabel: string,
): CameraBody {
  return { id, maker, model, label: `${maker} ${model}`, kind, mount, sensorWidthMm, sensorHeightMm, formatLabel }
}

const FX = 'FX'
const DX = 'DX · 1.5×'
const FF = 'Full frame'
const CANON_C = 'APS-C · 1.6×'
const APS = 'APS-C · 1.5×'
const MFT = 'Micro Four Thirds'
const MF = 'Medium format'

export const CAMERAS: readonly CameraBody[] = [
  body('d6', 'Nikon', 'D6', 'dslr', 'Nikon F', 35.9, 23.9, FX),
  body('d850', 'Nikon', 'D850', 'dslr', 'Nikon F', 35.9, 23.9, FX),
  body('d780', 'Nikon', 'D780', 'dslr', 'Nikon F', 35.9, 23.9, FX),
  body('d750', 'Nikon', 'D750', 'dslr', 'Nikon F', 35.9, 24, FX),
  body('d500', 'Nikon', 'D500', 'dslr', 'Nikon F', 23.5, 15.7, DX),
  body('d7500', 'Nikon', 'D7500', 'dslr', 'Nikon F', 23.5, 15.7, DX),
  body('1dx3', 'Canon', 'EOS-1D X Mark III', 'dslr', 'Canon EF', 36, 24, FF),
  body('5d4', 'Canon', 'EOS 5D Mark IV', 'dslr', 'Canon EF', 36, 24, FF),
  body('6d2', 'Canon', 'EOS 6D Mark II', 'dslr', 'Canon EF', 35.9, 24, FF),
  body('90d', 'Canon', 'EOS 90D', 'dslr', 'Canon EF', 22.3, 14.8, CANON_C),
  body('k1ii', 'Pentax', 'K-1 Mark II', 'dslr', 'Pentax K', 35.9, 24, FF),
  body('k3iii', 'Pentax', 'K-3 Mark III', 'dslr', 'Pentax K', 23.5, 15.6, APS),

  body('z9', 'Nikon', 'Z9', 'mirrorless', 'Nikon Z', 35.9, 23.9, FX),
  body('z8', 'Nikon', 'Z8', 'mirrorless', 'Nikon Z', 35.9, 23.9, FX),
  body('z7ii', 'Nikon', 'Z7 II', 'mirrorless', 'Nikon Z', 35.9, 23.9, FX),
  body('z6iii', 'Nikon', 'Z6 III', 'mirrorless', 'Nikon Z', 35.9, 23.9, FX),
  body('zf', 'Nikon', 'Zf', 'mirrorless', 'Nikon Z', 35.9, 23.9, FX),
  body('z50ii', 'Nikon', 'Z50 II', 'mirrorless', 'Nikon Z', 23.5, 15.7, DX),
  body('zfc', 'Nikon', 'Zfc', 'mirrorless', 'Nikon Z', 23.5, 15.7, DX),
  body('r1', 'Canon', 'EOS R1', 'mirrorless', 'Canon RF', 36, 24, FF),
  body('r5ii', 'Canon', 'EOS R5 Mark II', 'mirrorless', 'Canon RF', 36, 24, FF),
  body('r5', 'Canon', 'EOS R5', 'mirrorless', 'Canon RF', 36, 24, FF),
  body('r3', 'Canon', 'EOS R3', 'mirrorless', 'Canon RF', 36, 24, FF),
  body('r6ii', 'Canon', 'EOS R6 Mark II', 'mirrorless', 'Canon RF', 35.9, 23.9, FF),
  body('r8', 'Canon', 'EOS R8', 'mirrorless', 'Canon RF', 35.9, 23.9, FF),
  body('r7', 'Canon', 'EOS R7', 'mirrorless', 'Canon RF', 22.3, 14.8, CANON_C),
  body('r10', 'Canon', 'EOS R10', 'mirrorless', 'Canon RF', 22.3, 14.9, CANON_C),
  body('a1', 'Sony', 'α1', 'mirrorless', 'Sony E', 35.9, 24, FF),
  body('a9iii', 'Sony', 'α9 III', 'mirrorless', 'Sony E', 35.6, 23.8, FF),
  body('a7rv', 'Sony', 'α7R V', 'mirrorless', 'Sony E', 35.7, 23.8, FF),
  body('a7iv', 'Sony', 'α7 IV', 'mirrorless', 'Sony E', 35.9, 23.9, FF),
  body('a7cii', 'Sony', 'α7C II', 'mirrorless', 'Sony E', 35.9, 23.9, FF),
  body('a6700', 'Sony', 'α6700', 'mirrorless', 'Sony E', 23.3, 15.5, APS),
  body('xt5', 'Fujifilm', 'X-T5', 'mirrorless', 'Fujifilm X', 23.5, 15.6, APS),
  body('xh2', 'Fujifilm', 'X-H2', 'mirrorless', 'Fujifilm X', 23.5, 15.6, APS),
  body('xh2s', 'Fujifilm', 'X-H2S', 'mirrorless', 'Fujifilm X', 23.5, 15.6, APS),
  body('x100vi', 'Fujifilm', 'X100VI', 'mirrorless', 'Fixed lens', 23.5, 15.6, APS),
  body('gfx100ii', 'Fujifilm', 'GFX 100 II', 'mirrorless', 'Fujifilm G', 43.8, 32.9, MF),
  body('gfx100sii', 'Fujifilm', 'GFX 100S II', 'mirrorless', 'Fujifilm G', 43.8, 32.9, MF),
  body('s1rii', 'Panasonic', 'Lumix S1R II', 'mirrorless', 'L-Mount', 35.6, 23.8, FF),
  body('s5ii', 'Panasonic', 'Lumix S5 II', 'mirrorless', 'L-Mount', 35.6, 23.8, FF),
  body('s9', 'Panasonic', 'Lumix S9', 'mirrorless', 'L-Mount', 35.6, 23.8, FF),
  body('gh7', 'Panasonic', 'Lumix GH7', 'mirrorless', 'Micro Four Thirds', 17.3, 13, MFT),
  body('g9ii', 'Panasonic', 'Lumix G9 II', 'mirrorless', 'Micro Four Thirds', 17.3, 13, MFT),
  body('om1ii', 'OM System', 'OM-1 Mark II', 'mirrorless', 'Micro Four Thirds', 17.4, 13, MFT),
  body('om5', 'OM System', 'OM-5', 'mirrorless', 'Micro Four Thirds', 17.4, 13, MFT),
  body('m11', 'Leica', 'M11', 'mirrorless', 'Leica M', 36, 24, FF),
  body('sl3', 'Leica', 'SL3', 'mirrorless', 'L-Mount', 36, 24, FF),
  body('q3', 'Leica', 'Q3', 'mirrorless', 'Fixed lens', 36, 24, FF),
  body('x2d', 'Hasselblad', 'X2D 100C', 'mirrorless', 'Hasselblad X', 43.8, 32.9, MF),
  body('fpl', 'Sigma', 'fp L', 'mirrorless', 'L-Mount', 36, 24, FF),
  {
    id: 'custom',
    maker: 'Custom',
    model: 'Custom',
    label: 'Custom',
    kind: 'custom',
    mount: 'Custom',
    sensorWidthMm: 36,
    sensorHeightMm: 24,
    formatLabel: 'Custom',
  },
]

function lens(
  id: string,
  maker: string,
  mount: string,
  label: string,
  minFocalMm: number,
  maxFocalMm: number,
  maxAperture: number,
  maxApertureLong?: number,
): LensPreset {
  return { id, maker, mount, label, minFocalMm, maxFocalMm, maxAperture, maxApertureLong }
}

export const LENSES: readonly LensPreset[] = [
  lens('nikkor-afs-70-200-28e', 'Nikon', 'Nikon F', 'AF-S 70–200mm f/2.8E FL ED VR', 70, 200, 2.8),
  lens('nikkor-afs-24-70-28e', 'Nikon', 'Nikon F', 'AF-S 24–70mm f/2.8E ED VR', 24, 70, 2.8),
  lens('nikkor-afs-14-24-28', 'Nikon', 'Nikon F', 'AF-S 14–24mm f/2.8G ED', 14, 24, 2.8),
  lens('nikkor-afs-85-14', 'Nikon', 'Nikon F', 'AF-S 85mm f/1.4G', 85, 85, 1.4),
  lens('nikkor-afs-300-28', 'Nikon', 'Nikon F', 'AF-S 300mm f/2.8G ED VR II', 300, 300, 2.8),
  lens('nikkor-afs-400-28e', 'Nikon', 'Nikon F', 'AF-S 400mm f/2.8E FL ED VR', 400, 400, 2.8),
  lens('nikkor-dx-17-55', 'Nikon', 'Nikon F', 'AF-S DX 17–55mm f/2.8G', 17, 55, 2.8),

  lens('nikkor-z-70-200-28', 'Nikon', 'Nikon Z', 'Z 70–200mm f/2.8 VR S', 70, 200, 2.8),
  lens('nikkor-z-24-70-28', 'Nikon', 'Nikon Z', 'Z 24–70mm f/2.8 S', 24, 70, 2.8),
  lens('nikkor-z-85-12', 'Nikon', 'Nikon Z', 'Z 85mm f/1.2 S', 85, 85, 1.2),
  lens('nikkor-z-400-28', 'Nikon', 'Nikon Z', 'Z 400mm f/2.8 TC VR S', 400, 400, 2.8),
  lens('nikkor-z-100-400', 'Nikon', 'Nikon Z', 'Z 100–400mm f/4.5–5.6 VR S', 100, 400, 4.5, 5.6),
  lens('nikkor-z-180-600', 'Nikon', 'Nikon Z', 'Z 180–600mm f/5.6–6.3 VR', 180, 600, 5.6, 6.3),

  lens('ef-70-200-28', 'Canon', 'Canon EF', 'EF 70–200mm f/2.8L IS III USM', 70, 200, 2.8),
  lens('ef-24-70-28', 'Canon', 'Canon EF', 'EF 24–70mm f/2.8L II USM', 24, 70, 2.8),
  lens('ef-85-14', 'Canon', 'Canon EF', 'EF 85mm f/1.4L IS USM', 85, 85, 1.4),
  lens('ef-400-28', 'Canon', 'Canon EF', 'EF 400mm f/2.8L IS III USM', 400, 400, 2.8),
  lens('ef-100-400', 'Canon', 'Canon EF', 'EF 100–400mm f/4.5–5.6L IS II', 100, 400, 4.5, 5.6),

  lens('rf-70-200-28', 'Canon', 'Canon RF', 'RF 70–200mm f/2.8L IS USM', 70, 200, 2.8),
  lens('rf-24-70-28', 'Canon', 'Canon RF', 'RF 24–70mm f/2.8L IS USM', 24, 70, 2.8),
  lens('rf-28-70-2', 'Canon', 'Canon RF', 'RF 28–70mm f/2L USM', 28, 70, 2),
  lens('rf-85-12', 'Canon', 'Canon RF', 'RF 85mm f/1.2L USM', 85, 85, 1.2),
  lens('rf-100-500', 'Canon', 'Canon RF', 'RF 100–500mm f/4.5–7.1L IS', 100, 500, 4.5, 7.1),
  lens('rf-400-28', 'Canon', 'Canon RF', 'RF 400mm f/2.8L IS USM', 400, 400, 2.8),

  lens('fe-70-200-28-ii', 'Sony', 'Sony E', 'FE 70–200mm f/2.8 GM OSS II', 70, 200, 2.8),
  lens('fe-24-70-28-ii', 'Sony', 'Sony E', 'FE 24–70mm f/2.8 GM II', 24, 70, 2.8),
  lens('fe-50-12', 'Sony', 'Sony E', 'FE 50mm f/1.2 GM', 50, 50, 1.2),
  lens('fe-135-18', 'Sony', 'Sony E', 'FE 135mm f/1.8 GM', 135, 135, 1.8),
  lens('fe-300-28', 'Sony', 'Sony E', 'FE 300mm f/2.8 GM OSS', 300, 300, 2.8),
  lens('fe-100-400', 'Sony', 'Sony E', 'FE 100–400mm f/4.5–5.6 GM', 100, 400, 4.5, 5.6),
  lens('fe-200-600', 'Sony', 'Sony E', 'FE 200–600mm f/5.6–6.3 G', 200, 600, 5.6, 6.3),

  lens('xf-50-140', 'Fujifilm', 'Fujifilm X', 'XF 50–140mm f/2.8 R LM OIS WR', 50, 140, 2.8),
  lens('xf-16-55', 'Fujifilm', 'Fujifilm X', 'XF 16–55mm f/2.8 R LM WR II', 16, 55, 2.8),
  lens('xf-56-12', 'Fujifilm', 'Fujifilm X', 'XF 56mm f/1.2 R WR', 56, 56, 1.2),
  lens('xf-90-2', 'Fujifilm', 'Fujifilm X', 'XF 90mm f/2 R LM WR', 90, 90, 2),
  lens('xf-100-400', 'Fujifilm', 'Fujifilm X', 'XF 100–400mm f/4.5–5.6 R LM OIS', 100, 400, 4.5, 5.6),
  lens('xf-23-2', 'Fujifilm', 'Fixed lens', 'X100VI 23mm f/2', 23, 23, 2),

  lens('gf-110-2', 'Fujifilm', 'Fujifilm G', 'GF 110mm f/2 R LM WR', 110, 110, 2),
  lens('gf-45-100', 'Fujifilm', 'Fujifilm G', 'GF 45–100mm f/4 R LM OIS WR', 45, 100, 4),
  lens('gf-250-4', 'Fujifilm', 'Fujifilm G', 'GF 250mm f/4 R LM OIS WR', 250, 250, 4),

  lens('s-pro-70-200', 'Panasonic', 'L-Mount', 'Lumix S PRO 70–200mm f/2.8', 70, 200, 2.8),
  lens('s-pro-24-70', 'Panasonic', 'L-Mount', 'Lumix S PRO 24–70mm f/2.8', 24, 70, 2.8),
  lens('s-70-300', 'Panasonic', 'L-Mount', 'Lumix S 70–300mm f/4.5–5.6', 70, 300, 4.5, 5.6),
  lens('sl-24-70', 'Leica', 'L-Mount', 'Vario-Elmarit-SL 24–70 f/2.8', 24, 70, 2.8),
  lens('sl-90-2', 'Leica', 'L-Mount', 'APO-Summicron-SL 90 f/2', 90, 90, 2),
  lens('sigma-70-200-l', 'Sigma', 'L-Mount', '70–200mm f/2.8 DG DN OS Sports', 70, 200, 2.8),

  lens('mz-40-150', 'OM System', 'Micro Four Thirds', 'M.Zuiko 40–150mm f/2.8 PRO', 40, 150, 2.8),
  lens('mz-12-40', 'OM System', 'Micro Four Thirds', 'M.Zuiko 12–40mm f/2.8 PRO II', 12, 40, 2.8),
  lens('mz-300-4', 'OM System', 'Micro Four Thirds', 'M.Zuiko 300mm f/4 IS PRO', 300, 300, 4),
  lens('dg-12-60', 'Panasonic', 'Micro Four Thirds', 'Leica DG 12–60mm f/2.8–4', 12, 60, 2.8, 4),
  lens('dg-200-28', 'Panasonic', 'Micro Four Thirds', 'Leica DG 200mm f/2.8', 200, 200, 2.8),

  lens('pentax-70-200', 'Pentax', 'Pentax K', 'D FA 70–200mm f/2.8 ED DC AW', 70, 200, 2.8),
  lens('pentax-50-14', 'Pentax', 'Pentax K', 'D FA* 50mm f/1.4 SDM AW', 50, 50, 1.4),
  lens('pentax-150-450', 'Pentax', 'Pentax K', 'D FA 150–450mm f/4.5–5.6', 150, 450, 4.5, 5.6),

  lens('summilux-50', 'Leica', 'Leica M', 'Summilux-M 50mm f/1.4 ASPH', 50, 50, 1.4),
  lens('apo-summicron-75', 'Leica', 'Leica M', 'APO-Summicron-M 75mm f/2 ASPH', 75, 75, 2),
  lens('apo-summicron-35', 'Leica', 'Leica M', 'APO-Summicron-M 35mm f/2 ASPH', 35, 35, 2),

  lens('q3-28', 'Leica', 'Fixed lens', 'Q3 Summilux 28mm f/1.7', 28, 28, 1.7),

  lens('xcd-90v', 'Hasselblad', 'Hasselblad X', 'XCD 90V f/2.5', 90, 90, 2.5),
  lens('xcd-80', 'Hasselblad', 'Hasselblad X', 'XCD 80mm f/1.9', 80, 80, 1.9),
  lens('xcd-35-75', 'Hasselblad', 'Hasselblad X', 'XCD 35–75mm f/3.5–4.5', 35, 75, 3.5, 4.5),

  {
    id: 'custom',
    maker: 'Custom',
    mount: 'Custom',
    label: 'Custom lens',
    minFocalMm: 70,
    maxFocalMm: 200,
    maxAperture: 2.8,
  },
]

export function cameraById(id: string): CameraBody | undefined {
  return CAMERAS.find((camera) => camera.id === id)
}

export function lensById(id: string): LensPreset | undefined {
  if (id === '70-200-2.8') return cameraSafeLens(DEFAULT_LENS_ID)
  return LENSES.find((item) => item.id === id)
}

function cameraSafeLens(id: string): LensPreset | undefined {
  return LENSES.find((item) => item.id === id)
}

export function makersFor(kind: BodyKind): string[] {
  const names = new Set<string>()
  for (const camera of CAMERAS) {
    if (camera.kind === kind) names.add(camera.maker)
  }
  return [...names]
}

export function bodiesFor(kind: BodyKind, maker: string): CameraBody[] {
  return CAMERAS.filter((camera) => camera.kind === kind && camera.maker === maker)
}

export function lensMounts(): string[] {
  const names = new Set<string>()
  for (const item of LENSES) {
    if (item.id !== 'custom') names.add(item.mount)
  }
  return [...names]
}

export function lensMakers(mount: string): string[] {
  const names = new Set<string>()
  for (const item of LENSES) {
    if (item.mount === mount && item.id !== 'custom') names.add(item.maker)
  }
  return [...names]
}

export function lensesFor(mount: string, maker: string): LensPreset[] {
  return LENSES.filter((item) => item.mount === mount && item.maker === maker && item.id !== 'custom')
}

/** Widest f-number the lens can use at this focal length. */
export function widestAperture(item: LensPreset, focalMm: number): number {
  if (item.maxApertureLong == null || item.maxFocalMm <= item.minFocalMm) return item.maxAperture
  const span = item.maxFocalMm - item.minFocalMm
  const t = Math.min(1, Math.max(0, (focalMm - item.minFocalMm) / span))
  return item.maxAperture + (item.maxApertureLong - item.maxAperture) * t
}
