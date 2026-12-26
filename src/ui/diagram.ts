import type { PointDistance } from '../math/geometry.ts'
import { formatDistance, type DistanceUnit } from '../math/format.ts'
import { headingVector } from '../math/topdown.ts'
import { arenaById, railStationLabel, type SceneMode } from '../math/arena.ts'
import { SIDE_TRACE, SIDE_TRANSFORM } from './horseSide.ts'

const SHARP = '#d6e58a'
const SOFT = '#e3926a'
const BRASS = '#e0b15a'
const INK = '#10150e'
const HORSE = '#3d4f30'
const LINE = '#d5e2b8'
const RIDER = '#5a4630'
const HELMET = '#6a5338'

const CAM_X = 180
const CAM_Y = 790
export function diagramSvg(args: {
  angleDeg: number
  focusAlongM: number
  points: readonly PointDistance[]
  caption: string
  focusXM: number
  focusYM: number
  headingDeg: number
  nearM: number
  farM: number | null
  unit: DistanceUnit
  bodyLengthM: number
  riderAlongM: number
  sceneMode: SceneMode
  cameraXM: number
  cameraYM: number
  horseXM: number
  horseYM: number
}): string {
  const arena = args.sceneMode === 'field' ? null : arenaById(args.sceneMode)
  const view = arena ? arenaView(arena.lengthM) : fieldView(args)
  const scale = view.scale
  const outline = planPath(args.focusAlongM, scale, args.bodyLengthM)
  const focusIsLandmark = args.points.some((point) => Math.abs(point.alongM - args.focusAlongM) < 0.03)
  const custom = focusIsLandmark ? '' : `<circle cx="0" cy="0" r="5" fill="none" stroke="${BRASS}" stroke-width="2"/>`
  const focusWorldX = arena ? args.horseXM : args.focusXM
  const focusWorldY = arena ? args.horseYM : args.focusYM
  const cameraWorldX = arena ? args.cameraXM : 0
  const cameraWorldY = arena ? args.cameraYM : 0
  const focusX = view.originX + focusWorldX * scale
  const focusY = view.originY - focusWorldY * scale
  const cameraX = view.originX + cameraWorldX * scale
  const cameraY = view.originY - cameraWorldY * scale
  const nose = args.points.find((point) => point.id === 'nose')
  const noseAlong = nose?.alongM ?? 0
  const handleLocal = (noseAlong - args.focusAlongM) * scale - 16
  const station =
    arena === null
      ? ''
      : `<text x="16" y="${(view.height - 8).toFixed(1)}" fill="${BRASS}" font-size="12" font-family="system-ui, sans-serif">${escapeText(railStationLabel({ x: args.cameraXM, y: args.cameraYM }, arena))}</text>`
  const hint = arena ? 'Top-down · drag the rail camera or the horse' : 'Top-down · drag the horse, turn the ring'

  return `<svg viewBox="0 0 360 ${view.height}" role="img" aria-label="${escapeText(args.caption)}" data-origin-x="${view.originX.toFixed(2)}" data-origin-y="${view.originY.toFixed(2)}" data-scale="${scale.toFixed(4)}">
    <text x="16" y="16" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">Side</text>
    <g transform="${SIDE_TRANSFORM}">
      <path d="${SIDE_TRACE}" fill="${HORSE}"/>
    </g>
    ${sideDots(args)}
    <text x="16" y="286" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">${hint}</text>
    ${arena ? arenaDrawing(arena, view, args.unit, false) : ''}
    ${dofBand(args, scale, cameraX, cameraY, focusWorldX - cameraWorldX, focusWorldY - cameraWorldY)}
    <line x1="${cameraX.toFixed(1)}" y1="${cameraY.toFixed(1)}" x2="${focusX.toFixed(1)}" y2="${focusY.toFixed(1)}" stroke="${BRASS}" stroke-width="1.2" stroke-dasharray="3 3"/>
    <g data-drag="camera">
      <circle cx="${cameraX.toFixed(1)}" cy="${cameraY.toFixed(1)}" r="14" fill="transparent"/>
      <path d="M${cameraX.toFixed(1)} ${(cameraY + 8).toFixed(1)} l-8 -14 h16 z" fill="${BRASS}"/>
    </g>
    <text x="${(cameraX + 12).toFixed(1)}" y="${(cameraY + 4).toFixed(1)}" fill="#b4b09e" font-size="10" font-family="system-ui, sans-serif">Camera</text>
    ${station}
    ${arena ? arenaDrawing(arena, view, args.unit, true) : ''}
    <g data-drag="horse" transform="translate(${focusX.toFixed(1)} ${focusY.toFixed(1)}) rotate(${(-args.headingDeg).toFixed(2)})">
      <ellipse cx="0" cy="0" rx="${Math.max(18, 1.7 * scale).toFixed(1)}" ry="${Math.max(12, 0.55 * scale).toFixed(1)}" fill="transparent"/>
      <path d="${outline}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/>
      ${planEars(args.focusAlongM, scale, args.bodyLengthM)}
      <ellipse cx="${px(args.riderAlongM, args.focusAlongM, scale)}" cy="0" rx="${(0.11 * scale).toFixed(1)}" ry="${(0.2 * scale).toFixed(1)}" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.15"/>
      <circle cx="${px(args.riderAlongM - 0.18, args.focusAlongM, scale)}" cy="0" r="${(0.09 * scale).toFixed(1)}" fill="${HELMET}" stroke="${BRASS}" stroke-width="1.15"/>
      ${planDots(args, scale)}
      ${custom}
      <circle data-drag="turn" cx="${handleLocal.toFixed(1)}" cy="0" r="8" fill="#1c2418" stroke="${BRASS}" stroke-width="2.2"/>
      <circle data-drag="turn" cx="${handleLocal.toFixed(1)}" cy="0" r="3" fill="${BRASS}"/>
    </g>
  </svg>`
}

