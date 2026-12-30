import { seeded } from '../game/src/random.js'
import { stone } from '../game/src/sheetGeometry.js'
import { newMatch, deliver, tickMatch } from '../game/src/matchState.js'
import { skips } from '../game/src/aiSkips.js'
import { rinks } from '../game/src/rinks.js'

export function layout(seed, rink) {
  const rng = seeded(seed)
  const sample = (start, span) => Math.round((start + span * rng()) * 10000) / 10000
  const stones = []
  const count = Math.floor(8 * rng())
  while (stones.length < count) {
    const x = sample(28.5, 8), y = sample(-2.2, 4.4)
    if (stones.every(s => Math.hypot(x - s.x, y - s.y) > .29)) {
      stones.push(stone(stones.length, (count - stones.length) % 2, x, y))
    }
  }
  return { rink, stones, wear: Array.from({ length: 9 }, () => sample(0, .045)),
    aim: sample(-2.2, 4.4), weight: sample(29, 13), turn: rng() < .5 ? -1 : 1 }
}

export function setup({ rink, stones, wear, aim, weight, turn }) {
  const m = newMatch(rinks[rink], skips[0], 8, seeded(1))
  m.count = stones.length
  m.stones = structuredClone(stones)
  m.wear = wear.slice()
  m.shot = { aim, weight, turn }
  return m
}

const empty = new Set()
export function play(m, keys = empty) {
  let first
  deliver(m)
  const hit = (a, b) => {
    first ??= { id: (a === m.shooter ? b : a).id, tick: m.ticks }
  }
  while (m.phase === 'travel') tickMatch(m, keys, hit)
  return first
}
