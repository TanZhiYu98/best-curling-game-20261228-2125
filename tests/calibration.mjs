import { newMatch } from '../game/src/matchState.js'
import { play } from './sweep.mjs'
import { applyAccuracyNoise } from '../game/src/shotPlanner.js'
import { lineTo } from '../game/src/stonePhysics.js'
import { seeded } from '../game/src/random.js'
import { rinks } from '../game/src/rinks.js'
import { tee, stone, inHouse } from '../game/src/sheetGeometry.js'
import { guard } from '../game/src/deliveryRules.js'

export function calibrate(skip) {
  const scores = []
  for (const [call, goal] of [['Draw', tee], ['Guard', tee - 3.1], ['Takeout', tee + 5.1]]) {
    let hits = 0
    for (let seed = 1; seed <= 200; seed++) {
      const m = newMatch(rinks[0], skip, 8, seeded(seed))
      m.team = m.count = 1
      if (call === 'Takeout') m.stones.push(stone(0, 0, tee, 0))
      const plan = { call, goal, weight: goal, turn: 1 }
      plan.aim = lineTo(m, plan, 0, Math.min(tee, goal))
      m.shot = applyAccuracyNoise(plan, skip, m.rng)
      play(m)
      const s = m.stones.find(t => t.id === 1)
      if (call === 'Takeout' ? !m.stones.some(t => t.id === 0) :
        s && (call === 'Draw' ? inHouse(s) : guard(s) && Math.abs(s.y) < .95)) hits++
    }
    scores.push(hits)
  }
  console.log(skip.name, 'draw / guard / takeout per 200', ...scores)
  return scores
}