interface SceneView {
  scale: number
  originX: number
  originY: number
  height: number
}

function fieldView(args: { focusXM: number; focusYM: number; farM: number | null }): SceneView {
  const distance = Math.hypot(args.focusXM, args.focusYM)
  const farReach = args.farM ?? distance + 3
  const reach = Math.max(distance + 2.2, farReach + 0.8, 8)
  const scale = Math.min(32, 460 / reach)
  return { scale, originX: CAM_X, originY: CAM_Y, height: 820 }
}

function arenaView(lengthM: number): SceneView {
  const padM = 2.8
  const scale = Math.min(13.4, 320 / (20 + padM * 2))
  const originX = 180 - 10 * scale
  const originY = 300 + (lengthM + padM) * scale
  return { scale, originX, originY, height: originY + padM * scale + 22 }
}

function arenaDrawing(
  arena: ReturnType<typeof arenaById>,
  view: SceneView,
  unit: DistanceUnit,
  lettersOnly: boolean,
): string {
  const x0 = view.originX
  const y0 = view.originY
  const y1 = view.originY - arena.lengthM * view.scale
  const letters = arena.letters
    .map((letter) => {
      const x = view.originX + letter.x * view.scale
      const y = view.originY - letter.y * view.scale
      const fill = letter.rail ? '#e8e0c8' : '#8d917f'
      const size = letter.rail ? 11 : 10
      return `<text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" fill="${fill}" font-size="${size}" font-family="system-ui, sans-serif">${letter.id}</text>`
    })
    .join('')
  if (lettersOnly) return letters
  const size = `${formatDistance(arena.widthM, unit)} × ${formatDistance(arena.lengthM, unit)}`
  return `<rect x="${x0.toFixed(1)}" y="${y1.toFixed(1)}" width="${(arena.widthM * view.scale).toFixed(1)}" height="${(arena.lengthM * view.scale).toFixed(1)}" fill="#24301c" stroke="#d5e2b8" stroke-width="1.6"/>
    <line x1="${(view.originX + 10 * view.scale).toFixed(1)}" y1="${y0.toFixed(1)}" x2="${(view.originX + 10 * view.scale).toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#3c4a32" stroke-dasharray="2 4"/>
    <text x="344" y="286" text-anchor="end" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">${size}</text>`
}

