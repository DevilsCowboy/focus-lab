import type { PointDistance } from '../math/geometry.ts'

const SHARP = '#d6e58a'
const SOFT = '#e3926a'
const BRASS = '#e0b15a'
const INK = '#10150e'
const HORSE = '#3d4f30'
const HORSE_DEEP = '#24321c'
const HOOF = '#1a2414'
const LINE = '#d5e2b8'
const RIDER = '#5a4630'
const HELMET = '#6a5338'

/**
 * Side profile is 80 px per meter on both axes, ground at y=260, nose at x=26.
 * That keeps leg length level with the depth of the body. Dots use the same
 * scale, so they sit on the nose, the eye, the rider's eye, and the quarter.
 * The plan is a separate drawing. Angle 0 turns it with the existing rotation.
 */
const SIDE_OX = 26
const SIDE_GROUND = 260
const SIDE_SCALE = 80

const PLAN_X = 180
const PLAN_Y = 455
const PLAN_SCALE = 52

export function diagramSvg(args: {
  angleDeg: number
  focusAlongM: number
  points: readonly PointDistance[]
  caption: string
}): string {
  const outline = planPath(args.focusAlongM, PLAN_SCALE)
  const focusIsLandmark = args.points.some((point) => Math.abs(point.alongM - args.focusAlongM) < 0.03)
  const custom = focusIsLandmark ? '' : `<circle cx="0" cy="0" r="5" fill="none" stroke="${BRASS}" stroke-width="2"/>`

  return `<svg viewBox="0 0 360 640" role="img" aria-label="${escapeText(args.caption)}">
    <text x="16" y="16" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">Side</text>
    ${legPair(FAR_FORE, FAR_HIND, HORSE_DEEP)}
    <path d="${SIDE_TAIL}" fill="${HORSE_DEEP}" stroke="${LINE}" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="${SIDE_HORSE}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>
    ${legPair(NEAR_FORE, NEAR_HIND, HORSE)}
    <path d="${SIDE_MANE}" fill="${HORSE_DEEP}"/>
    <path d="${SIDE_SADDLE}" fill="#3a2e20" stroke="${BRASS}" stroke-width="1.15" stroke-linejoin="round"/>
    ${SIDE_RIDER}
    <circle cx="132" cy="52" r="12.5" fill="${HELMET}" stroke="${BRASS}" stroke-width="1.3"/>
    ${sideDots(args)}
    <text x="16" y="286" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">Top-down</text>
    <line x1="${PLAN_X}" y1="616" x2="${PLAN_X}" y2="568" stroke="#3c4a32" stroke-dasharray="3 4"/>
    <g transform="translate(${PLAN_X} ${PLAN_Y}) rotate(${(args.angleDeg - 90).toFixed(2)})">
      ${planLegs(args.focusAlongM, PLAN_SCALE)}
      <path d="${outline}" fill="${HORSE}" stroke="${LINE}" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"/>
      <ellipse cx="${px(1.3, args.focusAlongM, PLAN_SCALE)}" cy="0" rx="${(0.11 * PLAN_SCALE).toFixed(1)}" ry="${(0.22 * PLAN_SCALE).toFixed(1)}" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.25"/>
      <circle cx="${px(1.1, args.focusAlongM, PLAN_SCALE)}" cy="0" r="${(0.08 * PLAN_SCALE).toFixed(1)}" fill="${HELMET}" stroke="${BRASS}" stroke-width="1.2"/>
      ${planDots(args, PLAN_SCALE)}
      ${custom}
    </g>
    <path d="M${PLAN_X} 608 l-7 12 h14 z" fill="${BRASS}"/>
  </svg>`
}

type Meter = readonly [number, number]

function sideXY(along: number, height: number): string {
  const x = SIDE_OX + along * SIDE_SCALE
  const y = SIDE_GROUND - height * SIDE_SCALE
  return `${x.toFixed(1)} ${y.toFixed(1)}`
}

