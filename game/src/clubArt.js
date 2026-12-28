import { c, star, circle, box, path, mountain, gradient, ink, white, gold } from './paint.js'
import { seeded } from './random.js'

export function vista(x, y, w, h, index) {
  const rng = seeded(811 + index)
  const sky = ['#289fc9', '#f27251', '#11194f', '#2468ab'][index]
  const horizon = ['#fff1c2', '#ffdd93', '#28eec7', '#c9faff'][index]
  c.save()
  c.translate(x, y)
  c.scale(w / 280, h / 128)
  box(0, 0, 280, 128, 10, gradient(0, 0, 0, 108, sky, horizon))
  c.clip()
  circle(207, 45, 24, '#fff7ce')
  if (index === 2) {
    for (let i = 0; i < 280; i++) {
      const top = Math.sin(i * .036) * 15 + 5
      box(i, top, 1.5, 38, 0, gradient(i, top, i, top + 38, '#53ffef00', '#48ffdcb8'))
      circle(i, rng() * 70, .7, white)
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 52 - 18, b = (index === 3 ? 3 : 26) + rng() * 47
    path([[a - 75, 99], [a, b], [a + 74, 99]], i % 2 ? '#4b80aa' : '#345782')
    path([[a, b], [a + 74, 99], [a + 12, 99], [a + 14, b + 25]], '#173259')
    path([[a - 30, b + .4 * (99 - b)], [a, b], [a + 26, b + .35 * (99 - b)], [a + 6, b + 12], [a + 2, b + 18], [a - 4, b + 12]], '#def6ff')
  }
  box(0, 93, 280, 35, 0, gradient(0, 93, 0, 128, horizon, sky))
  for (let i = 0; i < 46; i++) box(rng() * 280, 94 + rng() * 36, 6 + rng() * 32, 1.4, 1, '#ffffff7b')
  for (let i = 0; i < 26; i++) {
    const a = rng() * 135, b = rng() * 33 + 54
    path([[a - 10, 99], [a, b], [a + 11, 99]], ink)
  }
  if (index === 0) {
    path([[58, 96], [64, 45], [76, 45], [82, 96]], white)
    box(61, 60, 18, 12, 1, '#ea4b35')
    box(60, 38, 20, 10, 1, ink)
    box(64, 40, 12, 6, 0, gold)
    path([[57, 38], [70, 27], [82, 38]], '#d93b32')
    path([[75, 43], [170, 26], [168, 55]], '#fff7bd60')
  } else if (index === 1) {
    box(45, 59, 64, 40, 1, '#a73527')
    path([[37, 64], [74, 36], [116, 64]], ink, white, 3)
    box(56, 72, 13, 17, 0, gold)
    circle(105, 87, 20, null, '#482330', 5)
    for (let a = 0; a < 7; a++) path([[105, 87], [105 + Math.cos(a * .9) * 20, 87 + Math.sin(a * .9) * 20]], null, '#482330', 3)
  }
  c.restore()
}

export function portrait(x, y, index) {
  c.save()
  c.translate(x, y)
  const skin = ['#f6b383', '#b87350', '#fdd1ae', '#935238'][index % 4]
  const cap = ['#4377d0', '#a23957', '#008c92', '#7656ba', '#bf6224'][index % 5]
  circle(0, 0, 28, '#b8daef')
  c.clip()
  box(-24, 12, 48, 28, 14, cap)
  circle(0, -3, 19, '#34202a')
  box(-15, -14, 30, 32, 13, skin)
  if (index % 3 === 2) box(-14, 6, 28, 15, 8, '#472c28')
  for (const i of [-1, 1]) {
    circle(i * 6, 1, 2, ink)
    if (index % 4 === 1) circle(i * 7, 1, 6, null, ink, 2)
  }
  path([[-4, 9], [0, 11], [5, 9]], null, index % 3 === 2 ? white : '#692631', 1.5)
  box(-18, -26, 36, 20, 9, cap)
  box(-20, -13, 40, 7, 2, white)
  mountain(0, -18, 12, white)
  c.restore()
}

export function victoryCup(x, y) {
  c.save()
  c.translate(x, y)
  const metal = gradient(-38, 0, 38, 0, '#e88117', '#ffe493', '#fffccc', '#ffba2d', '#c16511')
  for (const side of [-1, 1]) {
    circle(33 * side, -13, 17, null, gold, 6)
    star(61 * side, -39, 10, gold)
    star(49 * side, 18, 6, white)
  }
  box(-8, 5, 16, 32, 4, metal)
  box(-36, -35, 72, 57, [3, 3, 34, 34], metal)
  box(-40, -41, 80, 9, 4, metal)
  box(-27, 35, 54, 10, 5, metal)
  star(0, -11, 17, '#ba5e0a')
  c.restore()
}
