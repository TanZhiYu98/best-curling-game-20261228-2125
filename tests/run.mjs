import test from 'node:test'
import assert from 'node:assert/strict'
import { stone, tee, hog, inHouse } from '../game/src/sheetGeometry.js'
import { seeded } from '../game/src/random.js'
import { launch, stepStones, simulateShot } from '../game/src/stonePhysics.js'
import { scoreEnd, recordEnd } from '../game/src/endScoring.js'
import { newMatch, deliver, tickMatch } from '../game/src/matchState.js'
import { planReply, shotCall, previewLine } from '../game/src/shotPlanner.js'
import { stageScene } from '../game/src/shotScenes.js'
import { polish } from '../game/src/rinks.js'
import { finishDelivery, guard } from '../game/src/deliveryRules.js'
import { skips } from '../game/src/aiSkips.js'
import { rinks } from '../game/src/rinks.js'
import { contact } from '../game/src/collisions.js'

const match = (i = 0) => newMatch(rinks[0], skips[i], 4, seeded(7))
const place = (team, dx, id = 0) => stone(id, team, tee + dx, 0)
function slide(weight, turn, brush = 0, rink = rinks[0]) {
  const s = launch(0, 0, { aim: 0, weight, turn }, rink)
  const field = [s], wear = Array(9).fill(0)
  for (let i = 0; i < 4500; i++) {
    if (!stepStones(field, s, rink, wear, brush)) return s
  }
  assert.fail('slide ran too long')
}

test('straight, mirrored turns and swept carry', () => {
  assert.equal(slide(tee, 0).y, 0)
  const a = slide(25, 1), b = slide(25, -1), c = slide(25, 1, 1)
  assert.ok(a.y < 0 && a.y === -b.y)
  assert.ok(c.x > a.x + 1.5 && Math.abs(c.y) < Math.abs(a.y))
})

test('guard, draw and takeout calibration across the circuit', () => {
  for (const rink of rinks) {
    assert.ok(guard(slide(31, 1, 0, rink)))
    assert.ok(Math.abs(slide(tee, 1, 0, rink).x - tee) < .1)
    assert.ok(slide(40, 1, 0, rink).x > tee + 1.83)
  }
})

test('momentum and restitution at first contact', () => {
  const a = place(0, 0), b = place(1, .28)
  a.vx = 1
  contact(a, b)
  assert.ok(Math.abs(a.vx + b.vx - 1) < .001)
  assert.ok(Math.abs(b.vx - a.vx - .92) < .001)
})

test('measures exclude equal stones, count only nearer ones', () => {
  for (let n = 1; n <= 3; n++) {
    const field = Array.from({ length: n }, (_, i) => place(0, .35 * i))
    field.push(place(1, -1.1), place(0, 1.5))
    assert.deepEqual(scoreEnd(field), { team: 0, points: n })
  }
  assert.equal(scoreEnd([place(1, -.6), place(0, .6)]).points, 0)
  assert.equal(scoreEnd([place(1, 1.975)]).points, 1)
})

test('guard removal rolls the board back only for the first four throws', () => {
  const before = [stone(0, 1, hog + 1, 0)]
  const shooter = place(0, 0, 3)
  assert.deepEqual(finishDelivery(before, [shooter], shooter).stones, before)
  shooter.id++
  assert.equal(finishDelivery(before, [shooter], shooter).stones[0], shooter)
})

test('blank retains hammer, extra end steal and hammer pass', () => {
  const m = match()
  for (let i = 0; i < 4; i++) recordEnd(m)
  assert.equal(m.complete, false)
  assert.equal(m.hammer, 1)
  m.stones = [place(0, 0)]
  assert.equal(recordEnd(m).steal, true)
  assert.equal(m.complete, true)
  m.stones = [place(1, 0)]
  recordEnd(m)
  assert.equal(m.hammer, 0)
})

test('one full end alternates 16 stones with hammer last', () => {
  const m = match(), keys = new Set(), order = []
  for (let i = 0; i < 20000 && m.phase !== 'end'; i++) {
    if (m.phase === 'aim') deliver(m)
    tickMatch(m, keys, () => {})
    if (m.phase === 'travel') order[m.count] = m.team
  }
  assert.deepEqual(order, Array.from({ length: 16 }, (_, i) => i % 2))
  assert.equal(m.ends.length, 1)
})

test('50 opening draws per skip, same seed', () => {
  for (const index of [0, 11]) {
    const m = match(index)
    const hits = Array.from({ length: 50 }, () => simulateShot(m, planReply(m, m.rng), 1).some(inHouse))
    const n = hits.filter(Boolean).length
    console.log(m.skip.name, n, '/ 50')
    assert.ok(index === 0 ? n <= 20 : n >= 35)
  }
})

test('shot names depend on first contact and remaining weight', () => {
  const m = match()
  const shot = { weight: 31, turn: 0, aim: 0 }
  assert.equal(shotCall(m, shot), 'Guard')
  shot.weight = tee
  assert.equal(shotCall(m, shot), 'Draw')
  m.stones = [place(1, 0)]
  assert.equal(shotCall(m, shot), 'Freeze')
  shot.weight = 40
  assert.equal(shotCall(m, shot), 'Takeout')
  m.stones = [place(0, -3)]
  assert.equal(shotCall(m, shot), 'Raise')
  m.stones[0].team = 1
  assert.ok(previewLine(m, shot).protectedGuard)
})

test('lane wear lengthens only affected routes', () => {
  const m = match(), shot = { weight: 32, turn: 0, aim: 0 }
  const clean = simulateShot(m, shot, 0)[0]
  const lanes = Array(9).fill(0)
  lanes[4] = 35
  m.wear = polish(m.wear, lanes, m.rink)
  assert.equal(m.wear[0], 0)
  assert.ok(simulateShot(m, shot, 0)[0].x > clean.x)
})

test('staged ends reproduce and the winning house agrees with the score', () => {
  for (const scene of ['cover', 'takeout', 'select', 'results']) {
    const m = stageScene(scene, 7)
    assert.equal(JSON.stringify(m), JSON.stringify(stageScene(scene, 7)))
    if (scene === 'results') {
      assert.equal(m.ends.length, 9)
      assert.ok(m.ends.at(-1).steal)
      assert.deepEqual(scoreEnd(m.stones), { team: 0, points: 1 })
      assert.deepEqual(m.total, [6, 5])
    } else assert.deepEqual(m.total, [5, 4])
  }
})
