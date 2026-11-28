import { SILHOUETTE } from '../model/dimensions.ts'
import type { PointDistance } from '../math/geometry.ts'

const SHARP = '#d6e58a'
const SOFT = '#e3926a'
const BRASS = '#e0b15a'
const INK = '#10150e'

/**
 * Top-down schematic. The horse pivots around the focus point.
 * Angle 0 points the nose toward the camera at the bottom of the drawing.
 */
export function diagramSvg(args: {
  angleDeg: number
  focusAlongM: number
  points: readonly PointDistance[]
  caption: string
}): string {
  const cx = 180
  const cy = 86
  const scale = 36
  const localX = (alongM: number) => ((alongM - args.focusAlongM) * scale).toFixed(2)
  const bodyX = localX(SILHOUETTE.bodyCenterFromNoseM)
  const headX = localX(SILHOUETTE.headCenterFromNoseM)
  const rider = args.points.find((point) => point.id === 'rider')
  const riderX = localX(rider?.alongM ?? SILHOUETTE.bodyCenterFromNoseM)

  const dots = args.points
    .map((point) => {
      const focused = Math.abs(point.alongM - args.focusAlongM) < 0.03
      const fill = point.inFocus ? SHARP : SOFT
      const radius = focused ? 6.5 : 4.5
      const stroke = focused ? BRASS : INK
      return `<circle cx="${localX(point.alongM)}" cy="0" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"><title>${escapeText(point.label)}</title></circle>`
    })
    .join('')

  const focusIsLandmark = args.points.some((point) => Math.abs(point.alongM - args.focusAlongM) < 0.03)
  const customFocus = focusIsLandmark
    ? ''
    : `<circle cx="${localX(args.focusAlongM)}" cy="0" r="4" fill="none" stroke="${BRASS}" stroke-width="2"/>`

  return `<svg viewBox="0 0 360 188" role="img" aria-label="${escapeText(args.caption)}">
    <line x1="${cx}" y1="156" x2="${cx}" y2="118" stroke="#3c4a32" stroke-dasharray="3 4"/>
    <g transform="translate(${cx} ${cy}) rotate(${(args.angleDeg - 90).toFixed(2)})">
      <ellipse cx="${bodyX}" cy="0" rx="${(SILHOUETTE.bodyHalfLengthM * scale).toFixed(1)}" ry="${(SILHOUETTE.bodyHalfWidthM * scale).toFixed(1)}" fill="#24301c" stroke="#8ea56c" stroke-width="1.5"/>
      <ellipse cx="${headX}" cy="0" rx="${(SILHOUETTE.headHalfLengthM * scale).toFixed(1)}" ry="${(SILHOUETTE.headHalfWidthM * scale).toFixed(1)}" fill="#2c3a24" stroke="#8ea56c" stroke-width="1.5"/>
      <circle cx="${riderX}" cy="0" r="${(SILHOUETTE.riderRadiusM * scale).toFixed(1)}" fill="#3c3422" stroke="${BRASS}" stroke-width="1.5"/>
      ${dots}
      ${customFocus}
    </g>
    <g transform="translate(${cx} 162)">
      <path d="M0 0 L-7 12 L7 12 Z" fill="${BRASS}"/>
      <text y="26" text-anchor="middle" fill="#b4b09e" font-size="11" font-family="system-ui, sans-serif">camera</text>
    </g>
  </svg>`
}

function escapeText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
