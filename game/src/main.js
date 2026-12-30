import { newMatch, tickMatch, deliver, beginEnd, replayFrame } from './matchState.js'
import { drawSheet, wideView } from './renderSheet.js'
import { drawHud, panel } from './renderHud.js'
import { titleScreen, selection, help, outcome } from './renderMenus.js'
import { stageScene } from './shotScenes.js'
import { seeded } from './random.js'
import { rinks } from './rinks.js'
import { skips } from './aiSkips.js'
import { shotCall } from './shotPlanner.js'
import { lineTo, speed } from './stonePhysics.js'
import { tee, clamp, iceScale, clockStep } from './sheetGeometry.js'
import { c, canvas, ink, white, gold, label, box } from './paint.js'
import { unlock, mix, sound } from './audioSynth.js'

const params = new URLSearchParams(location.search)
const scene = params.get('shot')
const frozen = ['cover', 'takeout', 'aim', 'select', 'results'].includes(scene)
const seed = Number(params.get('seed') || 7)
const saveKey = 'pebble-hammer-circuit'
const keys = new Set()
const g = {
  screen: frozen ? ['select', 'results'].includes(scene) ? scene : 'match' : 'menu',
  match: stageScene(scene, seed), rink: scene === 'select' ? 2 : 0, skip: scene === 'select' ? 7 : 0,
  length: 8, wins: 0, career: false, muted: false, games: 0, focus: 0, pointer: [-10, -10],
  impact: scene === 'takeout' ? { x: tee + .01, y: -.1, t: .21 } : null
}
if (!frozen) {
  try { g.wins = clamp(parseInt(localStorage.getItem(saveKey)) || 0, 0, 12) } catch {}
}

let buttons = []
const contains = b => g.pointer[0] >= b.x && g.pointer[0] < b.x + b.w &&
  g.pointer[1] >= b.y && g.pointer[1] < b.y + b.h

function button(id, x, y, w, h, title, primary = false) {
  const b = { id, x, y, w, h }
  const active = g.keyboard ? g.screen !== 'match' && buttons.length === g.focus : contains(b)
  buttons.push(b)
  const down = g.pressed === id && active ? 2 : 0
  box(x, y + down, w, h - down, 10, primary ? active ? '#ffd781' : gold : active ? '#345d80' : '#1e3e5c',
    active ? white : primary ? '#ffe39b' : '#466785', active ? 3 : 1)
  if (title) label(title, x + w / 2, y + h / 2 + down, Math.min(23, h * .44), primary ? ink : white, 'center', 700, w - 18)
}

function go(screen) {
  g.screen = screen
  g.focus = 0
  keys.clear()
  g.pressed = ''
  render()
  if (['select', 'ladder'].includes(screen)) g.focus = buttons.findIndex(b => b.id === 'start')
}

function action(id) {
  const m = g.match
  sound()
  if (id === 'select' || id === 'ladder') {
    g.career = id === 'ladder'
    if (g.career) {
      g.skip = Math.min(11, g.wins)
      g.rink = Math.floor(g.skip / 3)
    }
    go(id)
  } else if (id.startsWith('rink')) g.rink = +id.slice(4)
  else if (id.startsWith('skip')) {
    g.skip = +id.slice(4)
    if (g.career) g.rink = Math.floor(g.skip / 3)
  } else if (id.startsWith('ends')) g.length = +id.slice(4)
  else if (id === 'start') {
    g.match = newMatch(rinks[g.rink], skips[g.skip], g.length, seeded(seed + g.games++))
    g.impact = null
    go('match')
  } else if (id === 'menu') {
    g.match = stageScene('cover', seed)
    g.impact = null
    go('menu')
  } else if (id === 'next') {
    if (m.complete) {
      if (g.career && m.total[0] > m.total[1] && g.wins === g.skip) {
        g.wins++
        try { localStorage.setItem(saveKey, String(g.wins)) } catch {}
      }
      go('results')
    } else {
      beginEnd(m)
      go('match')
    }
  } else if (id === 'resume') go('match')
  else if (id === 'replay' && m.replay) {
    g.previous = g.screen
    g.frame = 0
    go('replay')
  } else if (id === 'back') go(g.previous)
  else if (['pause', 'board', 'help'].includes(id)) {
    if (m.phase === 'charge') m.phase = 'aim'
    g.previous = g.screen
    go(id)
  }
}