function dofBand(
  args: {
    nearM: number
    farM: number | null
    unit: DistanceUnit
  },
  scale: number,
  cameraX: number,
  cameraY: number,
  axisX: number,
  axisY: number,
): string {
  const distance = Math.hypot(axisX, axisY)
  if (distance < 0.05) return ''
  const ux = axisX / distance
  const uy = axisY / distance
  const px = -uy
  const py = ux
  const span = 8
  const lineAt = (depth: number) => {
    const cx = cameraX + ux * depth * scale
    const cy = cameraY - uy * depth * scale
    const dx = px * span * scale
    const dy = -py * span * scale
    return { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, cx, cy }
  }
  const near = lineAt(args.nearM)
  const farDepth = args.farM ?? args.nearM + 4
  const far = lineAt(farDepth)
  const band = `<polygon points="${near.x1.toFixed(1)},${near.y1.toFixed(1)} ${near.x2.toFixed(1)},${near.y2.toFixed(1)} ${far.x2.toFixed(1)},${far.y2.toFixed(1)} ${far.x1.toFixed(1)},${far.y1.toFixed(1)}" fill="#d6e58a" fill-opacity="0.16"/>`
  const focus = lineAt(distance)
  const nearLabel = formatDistance(args.nearM, args.unit)
  const farLabel = args.farM === null ? '∞' : formatDistance(args.farM, args.unit)
  return `${band}
    <line x1="${near.x1.toFixed(1)}" y1="${near.y1.toFixed(1)}" x2="${near.x2.toFixed(1)}" y2="${near.y2.toFixed(1)}" stroke="#d6e58a" stroke-width="1.2"/>
    <line x1="${far.x1.toFixed(1)}" y1="${far.y1.toFixed(1)}" x2="${far.x2.toFixed(1)}" y2="${far.y2.toFixed(1)}" stroke="#d6e58a" stroke-width="1.2"/>
    <line x1="${focus.x1.toFixed(1)}" y1="${focus.y1.toFixed(1)}" x2="${focus.x2.toFixed(1)}" y2="${focus.y2.toFixed(1)}" stroke="${BRASS}" stroke-width="1" stroke-dasharray="2 3"/>
    <text x="16" y="302" fill="#d6e58a" font-size="10" font-family="system-ui, sans-serif">${nearLabel} – ${farLabel}</text>`
}

/** Screen points on the traced dressage photo: muzzle, eye, rider's eye, croup. */
const SIDE_MARK: Record<string, readonly [number, number]> = {
  nose: [60.1, 126.3],
  horseEye: [65.8, 89.7],
  rider: [170.1, 41.4],
  hindquarters: [243.3, 109.7],
}

function sideDots(args: { points: readonly PointDistance[] }): string {
  return args.points
    .map((point) => {
      const marked = SIDE_MARK[point.id] ?? [180, 140]
      const [x, y] = marked
      const fill = point.inFocus ? SHARP : SOFT
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${fill}" stroke="${INK}" stroke-width="1.2"><title>${escapeText(point.label)}</title></circle>`
    })
    .join('')
}

function planDots(
  args: { focusAlongM: number; points: readonly PointDistance[]; bodyLengthM: number; riderAlongM: number },
  scale: number,
): string {
  const bodyScale = args.bodyLengthM / 2.45
  return args.points
    .map((point) => {
      const focused = Math.abs(point.alongM - args.focusAlongM) < 0.03
      const fill = point.inFocus ? SHARP : SOFT
      const [along, lateral] = planMark(point.id, bodyScale, args.riderAlongM)
      return `<circle cx="${((along - args.focusAlongM) * scale).toFixed(1)}" cy="${(lateral * scale).toFixed(1)}" r="${focused ? 6 : 4.5}" fill="${fill}" stroke="${focused ? BRASS : INK}" stroke-width="1.6"><title>${escapeText(point.label)}</title></circle>`
    })
    .join('')
}

/** Plan marks sit on the drawing: muzzle, the near eye, the rider's head, the croup. */
function planMark(id: string, bodyScale: number, riderAlongM: number): readonly [number, number] {
  if (id === 'nose') return [0.03 * bodyScale, 0]
  if (id === 'horseEye') return [0.36 * bodyScale, 0.09]
  if (id === 'rider') return [riderAlongM - 0.18, 0]
  if (id === 'hindquarters') return [2.45 * bodyScale, 0]
  return [0, 0]
}

