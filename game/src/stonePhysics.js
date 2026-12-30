import { radius, tee, stone, clamp, clockStep } from './sheetGeometry.js'
import { outside, finishDelivery } from './deliveryRules.js'
import { contact } from './collisions.js'

export const speed = s => Math.hypot(s.vx, s.vy)
export const lane = y => clamp(Math.round(4 + y * 2), 0, 8)

// Weight is the equivalent length on unplayed ice.
export function launch(id, team, shot, rink) {
  const s = stone(id, team, 0, 0)
  const v = Math.sqrt(2 * 9.81 * rink.mu * shot.weight)
  const dir = Math.atan2(shot.aim, tee)
  s.vx = Math.cos(dir) * v
  s.vy = Math.sin(dir) * v
  s.spin = shot.turn
  return s
}

function slide(s, dt, rink, wear, brush) {
  const v = speed(s)
  const decel = 9.81 * rink.mu * (1 - brush * .25) * (1 - wear[lane(s.y)])
  const next = Math.max(0, v - dt * decel)
  // Longer travel also accumulates more curl. Counter that extra time on polished ice.
  const turn = -.012 * rink.curl * s.spin * (1 - brush * .52) * dt / (Math.max(.4, v) * v)
  const vx = (s.vx - s.vy * turn) * next / v
  const vy = (s.vy + s.vx * turn) * next / v
  s.x += dt * (vx + s.vx) / 2
  s.y += dt * (vy + s.vy) / 2
  s.angle -= s.spin * dt * Math.min(v * 1.9, .96)
  s.vx = vx
  s.vy = vy
}

export function stepStones(stones, shooter, rink, wear, brush = 0, dt = clockStep, impact) {
  if (stones.some(s => (s.vx ** 2 + s.vy ** 2) * dt ** 2 > radius ** 2 / 4)) {
    const half = () => stepStones(stones, shooter, rink, wear, brush, dt / 2, impact)
    return half() && half()
  }
  for (const s of stones) {
    if (s.vx || s.vy) slide(s, dt, rink, wear, s === shooter ? brush : 0)
  }
  for (let i = stones.length - 1; i >= 0; i--) {
    const a = stones[i]
    if (outside(a)) {
      a.vx = a.vy = 0
      stones.splice(i, 1)
      continue
    }
    for (let j = 0; j < i; j++) {
      const b = stones[j]
      if ((a.vx || b.vx || a.vy || b.vy) && Math.abs(b.x - a.x) < 2 * radius) contact(a, b, impact)
    }
  }
  return stones.some(s => s.vx || s.vy)
}

export function runout(s, rink, wear) {
  return s.x + s.vx * speed(s) / (2 * 9.81 * rink.mu * (1 - wear[lane(s.y)]))
}

export function lineTo(match, shot, y, x = tee) {
  const p = launch(match.count, match.team, { ...shot, aim: 0 }, match.rink)
  while (p.x < x && (p.vx || p.vy)) slide(p, clockStep, match.rink, match.wear, 0)
  return (y - p.y) * tee / p.x
}

export function simulateShot(match, shot, team) {
  const { stones, rink, wear, count } = match
  const shooter = launch(count, team, shot, rink)
  const field = stones.map(s => ({ ...s }))
  field.push(shooter)
  for (let i = 0; i < 1800; i++) {
    const moving = stepStones(field, shooter, rink, wear, 0, 1 / 60)
    if (!moving) break
  }
  return finishDelivery(stones, field, shooter).stones
}