function render() {
  buttons = []
  const m = g.screen === 'replay' ? replayFrame(g.match, g.frame) : g.match
  if (g.screen === 'select' || g.screen === 'ladder') selection(g, button)
  else {
    const replay = g.screen === 'replay' || scene === 'takeout'
    drawSheet(m, g.screen === 'replay' ? m.impact : g.impact, replay)
    if (g.screen === 'menu') titleScreen(g, button)
    if (['end', 'results', 'board'].includes(g.screen)) outcome(g, button)
    if (['match', 'replay'].includes(g.screen)) drawHud(m, button, replay)
    if (['pause', 'help'].includes(g.screen)) {
      box(0, 0, 1280, 720, 0, '#03132590')
      if (g.screen === 'help') help(button)
      else {
        panel(405, 145, 470, 430)
        label('Paused', 640, 208, 45, white, 'center')
        button('resume', 454, 270, 372, 55, 'Resume', true)
        button('help', 454, 340, 372, 55, 'How to play')
        if (m.replay) button('replay', 454, 410, 372, 55, 'Replay last stone')
        else label('No replay yet', 640, 438, 20, '#aac2d4', 'center')
        button('menu', 454, 480, 372, 55, 'Leave match')
      }
    }
  }
  canvas.style.cursor = buttons.some(contains) ? 'pointer' : g.screen === 'match' ? 'crosshair' : 'default'
  const sliding = ['match', 'replay'].includes(g.screen) && m.phase === 'travel' && m.shooter
  mix(g.muted, sliding ? speed(m.shooter) : 0, sliding ? m.brush : 0, g.screen === 'match' ? g.rink + 1 : 0)
}

function collision(a, b, force) {
  if (force < .08) return
  g.impact = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: 0 }
  sound(275, .15, .55)
  sound(1150, .09, .36)
}

function update() {
  if (g.screen === 'replay') {
    g.frame += .44
    if (g.frame >= g.match.replay.frames.length) go(g.previous)
    return
  }
  if (g.screen !== 'match') return
  const m = g.match
  if (g.impact && (g.impact.t += clockStep * 3.8) >= 1) g.impact = null
  if (m.phase === 'aim') {
    const dy = Number(keys.has('d')) - Number(keys.has('a'))
    const dw = Number(keys.has('w')) - Number(keys.has('s'))
    m.shot.aim = clamp(m.shot.aim + dy * clockStep * .85, -3.3, 3.3)
    m.shot.weight = clamp(m.shot.weight + dw * clockStep * 3, 29, 42)
  }
  tickMatch(m, keys, collision)
  if (m.phase === 'end') {
    sound(680, .45)
    sound(912, .55, .25, .15)
    go('end')
  }
}

function point(e) {
  const rect = canvas.getBoundingClientRect()
  g.pointer = [(e.clientX - rect.left) * 1280 / rect.width, (e.clientY - rect.top) * 720 / rect.height]
  g.keyboard = false
}
function aim() {
  const m = g.match
  if (g.screen === 'match' && m.phase === 'aim' && !buttons.some(contains)) {
    const target = (g.pointer[1] - 360) / iceScale / (wideView(m) ? .7 : 1)
    m.shot.aim = lineTo(m, m.shot, clamp(target, -2.25, 2.25))
  }
}
canvas.addEventListener('contextmenu', e => e.preventDefault())
canvas.addEventListener('pointermove', e => {
  if (frozen) return
  point(e)
  aim()
})
canvas.addEventListener('pointerdown', e => {
  if (frozen || !e.isPrimary) return
  unlock()
  point(e)
  canvas.setPointerCapture(e.pointerId)
  const m = g.match
  if (e.button === 2) {
    if (m.phase === 'aim') {
      m.shot.turn *= -1
      aim()
    }
    return
  }
  g.pressed = buttons.find(contains)?.id
  if (g.pressed || g.screen !== 'match') return
  if (m.phase === 'aim') {
    aim()
    m.phase = 'charge'
    m.charging = 1
    m.hold = 0
  } else if (m.phase === 'travel') keys.add('mouse')
})
canvas.addEventListener('pointerup', e => {
  if (frozen || e.button !== 0 || !e.isPrimary) return
  keys.delete('mouse')
  point(e)
  if (g.screen === 'replay') action('back')
  else if (g.pressed && g.pressed === buttons.find(contains)?.id) action(g.pressed)
  else if (g.screen === 'match' && g.match.phase === 'charge') {
    g.match.shot.call = shotCall(g.match, g.match.shot)
    deliver(g.match)
  }
  g.pressed = ''
})

