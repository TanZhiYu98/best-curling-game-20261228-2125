import { distance, tee, clamp, inHouse } from './sheetGeometry.js'
import { lineTo, simulateShot } from './stonePhysics.js'
import { previewShot } from './shotPreview.js'
import { guard } from './deliveryRules.js'
import { scoreEnd } from './endScoring.js'
import { normal } from './random.js'

export function previewLine(match, shot) {
  const preview = previewShot(match, shot)
  const hit = match.stones.find(s => s.id === preview.firstContact?.id)
  return { ...preview, hit, protectedGuard: match.count < 4 && hit && hit.team !== match.team && guard(hit) }
}

export const shotCall = (match, shot) => previewShot(match, shot).call

export function evaluatePosition(field, match) {
  const score = scoreEnd(field)
  const sign = score.team === 1 ? 1 : -1
  const late = match.count >= 12
  let value = sign * score.points * (late ? 7 : 2.3)
  for (const s of field) {
    const side = s.team ? 1 : -1
    if (inHouse(s)) value += side * (1.9 - distance(s) * .78)
    if (!late && guard(s) && Math.abs(s.y) < .95) value += side * (match.hammer ? .3 : 1.1)
  }
  if (match.hammer && score.team === 1 && score.points >= 2) value += 2
  if (match.hammer && !score.points && match.ends.length < match.length - 1) value += 1
  if (match.ends.length >= match.length - 1 && match.count === 15) {
    const lead = match.total[1] - match.total[0] + score.points * sign
    value += Math.sign(lead) * 30
  }
  return value
}

function candidates(match) {
  const sorted = [...match.stones].sort((a, b) => distance(a) - distance(b))
  const foe = sorted.find(s => !s.team)
  const own = sorted.find(s => s.team && s.x < tee - .5)
  const list = [['Draw', tee, 0, tee]]
  if (match.count < 11) list.push(['Guard', tee - 3.1, match.hammer ? .84 : 0, tee - 3.1])
  if (foe) {
    if (match.count >= 4 || !guard(foe)) list.push(['Takeout', foe.x, foe.y, foe.x + 5.1])
    list.push(['Freeze', foe.x, foe.y, foe.x - .22])
  }
  if (own) list.push(['Raise', own.x, own.y, tee + .2])
  return list
}

export function* searchShots(match, rng) {
  let best
  const { skip } = match
  for (const [call, x, y, goal] of candidates(match)) {
    for (const turn of [-1, 1]) {
      const center = lineTo(match, { turn, weight: goal }, y, x)
      for (const dw of [-.38, 0, .38]) {
        for (const offset of [-.41, -.11, 0, .11, .41]) {
          const choice = { aim: center + offset, weight: goal + dw, turn, call, goal: goal + dw }
          const field = simulateShot(match, choice, 1)
          let value = evaluatePosition(field, match) + (skip.style === call ? 1.35 : 0)
          if (match.count < 4 && call === 'Guard' && !match.hammer) value += 4
          if (!best || value > best.value) best = { ...choice, value }
        }
        yield
      }
    }
  }
  return applyAccuracyNoise(best, skip, rng)
}

export function applyAccuracyNoise(plan, skip, rng) {
  const aim = plan.aim + skip.lineError * normal(rng)
  const weight = clamp(plan.weight + skip.weightError * normal(rng), 25, 46)
  return { ...plan, aim, weight }
}

export function planReply(match, rng) {
  const search = searchShots(match, rng)
  let step
  do step = search.next()
  while (!step.done)
  return step.value
}
