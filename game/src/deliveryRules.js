import { inHouse, tee, house, radius, hog, halfWidth } from './sheetGeometry.js'

export const outside = s => s.x - radius > tee + house || Math.abs(s.y) + radius >= halfWidth
export const guard = s => s.x >= hog && s.x < tee && !inHouse(s)

export function finishDelivery(before, stones, shooter) {
  const legal = stones.filter(s => !outside(s) && s.x - radius >= hog)
  const violation = shooter.id < 4 && before.some(s =>
    s.team !== shooter.team && guard(s) && !legal.some(t => s.id === t.id))
  if (violation) return { stones: before, note: 'Free guard restored' }
  const missed = shooter.x - radius < hog && !outside(shooter)
  return { stones: legal, note: legal.includes(shooter) ? '' : missed ? 'Short of the hog line' : 'Out of play' }
}
