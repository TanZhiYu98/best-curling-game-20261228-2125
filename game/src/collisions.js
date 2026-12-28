import { radius } from './sheetGeometry.js'

export function contact(a, b, impact) {
  const dx = b.x - a.x, dy = b.y - a.y
  const span = Math.hypot(dx, dy)
  if (span >= 2 * radius) return
  const nx = span ? dx / span : 1, ny = span ? dy / span : 0
  const separate = radius - span / 2
  a.x -= nx * separate
  a.y -= ny * separate
  b.x += nx * separate
  b.y += ny * separate
  const closing = nx * (a.vx - b.vx) + ny * (a.vy - b.vy)
  if (closing <= 0) return
  // Equal masses, 0.92 restitution. A slow nudge should not impart a full turn.
  const push = closing * (1 + .92) / 2
  a.vx -= push * nx
  a.vy -= push * ny
  b.vx += push * nx
  b.vy += push * ny
  const transfer = (a.spin - b.spin) * .12 * Math.min(1, closing)
  a.spin -= transfer
  b.spin += transfer
  impact?.(a, b, closing)
}
