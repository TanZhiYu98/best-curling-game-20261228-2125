export const canvas = document.querySelector('#rink')
export const c = canvas.getContext('2d', { alpha: false })
export const ink = '#0b213b', pale = '#b6d3ec', gold = '#ffbc49', white = '#f8fcff'
export const colors = ['#ff772c', '#20d3ef']

export function box(x, y, w, h, r, color, edge, width = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  fill(color, edge, width)
}

export function circle(x, y, r, color, edge, width = 1) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  fill(color, edge, width)
}

export function path(points, color, edge, width = 1) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  if (color) c.closePath()
  fill(color, edge, width)
}

export function star(x, y, r, color) {
  const p = []
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, d = i % 2 ? r * .47 : r
    p.push([x + Math.sin(a) * d, y - Math.cos(a) * d])
  }
  path(p, color)
}

function fill(color, edge, width) {
  if (color) {
    c.fillStyle = color
    c.fill()
  }
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke()
  }
}

export function label(text, x, y, size, color = white, align = 'left', weight = 700, max = 1200, slant = false) {
  c.font = (slant ? 'italic ' : '') + weight + ' ' + size + 'px "DejaVu Sans",Arial,sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y, max)
}

export function gradient(x1, y1, x2, y2, ...colors) {
  const g = c.createLinearGradient(x1, y1, x2, y2)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  return g
}

export function mountain(x, y, size, color) {
  c.save()
  c.translate(x, y)
  c.scale(size / 48, size / 48)
  path([[-25, 13], [-6, -15], [2, -4], [9, -12], [27, 13], [16, 13], [9, 1], [6, 6], [10, 13], [-1, 13], [-7, 0], [-15, 13]], color)
  c.restore()
}
