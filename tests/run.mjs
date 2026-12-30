import test from 'node:test'
import assert from 'node:assert/strict'
import { stone, tee, hog, house, radius, halfWidth } from '../game/src/sheetGeometry.js'
import { seeded } from '../game/src/random.js'
import { launch, stepStones, simulateShot, runout } from '../game/src/stonePhysics.js'
import { scoreEnd, recordEnd } from '../game/src/endScoring.js'
import { newMatch, deliver, tickMatch, replayFrame, rerunDelivery } from '../game/src/matchState.js'
import { shotCall, previewLine } from '../game/src/shotPlanner.js'
import { previewShot, weightBand, outcomeText } from '../game/src/shotPreview.js'
import { layout, setup, play } from './sweep.mjs'
import { calibrate } from './calibration.mjs'
import fixtures from './fixtures/preview-divergence.json' with { type: 'json' }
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

test('live AI accuracy including automatic sweeping, 200 seeds per family', () => {
  const results = skips.map(calibrate)
  for (const [i, ceiling] of [80, 90, 100].entries()) {
    assert.ok(results[0][i] <= ceiling)
    assert.ok(results[11][i] >= [150, 140, 160][i] && results[11][i] <= 194)
  }
  let previous = 0
  for (let i = 0; i < results.length; i += 3) {
    const mean = results.slice(i, i + 3).reduce((sum, row) => sum + row[0], 0) / 3
    assert.ok(mean >= previous - 3)
    previous = mean
  }
})

