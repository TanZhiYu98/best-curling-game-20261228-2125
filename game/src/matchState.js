import { tee, clockStep, clamp } from './sheetGeometry.js'
import { launch, stepStones, lineTo, lane, speed } from './stonePhysics.js'
import { shotCall, searchShots } from './shotPlanner.js'
import { sweepController } from './aiSkips.js'
import { finishDelivery } from './deliveryRules.js'
import { recordEnd } from './endScoring.js'
import { polish } from './rinks.js'

export function newMatch(rink, skip, length, rng) {
  const m = { rink, skip, length, rng, total: [0, 0], ends: [], hammer: 1, wear: Array(9).fill(0) }
  beginEnd(m)
  return m
}

export function beginEnd(m) {
  m.count = 0
  m.stones = []
  prepare(m)
}

function prepare(m) {
  m.team = m.count % 2 ? m.hammer : 1 - m.hammer
  m.phase = m.team ? 'reading' : 'aim'
  m.search = m.team ? searchShots(m, m.rng) : null
  m.timer = .9
  m.camera = tee
  m.shooter = null
  m.stamina = 1
  m.brush = 0
  m.trail = []
  m.note = ''
  m.shot = { turn: 1, weight: tee - .24 }
  m.shot.aim = lineTo(m, m.shot, 0)
  m.shot.call = shotCall(m, m.shot)
}

export function deliver(m) {
  m.wearAtRelease = m.wear.slice()
  m.brushLog = []
  m.frames = []
  m.lastImpact = null
  m.before = m.stones.map(s => ({ ...s }))
  m.traversed = Array(9).fill(0)
  m.shooter = launch(m.count, m.team, m.shot, m.rink)
  m.stones.push(m.shooter)
  m.phase = 'travel'
  m.ticks = 0
}

function travel(m, keys, impact) {
  const s = m.shooter
  const hard = keys.has('shift') && m.stamina > 0
  m.brush = m.team ? sweepController(m, s, m.shot) :
    hard ? 1 : keys.has(' ') || keys.has('mouse') ? .62 : 0
  if (!speed(s)) m.brush = 0
  m.brushLog.push(m.brush)
  if (!m.team && hard) m.stamina = Math.max(0, m.stamina - clockStep / 5)
  const moving = stepStones(m.stones, s, m.rink, m.wear, m.brush, clockStep, (a, b, force) => {
    m.shot.hit = true
    if (force > .08) m.lastImpact = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tick: m.ticks }
    impact(a, b, force)
  })
  m.traversed[lane(s.y)] += clockStep * speed(s)
  if (m.ticks++ % 4 === 0 && speed(s)) m.trail.push([s.x, s.y, m.brush])
  const gap = tee - s.x - 2.6
  m.camera = tee - (gap <= 0 ? 0 : gap < 2 ? gap * gap / 4 : gap - 1)
  if (m.ticks % 6 === 1 || !moving) {
    m.frames.push({
      stones: m.stones.map(t => ({ ...t })), camera: m.camera, brush: m.brush,
      stamina: m.stamina, samples: m.trail.length, ticks: m.ticks, hit: m.shot.hit, lastImpact: m.lastImpact
    })
  }
  if (moving) return
  Object.assign(m, finishDelivery(m.before, m.stones, s))
  m.wear = polish(m.wear, m.traversed, m.rink)
  m.phase = 'settle'
  m.timer = m.note ? 1.1 : .55
  m.brush = 0
  m.replay = {
    wear: m.wearAtRelease, before: m.before, brushLog: m.brushLog,
    frames: m.frames, team: m.team, shot: m.shot, id: s.id, trail: m.trail,
    scoreboard: { hammer: m.hammer, total: m.total.slice(), ends: m.ends.slice() }
  }
}

export function tickMatch(m, keys, impact) {
  if (m.phase === 'travel') {
    for (let i = 0; i < (m.team ? 7 : 4) && m.phase === 'travel'; i++) travel(m, keys, impact)
    return
  }
  m.timer -= clockStep
  if (m.phase === 'reading') {
    const step = m.search.next()
    if (step.done) {
      m.shot = step.value
      m.phase = 'reply'
    }
  }
  if (m.phase === 'reply' && m.timer <= 0) deliver(m)
  if (m.phase === 'settle') {
    m.camera += (tee - m.camera) * .09
    if (m.timer <= 0) {
      if (++m.count === 16) {
        recordEnd(m)
        m.phase = 'end'
      } else prepare(m)
    }
  }
  if (m.phase === 'charge') {
    m.hold += clockStep
    if (m.hold < .2) return
    if (m.hold - clockStep < .2) m.shot.weight = 29
    m.shot.weight = clamp(m.shot.weight + clockStep * m.charging * 5, 29, 42)
    if (m.shot.weight === 42 || m.shot.weight === 29) m.charging *= -1
  }
}

export function replayFrame(m, index) {
  const { frames, team, shot, id, trail } = m.replay
  const snap = frames[Math.min(frames.length - 1, Math.floor(index))]
  const t = snap.lastImpact ? (snap.ticks - snap.lastImpact.tick) / 85 : 1
  return { ...m, ...snap, ...m.replay.scoreboard, team, shot: { ...shot, hit: snap.hit }, count: id, phase: 'travel',
    wear: m.replay.wear, note: '', impact: t < 1 ? { ...snap.lastImpact, t } : null,
    shooter: snap.stones.find(s => s.id === id), trail: trail.slice(0, snap.samples) }
}

export function rerunDelivery(replay, rink) {
  const { before, id, team, shot, wear, brushLog } = replay
  const field = before.map(s => ({ ...s }))
  const shooter = launch(id, team, shot, rink)
  field.push(shooter)
  for (const brush of brushLog) stepStones(field, shooter, rink, wear, brush, clockStep)
  return finishDelivery(before, field, shooter)
}