function px(along: number, focusAlongM: number, scale: number): string {
  return ((along - focusAlongM) * scale).toFixed(1)
}

function planPath(focusAlongM: number, scale: number, bodyLengthM: number): string {
  const bodyScale = bodyLengthM / 2.45
  const at = (along: number, lateral: number): [number, number] => [
    (along * bodyScale - focusAlongM) * scale,
    lateral * scale,
  ]

  // Plan view in meters, matched to the app horse: head 0.64 m, shoulders 0.60 m
  // wide, barrel, hips, croup at 2.45 m, tail beyond the croup.
  const right: ReadonlyArray<readonly [number, number]> = [
    [0.0, 0.0],
    [0.02, 0.046],
    [0.07, 0.072],
    [0.16, 0.1],
    [0.28, 0.118],
    [0.4, 0.112],
    [0.5, 0.1],
    [0.58, 0.108],
    [0.64, 0.118],
    [0.78, 0.128],
    [0.94, 0.142],
    [1.08, 0.188],
    [1.18, 0.268],
    [1.28, 0.3],
    [1.46, 0.286],
    [1.66, 0.268],
    [1.86, 0.258],
    [2.04, 0.276],
    [2.18, 0.292],
    [2.32, 0.248],
    [2.45, 0.156],
    [2.54, 0.1],
    [2.66, 0.086],
    [2.8, 0.07],
    [2.94, 0.046],
    [3.06, 0.0],
  ]
  const left = [...right].reverse().map(([along, lateral]) => [along, -lateral] as const)
  const outline = [...right, ...left.slice(1)].map(([along, lateral]) => at(along, lateral))
  return smoothClosed(outline)
}

function planEars(focusAlongM: number, scale: number, bodyLengthM: number): string {
  const bodyScale = bodyLengthM / 2.45
  const ear = (side: number) => {
    const baseAlong = 0.56 * bodyScale
    const tipAlong = 0.4 * bodyScale
    const base = `${((baseAlong - focusAlongM) * scale).toFixed(1)} ${(side * 0.07 * scale).toFixed(1)}`
    const tip = `${((tipAlong - focusAlongM) * scale).toFixed(1)} ${(side * 0.2 * scale).toFixed(1)}`
    const back = `${(((baseAlong + 0.02 * bodyScale) - focusAlongM) * scale).toFixed(1)} ${(side * 0.145 * scale).toFixed(1)}`
    return `<path d="M ${base} L ${tip} L ${back} Z" fill="${HORSE}" stroke="${LINE}" stroke-width="1.2" stroke-linejoin="round"/>`
  }
  return `${ear(1)}${ear(-1)}`
}

function smoothClosed(points: ReadonlyArray<readonly [number, number]>): string {
  const count = points.length
  if (count < 3) return ''
  const at = (index: number) => points[(index + count) % count]!
  const start = at(0)
  let path = `M ${start[0].toFixed(1)} ${start[1].toFixed(1)}`
  for (let i = 0; i < count; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return `${path} Z`
}

export function sceneFromSvg(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } | null {
  const matrix = svg.getScreenCTM()
  if (!matrix) return null
  const point = svg.createSVGPoint()
  point.x = clientX
  point.y = clientY
  const local = point.matrixTransform(matrix.inverse())
  const originX = Number(svg.dataset.originX)
  const originY = Number(svg.dataset.originY)
  const scale = Number(svg.dataset.scale)
  if (!(scale > 0)) return null
  return { x: (local.x - originX) / scale, y: (originY - local.y) / scale }
}

export function horseContains(
  pose: { focusXM: number; focusYM: number; headingDeg: number },
  world: { x: number; y: number },
): boolean {
  const heading = headingVector(pose.headingDeg)
  const dx = world.x - pose.focusXM
  const dy = world.y - pose.focusYM
  const along = dx * heading.x + dy * heading.y
  const lateral = -dx * heading.y + dy * heading.x
  return Math.abs(along) < 1.8 && Math.abs(lateral) < 0.7
}

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
