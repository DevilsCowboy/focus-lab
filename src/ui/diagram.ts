import type { PointDistance } from '../math/geometry.ts'
import { formatDistance, type DistanceUnit } from '../math/format.ts'
import { headingVector } from '../math/topdown.ts'
import { arenaById, railStationLabel, type SceneMode } from '../math/arena.ts'

const SHARP = '#d6e58a'
const SOFT = '#e3926a'
const BRASS = '#e0b15a'
const INK = '#10150e'
const HORSE = '#3d4f30'
const LINE = '#d5e2b8'
const RIDER = '#5a4630'
const HELMET = '#6a5338'

/**
 * Side profile is a traced CC0 riding silhouette, flipped so the head is on
 * the left. Dots are placed on that drawing. The plan is unchanged.
 */
const CAM_X = 180
const CAM_Y = 790

/** CC0 riding silhouette, head flipped to the left. See README credits. */
const SIDE_TRACE = 'M47.329,40.417c0-0.499-0.662-2.505-0.83-3.666 c-0.173-1.003-0.341-3.335-0.341-4.501c0-1.167,0-2.006,0.168-3.168c0.173-1.17,0.504-3.33,1.003-5 c0.331-1.67,1.003-3.33,2.006-4.832c0.998-1.502,2.99-2.173,2.99-2.173s-0.49-1.493-0.826-2.16 c-0.172-0.504-0.172-2.505-0.172-2.505s-0.332-0.163-0.826-0.331c0-1.166,0.826-3.834,0.998-4.17 c0.168-0.327,0.662-1.996,2.836-1.996c2.332,0,2.5,0.998,2.827,1.669c0.331,0.495,0.839,2.165,0.839,2.165 c0.658,0.331,1.33,0.667,2.165,1.166c0,0-1.675,0.672-1.834,0.672v1.329c0,0.163,0,1.334-0.167,2.001 c-0.164,0.499-1.33,0.83-1.666,1.161c-0.168,0-0.34,1.171,0.663,2.006c0.839,0.83,2.005,3.33,2.337,3.829 c0.499,0.667,1.166,5.173,1.166,5.835c0,0.672-0.332,2.668-0.332,2.668c1.666,1.834,3.331,3.667,5.164,5.668 c0,0,0.998,0.168,1.334,0.168c0.331,0,1.334,0.326,1.334,0.326s0.998-1.497,2.164-2.495c1.166-0.999,2.5-2.001,3.834-3 c1.334-0.839,3.835-2.168,6.003-3.171c2.333-0.999,5.169-1.665,6.829-1.997c1.003-0.163,5.504-0.163,5.999-0.336 c0.34,0,2.84-0.667,3.339-0.998c0.667-0.163,2.496-0.336,2.496-0.336s-0.327,0.667-0.327,1.003 c-0.168,0.331-1.003,0.999-1.003,0.999s1.003-0.332,1.493,0c0.508,0.167,0.844,0.839,0.844,0.839s-1.007,0.163-1.334,0.163 c-0.168,0.164-1.171,0.499-1.171,0.499s0.168,1.167,0.168,1.67c0,0.331,1.003,1.665,1.33,2.16c0.331,0.504,0.839,2.332,0.839,3.503 c-0.168,1.497-0.508,2.332-0.508,3.335c0,0.998,0.676,2.663,0.676,2.836c0,0.336-0.168,0.998-0.336,1.334 c0,0.326,0.5,2.332,0.5,2.994c0,0.499-0.164,2.169-0.332,2.501c-0.168,0.331,0,1.17-0.168,1.329 c-0.168,0.172-0.998,0.336-1.502,0.172c-0.34-0.172-1.166-0.834-1.338-0.834c-0.327,0-1.162,0.335-1.497,0.167 c-0.164-0.167-0.831-0.503-1.003-0.834c-0.164-0.332-0.495-1.33-0.495-1.829c0-0.504,0-2.169-0.168-2.668 c-0.163-0.336-1.665-0.998-2.164-1.334c-0.504-0.168-1.67-1.171-1.67-1.171c-0.499,0-0.998,0.173-1.497,0.336 c0,0,0,3.666-1.003,6.171c-0.998,2.332-3.162,4.329-3.162,4.329s-0.336,3.838-0.168,4.333c0,0.667-0.504,3.172-0.504,3.834 c-0.168,0.835,0,1.67,0,2.169s1.003,1.833,1.334,2.164c0.336,0.168,3.335,2.668,3.834,3.163c0.504,0.671,3.503,4.17,3.834,4.505 c0.336,0.332,0.663,1.838,0.663,2.165c0,0.336,1.166,2.5,1.506,3.004c0.331,0.499,1.833,3.493,2.16,4.165 c0.172,0.499,0.671,2.5,0.839,3.666l0.1,2.4l1.3,1l1.6,1.6l2.8,4l-6.9,0l0.4,-1.3l-0.6,-3.6l-0.7,-7.2l-11.5,-11.4c-1.167-1.167-6.167-4.166-6.167-4.166s-1.67,2.169-2.005,2.832 c-0.168,0.671-0.499,3.167-0.663,3.666c-0.168,0.499-0.671,2.337-1.003,2.831c-0.331,0.672-3.498,5.173-4.002,5.84 c-0.326,0.667-0.83,1.996-0.998,2.5c-0.331,0.662-0.331,3.498,0,4.002c0.168,0.494,2.006,2.827,2.169,3.162 c0.163,0.332,0.331,0.999,0.331,1.33c0,0.172-1.334,0.839-1.828,1.003c-0.341,0.168-2.337,0.503-2.5,0.503 c-0.341,0-1.166,0-1.838-0.172c0-0.495,0.672-1.665,0.672-2.496c-0.173-0.834-1.838-1.669-1.67-2.668 c0.163-0.662,0.331-1.334,0.667-1.833c0.163-0.499,1.166-3.167,1.497-3.666c0.168-0.331,0.331-2.831,0.499-4.333 c0.173-1.502,1.334-4.996,1.507-5.504c0.163-0.499,1.492-2.664,1.492-2.999c0-0.332-0.326-1.666-0.326-2.333 c0.168-0.667,0.326-2.999,0.326-2.999s-6.665,1.67-13.326,1.67c-6.67,0-15.173-2.668-17.169-3.503c0,0-2.668,2.332-2.501,2.332 c0,0,0.336,0.504,0.336,2.169s-2.178,5.5-2.341,5.835c-0.159,0.336-0.159,1.162-0.159,1.498c0.159,0.168,0.998,3.167,1.166,3.834 c0.168,0.494,0.49,3.834,0.322,4.17c0,0.326,3.009,3.162,3.512,3.493c0.322,0.173,3.825,4.334,4.161,4.669 c0.336,0.504,0.672,1.167,0.672,1.666c0,0.503-0.504,1.17-1.502,0.998c-0.831,0-3.009,0-3.499-0.163 c-0.503-0.168-0.671-0.835-1.002-1.502c-0.332-0.667-0.164-1.493-0.332-2.001c-0.335-0.499-0.676-0.826-2.332-0.826 c-1.67,0-1.502-0.672-1.502-1.171c-0.168-0.667-0.168-3.335-0.336-4.002c-0.172-0.667-0.83-3.666-0.998-4.165 c-0.168-0.672-2.164-5.164-2.5-5.499c-0.34-0.336-0.667-0.835-0.667-1.334s1.166-2.668,1.33-3.004 c0.167-0.327,0.503-0.998,0.335-1.498c-0.168-0.331-0.998-0.331-1.502-0.331c-0.494,0.168-1.497,0.495-2.164,0.667 c-0.499,0.331-2.836,1.162-3.335,1.33c-0.326,0.168-1.166,0.503-1.493,0.839c-0.34,0.327-1.007,2.995-1.175,3.331 c-0.159,0.335-1.329,2.164-1.665,2.668c-0.163,0.335-0.667,1.334-0.667,1.996c0,0.499-0.499,5.835-0.499,6.67 c0,0.662,0.168,0.835,0.168,1.996c0,1.003-0.999,1.834-1.502,2.505c-0.499,0.663-2.169,1.162-2.664,1.162 c-0.499,0.172-1.665,0-1.665,0s-0.835-1.498-0.835-2.832c0-1.502,0.667-2.831,0.667-2.831s0,0.499,0.994,0.499 c1.166,0,1.166-1.67,1.166-1.67s0.672-0.163,1.171-0.499c0.335-0.163,0.503-3.503,0.667-6.166c0-1.003,0.168-5.331,0.168-6.665 c0-1.498,0.998-2.002,1.665-2.669s1.833-1.17,1.833-3.666c0.168-2.505-2.332-5-2.5-11.334c-0.164-2.5,1.502-7.165,2.169-8.667 c-1.833,0-7.333,2.668-7.333,9.833c0,7.337-2.672,9.501-3.335,10.168C9.66,65.917,7.5,68.417,4.659,68.417 C1.828,68.417,0,65.581,0,65.581s1.665,0.504,3.666-0.83c1.828-1.166,3.326-6.171,3.494-8.834c0.34-2.668,1.166-4.166,2.001-6.666 c1.002-2.5,4.165-5.667,6.837-6.339c2.664-0.662,6.003-0.499,7.664,0c1.833-1.166,5-3.666,12.827-3.666 c6.171,0,9.343,1.833,11.003,2.342L47.329,40.417z M61.667,40.916l-2.336-5L64,37.413l0.998,1.67L61.667,40.916z'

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
    <g transform="translate(317.5 7.5) scale(-2.75 2.75)">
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
      <path d="${outline}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"/>
      <ellipse cx="${px(args.riderAlongM, args.focusAlongM, scale)}" cy="0" rx="${(0.11 * scale).toFixed(1)}" ry="${(0.22 * scale).toFixed(1)}" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.25"/>
      <circle cx="${px(args.riderAlongM - 0.2, args.focusAlongM, scale)}" cy="0" r="${(0.08 * scale).toFixed(1)}" fill="${HELMET}" stroke="${BRASS}" stroke-width="1.2"/>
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

