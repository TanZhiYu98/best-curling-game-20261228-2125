import { newMatch } from './matchState.js'
import { stone, tee } from './sheetGeometry.js'
import { rinks } from './rinks.js'
import { skips } from './aiSkips.js'
import { seeded } from './random.js'
import { recordEnd } from './endScoring.js'
import { lineTo } from './stonePhysics.js'
import { shotCall } from './shotPlanner.js'

export function stageScene(scene, seed) {
  const rng = seeded(seed)
  const takeout = scene === 'takeout', final = scene === 'results'
  const m = newMatch(rinks[takeout ? 2 : 0], skips[8], 8, rng)
  const scores = scene === 'aim' ? [2, -1, 1, -2, 2, -1] : [2, -1, 1, -2, -1, 2]
  for (const n of final ? [2, -1, -1, 1, -2, -1, 2, 0, 1] : scores) {
    m.stones = Array.from({ length: Math.abs(n) }, (_, i) => stone(i, Number(n < 0), tee + i * .4, 0))
    recordEnd(m)
  }
  if (scene === 'aim') {
    m.count = 11
    const target = stone(8, 1, tee - .08, .24, -.42)
    m.stones = [stone(2, 1, tee - 2.63, -.18, .29), stone(5, 0, tee - .91, -1, -.68),
      target, stone(9, 0, tee + .84, .99, .78)]
    m.shot.weight = 38.5
    m.shot.aim = lineTo(m, m.shot, target.y, target.x)
    m.shot.call = shotCall(m, m.shot)
    return m
  }
  m.count = final ? 16 : takeout ? 13 : 10
  m.phase = final ? 'end' : 'travel'
  m.team = Number(takeout)
  const layout = takeout ? [[1, .77, -.82], [0, -.68, -.78], [1, .26, .68], [0, -.68, 1.02], [0, .34, -.17]] :
    [[1, -.04, -.03], [1, .78, -.74], [0, -.88, -.56], [0, .52, 1.18], [1, -.84, .92], [0, -2.11, .83]]
  m.stones = layout.map(([team, dx, y], i) => stone(i, final ? 1 - team : team, tee + dx, y, rng() * 5))
  m.shot.call = takeout ? 'Takeout' : 'Draw'
  m.ticks = 1000
  m.stamina = .72
  m.brush = takeout || final ? 0 : 1
  const x = takeout ? tee - .17 : tee - 2.6, y = takeout ? -.04 : -.31
  if (takeout) {
    m.shot.hit = true
    m.stones.at(-1).vx = 1.65
    m.stones.at(-1).vy = -.73
  }
  if (!final) {
    m.shooter = stone(m.count, m.team, x, y, -.52)
    m.shooter.vx = takeout ? .19 : .91
    m.shooter.vy = takeout ? .23 : -.19
    m.stones.push(m.shooter)
    m.trail = Array.from({ length: 181 }, (_, i) => {
      const d = (180 - i) / 24
      return [x - d, y + d * (takeout ? .08 : .43) - .061 * d * d, takeout ? 0 : 1]
    })
  }
  return m
}
