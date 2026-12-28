import { c, path, box, gradient, circle, gold, ink, white, colors } from './paint.js'
import { screenX, screenY } from './sheetGeometry.js'
import { seeded } from './random.js'

export function brushTrail(m) {
  const rng = seeded(811)
  const visible = m.trail.map(([x, y, sweep]) => [screenX(x, m.camera), screenY(y), sweep]).filter(p => p[0] > -40)
  if (visible.length < 2) return
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.setLineDash([12, 12])
  path(visible, null, '#48698486', 3)
  c.setLineDash([])
  let mark = []
  function paintStreak() {
    if (mark.length < 2) return
    path(mark, null, '#217eb85b', 64)
    path(mark, null, '#73ceffad', 55)
    path(mark, null, '#ffffff94', 40)
    for (let i = 0; i < 21; i++) {
      const dy = i * 2.5 - 25
      const tracks = mark.map(([x, y]) => [x, y + dy + Math.sin(x / 16 + i / 22) * 4 + rng() * 2])
      path(tracks, null, i % 4 ? '#ffffffc0' : '#438bbc83', .7 + rng() * 2)
    }
    for (const [x, y] of mark) {
      const offset = (rng() - .5) * 98
      path([[x + 5, y + offset - 12], [x, y + offset + 12]], null, '#ffffffac', 1.7)
      circle(x, y + offset, 1 + 2 * rng(), white)
    }
  }
  for (const p of visible) {
    if (p[2]) mark.push(p)
    else if (mark.length) {
      paintStreak()
      mark = []
    }
  }
  paintStreak()
  c.restore()
}

export function broom(x, y, m) {
  c.save()
  const wave = Math.sin(m.ticks * .079)
  c.translate(x + 56, y + 26 * wave)
  const rng = seeded(m.ticks >> 3)
  for (let i = 0; i < 64; i++) {
    const px = (rng() - .72) * 89, py = (rng() - .5) * 156
    path([[px, py], [px - rng() * 12, py * 1.16]], null, i % 4 ? '#ffffffed' : '#77ccef', 1 + rng() * 3)
  }
  c.rotate(.24 + wave * .14)
  c.shadowColor = '#07234288'
  c.shadowOffsetY = 9
  c.shadowBlur = 9
  box(-16, -52, 32, 104, 11, ink, white, 2)
  c.shadowColor = 'transparent'
  box(-13, -49, 26, 98, 9, m.team ? colors[1] : gold)
  box(-9, -41, 18, 82, 7, '#233852')
  for (let i = -35; i <= 35; i += 7) box(-6, i, 12, 2, 0, '#8396ae')
  c.rotate(-.75 - wave * .1)
  c.shadowColor = '#09203666'
  c.shadowOffsetX = 10
  box(-4, -235, 13, 239, 6, gradient(-4, 0, 9, 0, '#071629', '#75869d', '#091632'), ink, 1.5)
  c.shadowColor = 'transparent'
  for (const offset of [-55, -66, -77, -180]) box(-4, offset, 13, 6, 0, m.team ? colors[1] : gold)
  box(-6, -245, 17, 61, 6, ink)
  box(-5, -244, 15, 8, 4, m.team ? colors[1] : gold)
  circle(2, 0, 10, ink, '#91a7b9', 2)
  circle(2, 0, 4, white)
  c.restore()
}

export function impactSpray(x, y, t) {
  const rng = seeded(499)
  c.save()
  c.globalAlpha = 1 - t
  for (let i = 0; i < 42; i++) {
    const a = rng() * Math.PI * 2, length = (15 + rng() * 65) * (.6 + t)
    const dx = Math.cos(a) * length, dy = Math.sin(a) * length
    path([[x + dx, y + dy], [x + dx * .45 - 3, y + dy * .45], [x + dx * .45 + 3, y + dy * .45 + 2]], i % 3 ? white : gold)
  }
  c.restore()
}