/** Source-space points on the traced silhouette, before the side-view transform. */
const SIDE_MARK: Record<string, readonly [number, number]> = {
  nose: [98, 51],
  horseEye: [94, 36],
  rider: [55, 12],
  hindquarters: [19, 48],
}

function sidePixel(ox: number, oy: number): readonly [number, number] {
  return [317.5 - 2.75 * ox, 7.5 + 2.75 * oy]
}

function sideDots(args: { points: readonly PointDistance[] }): string {
  return args.points
    .map((point) => {
      const marked = SIDE_MARK[point.id]
      const [x, y] = marked
        ? sidePixel(marked[0], marked[1])
        : sidePixel(96 - (point.alongM / 2.45) * 72, 52)
      const fill = point.inFocus ? SHARP : SOFT
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${fill}" stroke="${INK}" stroke-width="1.2"><title>${escapeText(point.label)}</title></circle>`
    })
    .join('')
}

function planDots(args: { focusAlongM: number; points: readonly PointDistance[] }, scale: number): string {
  return args.points
    .map((point) => {
      const focused = Math.abs(point.alongM - args.focusAlongM) < 0.03
      const fill = point.inFocus ? SHARP : SOFT
      return `<circle cx="${px(point.alongM, args.focusAlongM, scale)}" cy="0" r="${focused ? 6 : 4.5}" fill="${fill}" stroke="${focused ? BRASS : INK}" stroke-width="1.6"><title>${escapeText(point.label)}</title></circle>`
    })
    .join('')
}

