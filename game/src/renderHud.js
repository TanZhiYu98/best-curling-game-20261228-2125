import { c, box, label, circle, path, mountain, gradient, gold, white, ink, pale, colors } from './paint.js'
import { names, tee, clamp } from './sheetGeometry.js'
import { runout } from './stonePhysics.js'
import { houseRings } from './iceTexture.js'
import { weightBand } from './shotPreview.js'

export function panel(x, y, w, h) {
  c.save()
  c.shadowColor = '#03182d58'
  c.shadowBlur = 19
  c.shadowOffsetY = 8
  box(x, y, w, h, 16, gradient(x, y, x + w, y + h, '#193959', '#0a1c35', '#0c2743'), '#6488a9', 1.4)
  c.restore()
}

export function hammer(x, y) {
  c.save()
  c.translate(x, y)
  c.rotate(.65)
  box(-2.5, -7, 5, 19, 1, gold)
  box(-10, -11, 20, 9, 2, gold)
  c.restore()
}

export function scoreBox(m, x, y, w = 385, result = false) {
  const end = m.ends.length + (m.phase === 'end' ? 0 : 1)
  const start = Math.max(0, end - 9)
  const n = Math.max(end, m.length) - start
  const col = (w - 186) / n
  panel(x, y, w, 173)
  label(end <= m.length ? 'End ' + end + ' / ' + m.length : 'Extra end ' + (end - m.length), x + 19, y + 25, 22)
  if (!result) {
    hammer(x + w - 173, y + 25)
    label('Hammer  ' + names[m.hammer], x + w - 16, y + 26, 16, gold, 'right', 700, 135)
  }
  box(x + 12, y + 46, w - 24, 1, 0, '#45627e')
  for (let i = 0; i < n; i++) {
    const left = x + 126 + col * i
    const e = start + i
    if (e === end - 1) box(left, y + 52, col, 110, 5, '#305273')
    label(e + 1, left + col / 2, y + 65, 15, e === end - 1 ? gold : pale, 'center')
    for (let t = 0; t < 2; t++) {
      const score = m.ends[e]
      const pts = score?.team === t ? score.points : 0
      label(score ? pts : '·', left + col / 2, y + 99 + t * 42, 19, pts ? white : '#7896b4', 'center')
      if (result && pts && score.steal) circle(left + col / 2, y + 114 + t * 42, 3, gold)
    }
  }
  for (let t = 0; t < 2; t++) {
    const cy = y + 99 + t * 42
    circle(x + 22, cy, 7, colors[t])
    label(names[t], x + 38, cy, 21, white, 'left', 800, 82)
    label(m.total[t], x + w - 30, cy, 35, colors[t], 'center')
  }
  label('Total', x + w - 30, y + 65, 14, pale, 'center')
}

function miniSheet(m) {
  box(42, 285, 349, 44, 5, '#d5edf8')
  for (const x of [59, 373]) houseRings(x, 307, 14)
  box(42, 306.5, 349, 1, 0, '#09273d69')
  box(315, 285, 2, 44, 0, '#ba2749')
  for (const s of m.stones) {
    const active = s === m.shooter
    circle(59 + s.x / tee * 314, 307 + s.y * 9, active ? 5 : 2.5, colors[s.team], ink, 1)
  }
}

function weightMeter(m) {
  const x = 47, y = 564
  label(weightBand(m.shot.weight), x, y - 21, 17, gold)
  label(m.shot.weight.toFixed(2) + ' m', 385, y - 21, 17, pale, 'right')
  box(x, y, 337, 12, 6, gradient(x, 0, x + 337, 0, '#68b2cf', '#93ebcc', '#ffcd63', '#fa724e'))
  for (const w of [32.8, 36.7]) box(x + (w - 29) * 337 / 13, y, 3, 12, 0, ink)
  const at = x + (m.shot.weight - 29) * 337 / 13
  box(at - 6, y - 8, 12, 28, 5, white, ink, 2.5)
  for (const [i, name] of ['Guard', 'Draw', 'Takeout'].entries()) label(name, x + 50 + i * 112, y + 30, 15, pale, 'center')
}

export function drawHud(m, button, replaying) {
  const aiming = ['aim', 'charge'].includes(m.phase)
  scoreBox(m, 24, 68)
  panel(24, 249, 385, 120)
  label('Stones left', 43, 271, 15, pale)
  for (let t = 0; t < 2; t++) {
    const left = 8 - Math.floor((m.count + Number(t !== m.hammer)) / 2)
    for (let i = 0; i < 8; i++) circle(158 + t * 124 + i * 14, 271, 5, i < left ? colors[t] : '#365772')
  }
  miniSheet(m)
  mountain(58, 350, 27, pale)
  label(m.rink.name, 85, 350, 17, white)
  button('pause', 351, 333, 41, 31, 'Ⅱ')
  panel(24, 452, 385, 200)
  const playing = m.team ? m.skip.name : 'Your stone'
  label(replaying ? 'Replay   /   ' + playing : playing + '   /   ' + (Math.floor(m.count / 2) + 1) + ' of 8', 46, 480, 18, colors[m.team])
  const call = m.phase === 'reading' ? 'Reading the ice…' : m.shot.call
  const headline = m.note || (m.brush ? 'Sweeping!' : call)
  if (aiming) {
    label('Predicted: ' + call, 45, 512, 28, white, 'left', 800, 339, true)
    weightMeter(m)
    label(m.shot.turn === 1 ? 'Q   Curl up' : 'E   Curl down', 46, 625, 16, gold)
    label(m.phase === 'charge' ? 'Release to throw' : 'Click or hold for weight', 386, 625, 16, white, 'right')
  } else {
    label(headline, 45, 519, 39, white, 'left', 800, 339, true)
    const s = m.shooter
    label(m.shot.hit ? 'Contact' : m.brush && call === 'Draw' ? 'Draw to the button' : m.shot.turn > 0 ? 'Curl up' : 'Curl down', 47, 561, 18)
    if (m.shot.hit) label('Stone ' + (m.count + 1) + ' / 16', 386, 561, 17, pale, 'right')
    if (s && m.phase === 'travel' && !m.shot.hit) {
      const diff = runout(s, m.rink, m.wear) - tee
      label(Math.abs(diff).toFixed(1) + (diff > 0 ? ' m long' : ' m short'), 386, 561, 17, pale, 'right')
    }
    box(46, 587, 340, 10, 5, '#314e6c')
    box(46, 587, 340 * clamp(m.stamina, 0, 1), 10, 5, gold)
    label(replaying ? 'R   Back to match' : m.team ? 'Glacier on the ice' : 'Space   Sweep       Shift   Hard', 46, 625, 17, pale)
  }
}
