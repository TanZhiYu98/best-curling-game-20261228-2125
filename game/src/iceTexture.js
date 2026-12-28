import { c, circle, gradient, path, box, label, mountain, white } from './paint.js'
import { seeded } from './random.js'
import { iceScale, house, screenX, screenY, tee, hog } from './sheetGeometry.js'

let grain
function pebble() {
  if (grain) return grain
  grain = document.createElement('canvas')
  grain.width = 1440
  grain.height = 720
  const g = grain.getContext('2d'), rng = seeded(432)
  const image = g.createImageData(grain.width, grain.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const light = rng() > .53
    image.data[i] = light ? 255 : 14
    image.data[i + 1] = light ? 255 : 64
    image.data[i + 2] = light ? 255 : 92
    image.data[i + 3] = rng() ** 4 * (light ? 51 : 27)
  }
  g.putImageData(image, 0, 0)
  for (let i = 0; i < 4100; i++) {
    const x = rng() * 1440, y = rng() * 720, length = rng() ** 4 * 260
    const rise = (rng() - .5) * (i % 9 ? .32 : 2) * length
    g.strokeStyle = i % 6 ? '#ffffff33' : '#0f476321'
    g.lineWidth = .2 + rng() * .9
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + length / 2, y + rise * .5 + rng() * 9, x + length, y + rise)
    g.stroke()
  }
  return grain
}

export function houseRings(x, y, r) {
  const disk = (fraction, ...palette) =>
    circle(x, y, fraction * r, gradient(x - r, y - r, x + r, y + r, ...palette))
  disk(1, '#174f9b', '#153d83', '#082c68')
  disk(2 / 3, '#ffffff', '#e4f4fc')
  disk(1 / 3, '#ff5161', '#da1437', '#ac1534')
  disk(.083, '#fff', '#dcedfd')
  if (r < 30) return
  circle(x, y, r + 5, null, '#1646785e', 1.4)
  for (let a = 0; a < 72; a++) {
    const cos = Math.cos(a * Math.PI / 36), sin = Math.sin(a * Math.PI / 36)
    const l = r - (a % 3 ? 7 : 13)
    path([[x + l * cos, y + l * sin], [x + (r - 3) * cos, y + (r - 3) * sin]], null, '#e8fbff80', 1.6)
  }
}

export function paintIce(m) {
  const x = screenX(tee, m.camera), h = screenX(hog, m.camera)
  box(0, 0, 1280, 720, 0, gradient(0, 20, 0, 700, '#89b4d2', '#daeffa', '#f5fcff', '#dceffa', '#86aecb'))
  for (let i = 0; i < 9; i++) {
    const y = screenY((i - 4) / 2)
    c.globalAlpha = m.wear[i] * 3.8
    box(0, y - 43, 1280, 86, 0, gradient(0, y - 43, 0, y + 43, '#5888ae00', '#306489', '#5888ae00'))
  }
  c.globalAlpha = 1
  if (x < 1550) houseRings(x, 360, house * iceScale)
  box(0, 359, 1280, 2, 0, '#0b345ca6')
  box(x - 1, 43, 2, 634, 0, '#0b345c9e')
  box(x + house * iceScale, 43, 2.5, 634, 0, '#0b345caa')
  box(h - 5, 43, 10, 634, 0, '#ba2445')
  for (let i = -8; i <= 0; i++) {
    const pos = x + i * 615 - 384
    c.globalAlpha = .28
    mountain(pos, 135, 58, '#345c87')
    label('Summit', pos, 172, 20, '#345c87', 'center', 800, 110, true)
    c.globalAlpha = 1
  }
  const shift = Math.round(x) % 1440
  c.save()
  c.beginPath()
  c.rect(0, 0, 1280, 720)
  c.clip()
  c.drawImage(pebble(), shift - 1440, 0)
  c.drawImage(pebble(), shift, 0)
  c.restore()
}

export function arena(m) {
  const rng = seeded(771)
  for (let bottom = 0; bottom < 2; bottom++) {
    c.save()
    c.beginPath()
    c.rect(0, 0, 1280, 720)
    c.clip()
    c.translate(0, bottom * 720)
    if (bottom) c.scale(1, -1)
    box(0, 0, 1280, 44, 0, '#0b1930')
    for (let i = 0; i < 110; i++) {
      const x = i * 12, y = rng() * 9
      circle(x, y, 7, ['#265c85', '#62799b', '#bf6444', '#253d61'][i % 4])
      circle(x + 1, y - 3, 4, '#deb996')
    }
    box(0, 10, 1280, 5, 0, '#8196ac')
    box(0, 15, 1280, 25, 0, m.rink.paint)
    const shift = (screenX(tee, m.camera) - 918) % 800
    for (let i = -5; i < 8; i++) {
      const x = i * 200 + shift
      const light = i % 2 === 0
      if (light) box(x, 15, 200, 25, 0, '#d9eafa')
      c.save()
      c.translate(x + 100, 28)
      if (bottom) c.scale(1, -1)
      const col = light ? m.rink.paint : white
      mountain(-70, 0, 22, col)
      label(['Northline', m.rink.name, 'Fjord Supply', 'Pebble & Hammer'][(i + 8) % 4], 9, 0, 15, col, 'center', 700, 135, true)
      c.restore()
    }
    box(0, 40, 1280, 7, 0, '#0b2943')
    box(0, 47, 1280, 25, 0, gradient(0, 47, 0, 72, '#173a5c60', '#173a5c00'))
    c.restore()
  }
}
