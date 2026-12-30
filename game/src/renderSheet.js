import { c, path, circle, ink, white, gold, colors, gradient, label, box } from './paint.js'
import { screenX, screenY, tee, iceScale, radius, homeX, distance, inHouse } from './sheetGeometry.js'
import { paintIce, arena } from './iceTexture.js'
import { broom, brushTrail, impactSpray } from './brushTrail.js'
import { granite } from './granite.js'
import { runout } from './stonePhysics.js'
import { previewLine } from './shotPlanner.js'
import { scoreEnd } from './endScoring.js'

function guide(p, camera) {
  const coords = p.points.filter((_, i) => i % 4 === 0 || i === p.points.length - 1)
    .map(([x, y]) => [screenX(x, camera), screenY(y)]).filter(([x]) => x > -25)
  c.save()
  c.setLineDash([15, 10])
  path(coords, null, '#ffffffcf', 9)
  path(coords, null, ink, 4.5)
  c.restore()
  const [px, py] = p.points.at(-1)
  const x = screenX(px, camera), y = screenY(py)
  if (p.exit) {
    const warning = { back: 'Over the back line', side: 'Off the side', hog: 'Short of hog' }
    for (const dy of [-13, 13]) {
      const line = [[x - 13, y - dy], [x + 13, y + dy]]
      path(line, null, white, 11)
      path(line, null, '#c91639', 7)
    }
    const cx = Math.max(540, Math.min(1160, x)), cy = y + (y > 360 ? -51 : 51)
    box(cx - 107, cy - 18, 214, 36, 8, '#a80c30')
    label(warning[p.exit.kind], cx, cy, 18, white, 'center')
    return
  }
  if (p.hit) {
    circle(screenX(p.hit.x), screenY(p.hit.y), 31, null, ink, 10)
    circle(screenX(p.hit.x), screenY(p.hit.y), 31, null, gold, 6)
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

// During aim the ice, stands and lane wear stay still as the guide moves.
let backdrop, backdropKey
function aimBackdrop(m, wide) {
  const key = JSON.stringify([m.rink, m.camera, wide, m.wear])
  if (backdropKey === key) {
    c.save()
    c.resetTransform()
    c.drawImage(backdrop, 0, 0)
    c.restore()
    return
  }
  paintIce(m)
  arena(m)
  backdrop ??= new OffscreenCanvas(c.canvas.width, c.canvas.height)
  backdrop.getContext('2d').drawImage(c.canvas, 0, 0)
  backdropKey = key
}

export function drawSheet(m, impact, replay = false) {
  c.save()
  const preview = ['aim', 'charge'].includes(m.phase) && previewLine(m, m.shot)
  // Keep early exits on the ice, clear of the scoreboard.
  const wide = wideView(m)
  if (preview.exit) {
    const left = wide ? 90 : 470
    const camera = Math.min(tee, preview.exit.x + (homeX - left) / iceScale)
    m = { ...m, camera }
  }
  const close = replay && m.shot.hit && m.camera === tee &&
    m.shooter && Math.hypot(m.shooter.x - tee, m.shooter.y) < 1.12
  if (close) {
    c.translate(842, 360)
    c.scale(2.14, 2.14)
    c.translate(-homeX, -360)
  } else if (wide) {
    c.fillStyle = gradient(0, 0, 0, 720, '#0a1b33', '#315371', '#0a1b33')
    c.fillRect(0, 0, 1280, 720)
    label('Guard view', 808, 48, 21, white, 'center')
    const shift = (tee - m.camera) * iceScale * .7
    if (shift < 770) label('Hog line', 428 + shift, 665, 16, white)
    if (shift < 230) label('Tee', 1025 + shift, 665, 16, white, 'center')
    c.translate(384, 108)
    c.scale(.7, .7)
  }
  if (preview) aimBackdrop(m, wide)
  else paintIce(m)
  if (m.phase === 'end') {
    const count = scoreEnd(m.stones).points
    const scored = m.stones.filter(inHouse).sort((a, b) => distance(a) - distance(b)).slice(0, count)
    for (const s of scored) {
      circle(screenX(s.x), screenY(s.y), 31, null, ink, 8)
      circle(screenX(s.x), screenY(s.y), 31, null, gold, 5)
    }
  }
  if (preview) guide(preview, m.camera)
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
  if (!preview) arena(m)
  c.restore()
}
