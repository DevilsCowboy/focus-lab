import type { PointDistance } from '../math/geometry.ts'

const SHARP = '#d6e58a'
const SOFT = '#e3926a'
const BRASS = '#e0b15a'
const INK = '#10150e'
const HORSE = '#3d4f30'
const LINE = '#d5e2b8'
const RIDER = '#5a4630'

/**
 * Hand-drawn side profile and top-down plan. Landmark dots follow the metric
 * model (along the body, and height on the side view). Angle 0 points the
 * nose at the camera in the plan.
 */
export function diagramSvg(args: {
  angleDeg: number
  focusAlongM: number
  points: readonly PointDistance[]
  caption: string
}): string {
  const planX = 180
  const planY = 236
  const scale = 40
  const outline = planPath(args.focusAlongM, scale)
  const focusIsLandmark = args.points.some((point) => Math.abs(point.alongM - args.focusAlongM) < 0.03)
  const custom = focusIsLandmark ? '' : `<circle cx="0" cy="0" r="5" fill="none" stroke="${BRASS}" stroke-width="2"/>`

  return `<svg viewBox="0 0 360 318" role="img" aria-label="${escapeText(args.caption)}">
    <text x="16" y="16" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">Side</text>
    <path d="${SIDE_HORSE}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${SIDE_RIDER}" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="176" cy="28" r="11" fill="#6a5338" stroke="${BRASS}" stroke-width="1.3"/>
    ${sideDots(args)}
    <text x="16" y="148" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">Top-down</text>
    <line x1="${planX}" y1="308" x2="${planX}" y2="268" stroke="#3c4a32" stroke-dasharray="3 4"/>
    <g transform="translate(${planX} ${planY}) rotate(${(args.angleDeg - 90).toFixed(2)})">
      ${planLegs(args.focusAlongM, scale)}
      <path d="${outline}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>
      <ellipse cx="${px(1.32, args.focusAlongM, scale)}" cy="0" rx="${(0.2 * scale).toFixed(1)}" ry="${(0.16 * scale).toFixed(1)}" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.4"/>
      <circle cx="${px(1.16, args.focusAlongM, scale)}" cy="0" r="${(0.08 * scale).toFixed(1)}" fill="#6a5338" stroke="${BRASS}" stroke-width="1.2"/>
      ${planDots(args, scale)}
      ${custom}
    </g>
    <path d="M${planX} 302 l-7 10 h14 z" fill="${BRASS}"/>
  </svg>`
}

function sideDots(args: { points: readonly PointDistance[] }): string {
  return args.points
    .map((point) => {
      const x = (18 + point.alongM * 118).toFixed(1)
      const y = (128 - point.heightM * 44).toFixed(1)
      const fill = point.inFocus ? SHARP : SOFT
      return `<circle cx="${x}" cy="${y}" r="4" fill="${fill}" stroke="${INK}" stroke-width="1.2"><title>${escapeText(point.label)}</title></circle>`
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

function planLegs(focusAlongM: number, scale: number): string {
  const spots: Array<[number, number]> = [
    [1.02, 0.22],
    [1.02, -0.22],
    [2.02, 0.2],
    [2.02, -0.2],
  ]
  return spots
    .map(([along, lateral]) => {
      const x = ((along - focusAlongM) * scale).toFixed(1)
      const y = (lateral * scale).toFixed(1)
      return `<ellipse cx="${x}" cy="${y}" rx="${(0.16 * scale).toFixed(1)}" ry="${(0.08 * scale).toFixed(1)}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.2"/>`
    })
    .join('')
}

function px(along: number, focusAlongM: number, scale: number): string {
  return ((along - focusAlongM) * scale).toFixed(1)
}

function planPath(focusAlongM: number, scale: number): string {
  const commands = OUTLINE.map((point, index) => {
    const x = ((point[0] - focusAlongM) * scale).toFixed(1)
    const y = (point[1] * scale).toFixed(1)
    return `${index === 0 ? 'M' : 'L'}${x} ${y}`
  })
  return `${commands.join(' ')} Z`
}

const OUTLINE: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0.1, 0.06],
  [0.24, 0.1],
  [0.4, 0.12],
  [0.5, 0.07],
  [0.56, 0.2],
  [0.66, 0.07],
  [0.84, 0.14],
  [1.05, 0.24],
  [1.4, 0.32],
  [1.85, 0.3],
  [2.16, 0.22],
  [2.36, 0.1],
  [2.48, 0.035],
  [2.85, 0.02],
  [2.72, -0.03],
  [2.48, -0.035],
  [2.36, -0.1],
  [2.16, -0.22],
  [1.85, -0.3],
  [1.4, -0.32],
  [1.05, -0.24],
  [0.84, -0.14],
  [0.66, -0.07],
  [0.56, -0.2],
  [0.5, -0.07],
  [0.4, -0.12],
  [0.24, -0.1],
  [0.1, -0.06],
]

/** Side profile in the same pixel space as the landmark dots. Nose left, tail right. */
const SIDE_HORSE = `M 18 66
L 34 60
L 42 72
L 24 78
L 36 84
Q 58 80 70 70
Q 86 86 102 96
L 112 124
L 98 124
L 104 100
Q 150 108 210 104
L 248 110
L 258 126
L 276 126
L 264 106
Q 292 94 308 78
Q 322 66 314 54
Q 340 30 322 50
Q 300 60 278 56
Q 220 48 168 52
L 146 56
Q 124 40 102 32
L 88 16
L 78 34
Q 70 46 58 54
Q 36 62 18 66 Z`

const SIDE_RIDER = `M 158 58
L 166 40
L 176 34
L 190 40
L 196 56
L 188 70
L 204 96
L 186 100
L 172 74
L 160 78
L 150 64 Z`

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
