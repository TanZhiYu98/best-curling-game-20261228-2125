export const tee = 34.75, radius = .145, house = 1.83, hog = tee - 6.4
export const halfWidth = 2.375, clockStep = 1 / 120
export const distance = s => Math.hypot(s.x - tee, s.y)
export const inHouse = s => distance(s) <= house + radius + 1e-8
export const clamp = (v, low, high) => Math.min(high, Math.max(low, v))

export const names = ['Ember', 'Glacier']
export const iceScale = 133
export const homeX = 918
export const screenX = (x, camera = tee) => homeX + (x - camera) * iceScale
export const screenY = y => 360 + y * iceScale

export function stone(id, team, x, y, angle = 0) {
  return { id, team, x, y, angle, vx: 0, vy: 0, spin: 0 }
}