function px(along: number, focusAlongM: number, scale: number): string {
  return ((along - focusAlongM) * scale).toFixed(1)
}

function planPath(focusAlongM: number, scale: number, bodyLengthM: number): string {
  const bodyScale = bodyLengthM / 2.45
  const at = (along: number, lateral: number) =>
    `${((along * bodyScale - focusAlongM) * scale).toFixed(1)} ${(lateral * scale).toFixed(1)}`

  // Overhead horse, nose at along 0. Straight segments keep the ears and tail readable.
  const right: ReadonlyArray<readonly [number, number]> = [
    [0.0, 0.0],
    [0.12, 0.07],
    [0.28, 0.12],
    [0.38, 0.13],
    [0.42, 0.11],
    [0.47, 0.28],
    [0.55, 0.11],
    [0.7, 0.08],
    [0.92, 0.1],
    [1.12, 0.26],
    [1.32, 0.36],
    [1.55, 0.34],
    [1.9, 0.3],
    [2.2, 0.3],
    [2.4, 0.34],
    [2.55, 0.22],
    [2.64, 0.08],
    [2.85, 0.1],
    [3.15, 0.06],
    [3.32, 0.0],
  ]
  const left = [...right].reverse().map(([along, lateral]) => [along, -lateral] as const)
  const line = (points: ReadonlyArray<readonly [number, number]>) =>
    points.map(([along, lateral]) => `L ${at(along, lateral)}`).join(' ')
  return [`M ${at(0, 0)}`, line(right.slice(1)), line(left.slice(1)), 'Z'].join(' ')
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