canvas.addEventListener('pointercancel', () => {
  keys.delete('mouse')
  g.pressed = ''
  if (g.match.phase === 'charge') g.match.phase = 'aim'
})
window.addEventListener('keydown', e => {
  if (frozen || e.ctrlKey || e.metaKey || e.altKey) return
  const key = e.key.toLowerCase(), m = g.match
  e.preventDefault()
  if (e.repeat) return
  unlock()
  keys.add(key)
  g.keyboard = true
  if (key === 'm') {
    g.muted = !g.muted
    if (!g.muted) sound()
  }
  else if (key === 'f') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen().catch(() => {})
  } else if (['help', 'replay'].includes(g.screen)) action('back')
  else if (key === 'h' && ['match', 'pause', 'menu'].includes(g.screen)) action('help')
  else if (key === 'r' && (g.screen === 'end' || g.screen === 'match' && ['aim', 'reading', 'reply'].includes(m.phase))) action('replay')
  else if (g.screen === 'match') {
    if (key === 'escape') action('pause')
    else if (key === 'tab') action('board')
    else if (m.phase === 'aim') {
      if (key === 'q' || key === 'e') m.shot.turn = key === 'q' ? 1 : -1
      if (key === 'a' || key === 'd') m.shot.aim += key === 'a' ? -.012 : .012
      if (key === 'w' || key === 's') m.shot.weight += key === 'w' ? .04 : -.04
      if (key === 'enter') {
        m.shot.call = shotCall(m, m.shot)
        deliver(m)
      }
    }
  } else if (key === 'escape') {
    if (['board', 'pause'].includes(g.screen)) action('resume')
    else if (g.screen !== 'end') action('menu')
  } else if (key === 'tab' && g.screen === 'board') action('resume')
  else if (key === 'enter' || key === ' ') action(buttons[g.focus]?.id || '')
  else if (key.startsWith('arrow') || key === 'tab') {
    const delta = ['arrowup', 'arrowleft'].includes(key) || e.shiftKey ? -1 : 1
    g.focus = (g.focus + delta + buttons.length) % buttons.length
  }
})
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', () => {
  keys.clear()
  if (!frozen && g.screen === 'match') action('pause')
})

let remainder = 0
window.advanceTime = ms => {
  if (frozen) return
  remainder += ms / 1000
  while (remainder >= clockStep) {
    update()
    remainder -= clockStep
  }
  const m = g.match
  if (['aim', 'charge'].includes(m.phase)) m.shot.call = shotCall(m, m.shot)
  render()
}
window.render_game_to_text = () => {
  const view = g.screen === 'replay' ? replayFrame(g.match, g.frame) : g.match
  const { phase, count, shot, stones, hammer, ends, total, team, stamina, brush } = view
  return JSON.stringify({ screen: g.screen, focus: buttons[g.focus]?.id, rink: g.rink, skip: g.skip,
    length: g.length, wins: g.wins, phase, count, shot, stones, hammer, ends, total, team, stamina, brush,
    career: g.career, muted: g.muted, wear: view.wear, notice: view.note,
    axes: 'Metres from hack, x right, y down. Tee at (34.75,0). Ember 0, Glacier 1.' })
}
let previous
let dirty = true
for (const event of ['pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'keydown', 'keyup']) {
  window.addEventListener(event, () => { dirty = true })
}
function loop(now) {
  const playing = g.screen === 'match' && (g.match.phase !== 'aim' || keys.size)
  if (dirty || playing || g.screen === 'replay') {
    window.advanceTime(previous ? Math.min(250, now - previous) : 0)
    dirty = false
  }
  previous = now
  requestAnimationFrame(loop)
}
render()
if (frozen) {
  render()
  window.__shotReady = true
} else requestAnimationFrame(loop)
