import { c, circle, gradient, box, white } from './paint.js'
import { seeded } from './random.js'

export function granite(x, y, r, team, angle) {
  c.save()
  c.translate(x, y)
  c.scale(r / 24, r / 24)
  c.shadowColor = '#07162899'
  c.shadowBlur = 8
  c.shadowOffsetY = 6
  circle(0, 1, 24, '#0c192c')
  c.shadowColor = 'transparent'
  circle(0, -1, 23, gradient(-11, -22, 10, 22, '#ffffff', '#9aa6b5', '#354051', '#192436', '#717d8b'))
  circle(0, -2, 20, gradient(0, -22, 0, 20, '#e2e6e9', '#647181', '#37475c'))
  c.beginPath()
  c.arc(0, -1, 21.6, 3.31, 4.91)
  c.strokeStyle = '#fafefece'
  c.lineWidth = 2
  c.stroke()
  const rand = seeded(570)
  for (let i = 0; i < 135; i++) {
    const a = rand() * 6.283, d = 15 + rand() * 6
    box(Math.sin(a) * d, Math.cos(a) * d - 2, rand() * 1.7, rand() * 1.7, 0, i % 2 ? '#1221339c' : '#ffffffb5')
  }
  const hues = team ? ['#bcffff', '#1ce4ff', '#009ccf', '#004973'] : ['#fff3a9', '#ffac21', '#ff5710', '#af2305']
  circle(0, -3, 16, gradient(-6, -20, 5, 14, ...hues), '#081b35', 1.6)
  circle(0, -4, 13, null, '#ffffff70', 1)
  c.translate(0, -3)
  c.rotate(angle)
  c.translate(0, 4)
  box(-13, -5, 28, 9, 5, '#111927a1')
  circle(-8, -4, 6, hues[3])
  box(-13, -11, 28, 10, 5, gradient(0, -11, 0, -1, ...hues), hues[3], 1.6)
  box(-10, -10, 22, 2, 1, '#ffffffcc')
  circle(-10, -7, 1.5, white)
  c.restore()
}
