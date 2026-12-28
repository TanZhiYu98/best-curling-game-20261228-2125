import { c, path, circle, ink, white, gold, colors, gradient, label } from './paint.js'
import { screenX, screenY, tee, iceScale, radius, homeX, distance, inHouse } from './sheetGeometry.js'
import { paintIce, arena } from './iceTexture.js'
import { broom, brushTrail, impactSpray } from './brushTrail.js'
import { granite } from './granite.js'
import { runout } from './stonePhysics.js'
import { previewLine } from './shotPlanner.js'
import { scoreEnd } from './endScoring.js'

function guide(m) {
  const p = previewLine(m, m.shot)
  const coords = p.points.map(([x, y]) => [screenX(x), screenY(y)]).filter(([x]) => x > -25)
  c.save()
  c.setLineDash([10, 8])
  path(coords, null, '#ffffffcf', 6)
  path(coords, null, ink, 2.6)
  c.restore()
  const [px, py] = p.points.at(-1)
  const x = screenX(px), y = screenY(py)
  if (p.hit) {
    circle(screenX(p.hit.x), screenY(p.hit.y), 28, null, ink, 6)
    circle(screenX(p.hit.x), screenY(p.hit.y), 28, null, gold, 3)
    if (p.protectedGuard) {
      const ly = y > 360 ? y - 63 : y + 63
      label('Protected guard', x + 14, ly, 18, ink, 'center')
    }
  }
  circle(x, y, 21, '#ffa84662', ink, 5)
  circle(x, y, 21, null, gold, 3)
  circle(x, y, 5, white, ink, 2)
}

export function wideView(m) {
  return ['aim', 'charge', 'reply', 'reading'].includes(m.phase) &&
    (m.shot.weight < 31.3 || m.stones.some(s => s.x < tee - 3.65))
}

export function drawSheet(m, impact, replay = false) {
  c.save()
  const close = replay && m.shot.hit && m.camera === tee &&
    m.shooter && Math.hypot(m.shooter.x - tee, m.shooter.y) < 1.12
  if (close) {
    c.translate(842, 360)
    c.scale(2.14, 2.14)
    c.translate(-homeX, -360)
  } else if (wideView(m)) {
    c.fillStyle = gradient(0, 0, 0, 720, '#0a1b33', '#315371', '#0a1b33')
    c.fillRect(0, 0, 1280, 720)
    label('Guard view', 808, 48, 21, white, 'center')
    label('Hog line', 428, 665, 16, white)
    label('Tee', 1025, 665, 16, white, 'center')
    c.translate(384, 108)
    c.scale(.7, .7)
  }
  paintIce(m)
  if (m.phase === 'end') {
    const count = scoreEnd(m.stones).points
    const scored = m.stones.filter(inHouse).sort((a, b) => distance(a) - distance(b)).slice(0, count)
    for (const s of scored) {
      circle(screenX(s.x), screenY(s.y), 31, null, ink, 8)
      circle(screenX(s.x), screenY(s.y), 31, null, gold, 5)
    }
  }
  if (['aim', 'charge'].includes(m.phase)) guide(m)
  if (['travel', 'settle'].includes(m.phase)) brushTrail(m)
  for (const s of m.stones) {
    const x = screenX(s.x, m.camera), y = screenY(s.y)
    if (x < -60 || x > 1340) continue
    if (s !== m.shooter && m.phase === 'travel' && s.vx * s.vx + s.vy * s.vy > .09) {
      for (let offset = -14; offset <= 14; offset += 7) {
        path([[x - s.vx * (38 - Math.abs(offset)), y + offset - s.vy * 38], [x, y + offset]], null, '#ffffffa3', 3)
      }
    }
    if (m.phase === 'travel' && s === m.shooter) {
      circle(x, y, 32, '#ffffff48', white, 5)
      circle(x, y, 32, null, colors[s.team], 3)
      if (m.brush) broom(x, y, m)
      if (!m.shot.hit && !m.team) {
        const stop = screenX(runout(s, m.rink, m.wear), m.camera)
        if (stop > x + 60) {
          path([[stop - 9, 60], [stop, 76], [stop + 9, 60]], ink)
        }
      }
    }
    granite(x, y, radius * iceScale * (s === m.shooter ? 1.33 : 1.14), s.team, s.angle)
  }
  if (impact) impactSpray(screenX(impact.x, m.camera), screenY(impact.y), impact.t)
  arena(m)
  c.restore()
}