test('predictions reflect the result even on own hits and protected guards', () => {
  const m = match()
  const shot = { weight: 31, turn: 0, aim: 0 }
  assert.equal(shotCall(m, shot), 'Guard')
  assert.equal(weightBand(31), 'Guard weight')
  shot.weight = tee
  assert.equal(weightBand(tee), 'Draw weight')
  assert.equal(shotCall(m, shot), 'Shot rock')
  m.count = 1
  m.stones = [place(1, 0)]
  assert.equal(shotCall(m, shot), 'In the house')
  shot.weight = 40
  assert.equal(shotCall(m, shot), 'Removes 1')
  m.stones = [place(0, -3)]
  assert.equal(weightBand(shot.weight), 'Takeout weight')
  const own = shotCall(m, shot)
  assert.notEqual(own, 'Removes 1')
  m.stones[0].team = 1
  assert.ok(previewLine(m, shot).protectedGuard)
  assert.equal(shotCall(m, shot), 'Free guard restored')
  m.stones[0].team = 0
  m.shot = shot
  play(m)
  assert.equal(own, outcomeText(m.before, m, m.count))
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
  for (const scene of ['cover', 'takeout', 'select', 'aim', 'results']) {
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

test('aim scene threads the guard to remove shot rock', () => {
  const m = stageScene('aim', 1), p = previewShot(m, m.shot)
  assert.deepEqual([m.phase, m.ends.length, m.count, m.team, m.hammer], ['aim', 6, 11, 0, 0])
  assert.equal(weightBand(m.shot.weight), 'Takeout weight')
  assert.equal(p.firstContact.id, 8)
  assert.equal(p.exit, null)
  assert.equal(p.call, 'Removes 1')
  assert.ok(!p.stones.some(s => s.id === 8))
})

function samePositions(actual, expected) {
  assert.deepEqual(actual.map(s => s.id), expected.map(s => s.id))
  for (const [i, s] of actual.entries()) {
    const t = expected[i]
    assert.ok(Math.hypot(t.x - s.x, t.y - s.y) <= 1e-9)
  }
}

function verifyPreview(m) {
  const p = previewShot(m, m.shot)
  const contact = play(m)
  assert.equal(p.firstContact?.id, contact?.id)
  assert.equal(p.firstContact?.tick, contact?.tick)
  assert.equal(p.call, outcomeText(m.before, m, m.count))
  assert.equal(p.note, m.note)
  samePositions(p.stones, m.stones)
  const stop = p.firstContact || p.exit
  assert.equal(p.points.length, stop ? stop.tick + 1 : m.ticks)
  if (stop) assert.deepEqual(p.points.at(-1), [stop.x, stop.y])
  if (p.exit) assert.equal(p.exit.tick + 1, m.ticks)
  assert.ok(p.points.every(([x, y]) => x <= tee + house + radius && Math.abs(y) <= halfWidth - radius))
  return p
}

test('120 Hz preview matches live first hit, exit, outcome and finals', () => {
  for (let seed = 1; seed <= 2000; seed++) {
    for (let rink = 0; rink < 4; rink++) verifyPreview(setup(layout(seed, rink)))
  }
})

test('all legacy first-contact disagreements match their recorded live results', () => {
  assert.equal(fixtures.length, 24)
  for (const row of fixtures) {
    const p = verifyPreview(setup(row))
    assert.equal(p.firstContact?.id ?? null, row.liveFirstContactId)
    assert.equal(p.call, row.liveOutcome)
  }
})

test('first exit clips the guide even with extreme aim', () => {
  for (const [weight, aim, turn, kind] of [[42, 0, 1, 'back'], [40, 2.2, -1, 'side'],
    [40, 2.2, 1, 'back'], [29, -3.3, 1, 'side'], [42, 3.3, -1, 'side'], [28, 0, 1, 'hog']]) {
    const m = match()
    m.shot = { weight, aim, turn }
    const p = verifyPreview(m)
    assert.equal(p.exit.kind, kind)
    assert.equal(p.call, kind === 'hog' ? 'Short of the hog line' : 'Out of play')
  }
})

test('crowded sheet uncached median at most 4 ms', () => {
  const m = match()
  m.wear.fill(.045)
  m.count = 15
  m.stones = Array.from({ length: 15 }, (_, i) => stone(i, i % 2, tee - 3 + i % 5, Math.floor(i / 5) - 1))
  for (const weight of [29, 42]) verifyPreview({ ...m, stones: structuredClone(m.stones), shot: { ...m.shot, weight } })
  const times = []
  for (let i = 0; i < 61; i++) {
    m.shot.aim = i / 30 - 1
    const start = performance.now()
    const p = previewShot(m, m.shot)
    times.push(performance.now() - start)
    assert.equal(previewShot(m, m.shot), p)
  }
  const median = times.sort((a, b) => a - b)[30]
  console.log('15 stones median ms', median)
  assert.ok(median <= 4)
})

test('release wear reproduces live runout, frame positions and swept finish', () => {
  const m = match()
  m.wear = [0, .009, .016, .02, .036, .028, .018, 0, 0]
  const release = m.wear.slice()
  m.shot.weight = 32
  const live = []
  function observe(wear) {
    live[m.ticks] = { x: m.shooter.x, y: m.shooter.y, stop: runout(m.shooter, m.rink, wear) }
  }
  // travel reads Shift at the start of every physics tick, before the next step.
  play(m, { has(key) {
    if (key === 'shift') {
      observe(m.wear)
      return m.ticks >= 500 && m.ticks < 530
    }
    return key === ' ' && m.ticks >= 100 && m.ticks <= 400
  } })
  observe(m.wear)
  const { replay } = m
  assert.deepEqual(replay.wear, release)
  assert.notDeepEqual(m.wear, release)
  assert.equal(replay.brushLog.length, m.ticks)
  assert.equal(replay.brushLog.filter(b => b === .62).length, 301)
  assert.equal(replay.brushLog.filter(b => b === 1).length, 30)
  assert.equal(m.stones.length, 1)
  samePositions(rerunDelivery(replay, m.rink).stones, m.stones)
  for (const i of replay.frames.keys()) {
    const frame = replayFrame(m, i), sample = live[frame.ticks]
    const s = frame.shooter
    assert.ok(Math.hypot(s.x - sample.x, s.y - sample.y) <= 1e-9)
    assert.ok(Math.abs(runout(s, frame.rink, frame.wear) - sample.stop) <= 1e-9)
  }
  const wrong = rerunDelivery({ ...replay, wear: m.wear }, m.rink).stones[0]
  const drift = Math.hypot(wrong.x - m.shooter.x, wrong.y - m.shooter.y)
  console.log('post-shot wear drift m', drift, 'frames', replay.frames.length)
  assert.ok(drift > 1e-4)
})

test('AI replay uses recorded brush and restores the pre-shot field', () => {
  const m = match(11)
  m.team = m.count = 1
  m.stones = [place(0, 0)]
  m.shot = { aim: 0, weight: 34, goal: tee, turn: 0 }
  play(m)
  assert.ok(m.replay.brushLog.some(b => b > 0))
  assert.ok(m.shot.hit)
  const copy = structuredClone(m.replay)
  samePositions(rerunDelivery(m.replay, m.rink).stones, m.stones)
  assert.deepEqual(m.replay, copy)
})