function poly(points: readonly Meter[]): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${sideXY(point[0], point[1])}`)
    .join(' ')
}

/**
 * Dressage profile in the landmark pixel space.
 * Nose dot (26, 144) sits in the muzzle, eye (56, 124) under the brow,
 * quarter dot (222, 140) in the rump. Poll is the high point; ears are short
 * and upright; the crest arches down into the withers.
 */
const SIDE_HORSE = `M 30 122
L 8 134
L 4 148
L 14 160
L 34 162
L 56 150
L 72 134
L 96 156
L 114 186
L 156 198
L 196 188
L 220 168
L 236 146
L 226 126
L 198 110
L 156 116
L 120 122
L 100 98
L 86 76
L 76 46
L 86 72
L 94 44
L 106 74
L 78 96
L 52 110
L 30 122 Z`

const SIDE_MANE = `M 88 78
C 96 70 108 88 116 112
C 122 128 116 122 108 108
C 100 92 92 80 86 74
C 80 66 78 60 88 78 Z`

const SIDE_TAIL = `M 192 114
C 214 124 230 150 226 186
C 222 216 210 240 196 250
C 208 232 214 206 210 176
C 206 148 198 128 186 116 Z`

const NEAR_FORE: readonly Meter[] = [
  [1.0, 1.04],
  [0.97, 0.68],
  [0.96, 0.16],
  [0.93, 0.02],
  [1.07, 0.0],
  [1.09, 0.14],
  [1.08, 0.66],
  [1.1, 1.04],
]

const FAR_FORE: readonly Meter[] = [
  [1.2, 1.02],
  [1.17, 0.66],
  [1.16, 0.16],
  [1.13, 0.02],
  [1.27, 0.0],
  [1.29, 0.14],
  [1.28, 0.64],
  [1.3, 1.02],
]

const NEAR_HIND: readonly Meter[] = [
  [2.02, 1.14],
  [1.9, 0.82],
  [1.8, 0.6],
  [1.86, 0.18],
  [1.82, 0.02],
  [2.02, 0.0],
  [2.04, 0.14],
  [2.02, 0.48],
  [2.12, 0.58],
  [2.12, 0.88],
  [2.18, 1.16],
]

const FAR_HIND: readonly Meter[] = [
  [1.78, 1.08],
  [1.66, 0.78],
  [1.58, 0.58],
  [1.64, 0.16],
  [1.6, 0.02],
  [1.8, 0.0],
  [1.82, 0.14],
  [1.8, 0.48],
  [1.9, 0.56],
  [1.9, 0.84],
  [1.96, 1.08],
]

function legPair(fore: readonly Meter[], hind: readonly Meter[], fill: string): string {
  const hoof = (leg: readonly Meter[]) => {
    const bottom = leg.filter((point) => point[1] <= 0.16)
    return `<path d="${poly(bottom)} Z" fill="${HOOF}"/>`
  }
  return `<path d="${poly(fore)} Z" fill="${fill}" stroke="${LINE}" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="${poly(hind)} Z" fill="${fill}" stroke="${LINE}" stroke-width="1.15" stroke-linejoin="round"/>
    ${hoof(fore)}${hoof(hind)}`
}

const SIDE_SADDLE = `M 112 122
C 128 112 158 112 170 124
L 164 134
C 146 126 126 128 110 134 Z`

/**
 * Upright dressage seat just behind the withers.
 * The eye dot (130, 68) sits on the face, under the helmet brim.
 * Leg is a narrow stroke so it reads as a boot, not a second body.
 */
const SIDE_RIDER = `<path d="M 120 60
C 116 72 124 78 136 78
C 148 76 150 66 142 58
L 146 74
L 150 112
L 138 124
L 116 122
L 110 78
L 96 98
L 90 94
L 108 70 Z" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M 128 120 C 112 148 104 172 100 198" fill="none" stroke="${RIDER}" stroke-width="8" stroke-linecap="round"/>
<path d="M 96 196 L 92 214 L 112 214 L 110 194 Z" fill="${RIDER}" stroke="${BRASS}" stroke-width="1.1" stroke-linejoin="round"/>`

function sideDots(args: { points: readonly PointDistance[] }): string {
  return args.points
    .map((point) => {
      const x = (SIDE_OX + point.alongM * SIDE_SCALE).toFixed(1)
      const y = (SIDE_GROUND - point.heightM * SIDE_SCALE).toFixed(1)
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
    [1.18, 0.42],
    [1.18, -0.42],
    [2.18, 0.44],
    [2.18, -0.44],
  ]
  return spots
    .map(([along, lateral]) => {
      const x = ((along - focusAlongM) * scale).toFixed(1)
      const y = (lateral * scale).toFixed(1)
      const rx = (0.1 * scale).toFixed(1)
      const ry = (0.16 * scale).toFixed(1)
      return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${HORSE_DEEP}" stroke="${LINE}" stroke-width="1.1"/>`
    })
    .join('')
}

function px(along: number, focusAlongM: number, scale: number): string {
  return ((along - focusAlongM) * scale).toFixed(1)
}

function planPath(focusAlongM: number, scale: number): string {
  const at = (along: number, lateral: number) =>
    `${((along - focusAlongM) * scale).toFixed(1)} ${(lateral * scale).toFixed(1)}`

  const smoothSide = (points: ReadonlyArray<readonly [number, number]>) => {
    const parts: string[] = []
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)]!
      const p1 = points[i]!
      const p2 = points[i + 1]!
      const p3 = points[Math.min(points.length - 1, i + 2)]!
      const c1x = p1[0] + (p2[0] - p0[0]) / 6
      const c1y = p1[1] + (p2[1] - p0[1]) / 6
      const c2x = p2[0] - (p3[0] - p1[0]) / 6
      const c2y = p2[1] - (p3[1] - p1[1]) / 6
      parts.push(`C ${at(c1x, c1y)} ${at(c2x, c2y)} ${at(p2[0], p2[1])}`)
    }
    return parts.join(' ')
  }

  const head = [
    [0, 0],
    [0.06, 0.07],
    [0.18, 0.11],
    [0.36, 0.14],
    [0.48, 0.09],
  ] as const
  const neck = [
    [0.62, 0.07],
    [0.8, 0.06],
    [1.0, 0.16],
    [1.18, 0.32],
    [1.4, 0.36],
    [1.68, 0.24],
    [1.92, 0.26],
    [2.12, 0.38],
    [2.3, 0.28],
    [2.46, 0.1],
    [2.54, 0.04],
  ] as const

  const headL = head.map(([a, l]) => [a, -l] as const).reverse()
  const neckL = neck.map(([a, l]) => [a, -l] as const).reverse()

  return [
    `M ${at(0, 0)}`,
    smoothSide(head),
    `L ${at(0.46, 0.42)} L ${at(0.62, 0.07)}`,
    smoothSide(neck),
    `L ${at(3.25, 0.055)} L ${at(3.25, -0.055)} L ${at(2.54, -0.04)}`,
    smoothSide(neckL),
    `L ${at(0.46, -0.42)} L ${at(0.48, -0.09)}`,
    smoothSide(headL),
    'Z',
  ].join(' ')
}

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
