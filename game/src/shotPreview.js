import { clockStep, distance, halfWidth, hog, house, inHouse, radius, tee } from './sheetGeometry.js'
import { finishDelivery, guard, outside } from './deliveryRules.js'
import { launch, stepStones } from './stonePhysics.js'

const cache = new WeakMap()
const side = halfWidth - radius, back = tee + house + radius

function crossing(x, y, s, tick) {
  const toBack = s.x > back ? (back - x) / (s.x - x) : Infinity
  const edge = Math.sign(s.y) * side
  const toSide = Math.abs(s.y) >= side ? (edge - y) / (s.y - y) : Infinity
  return toBack < toSide
    ? { kind: 'back', x: back, y: y + toBack * (s.y - y), tick }
    : { kind: 'side', x: x + toSide * (s.x - x), y: edge, tick }
}

export function previewShot(match, shot) {
  const { rink, stones, wear, count, team } = match
  const key = JSON.stringify([shot.aim, shot.weight, shot.turn, count, wear, team, rink, stones])
  const last = cache.get(match)
  if (last?.key === key) return last.result

  const field = stones.map(s => ({ ...s }))
  const shooter = launch(count, team, shot, rink)
  field.push(shooter)
  const points = []
  let firstContact = null, exit = null, tick = 0
  function onContact(a, b) {
    const target = a === shooter ? b : a
    firstContact ??= { id: target.id, x: shooter.x, y: shooter.y, tick }
  }
  // Keep simulating collisions and rule outcomes after the visible guide ends.
  for (;; tick++) {
    const { x, y } = shooter
    const moving = stepStones(field, shooter, rink, wear, 0, clockStep, onContact)
    if (!exit && (!firstContact || firstContact.tick === tick)) {
      if (!firstContact && outside(shooter)) exit = crossing(x, y, shooter, tick)
      if (!firstContact && !exit && !moving && shooter.x - radius < hog) {
        exit = { kind: 'hog', x: shooter.x, y: shooter.y, tick }
      }
      const end = exit || firstContact || shooter
      points.push([end.x, end.y])
    }
    if (!moving) break
  }
  // A restored board must survive a subsequent live throw mutating match.stones.
  const before = count < 4 ? stones.map(s => ({ ...s })) : stones
  const result = { points, exit, firstContact, team, ...finishDelivery(before, field, shooter) }
  result.call = outcomeText(stones, result, count)
  cache.set(match, { key, result })
  return result
}

export function weightBand(w) {
  return w < 32.8 ? 'Guard weight' : w < 36.7 ? 'Draw weight' : 'Takeout weight'
}

export function outcomeText(before, after, shooterId) {
  const { stones, note, team } = after
  if (note === 'Free guard restored' || note === 'Short of the hog line') return note
  const shooter = stones.find(s => s.id === shooterId)
  const removed = before.filter(s => s.team !== team && !stones.some(t => t.id === s.id))
  if (removed.length) return 'Removes ' + removed.length
  if (!shooter) return after.firstContact || after.shot?.hit ? 'Rolls out' : 'Out of play'
  if (guard(shooter)) return 'Guard'
  if (!inHouse(shooter)) return 'Rolls out'
  return stones.some(s => s !== shooter && distance(s) <= distance(shooter) + 1e-7)
    ? 'In the house' : 'Shot rock'
}
