import { c, box, label, circle, gradient, mountain, ink, gold, pale, white } from './paint.js'
import { rinks } from './rinks.js'
import { skips } from './aiSkips.js'
import { vista, portrait, victoryCup } from './clubArt.js'
import { panel, scoreBox } from './renderHud.js'
import { names } from './sheetGeometry.js'
import { houseRings } from './iceTexture.js'
import { granite } from './granite.js'

export function titleScreen(g, button) {
  box(0, 0, 770, 720, 0, gradient(0, 0, 770, 0, '#071a32', '#0d2948fa', '#13355200'))
  mountain(100, 105, 78, gold)
  label('Pebble &', 56, 191, 98, white, 'left', 800, 453, true)
  label('Hammer', 56, 282, 98, white, 'left', 800, 458, true)
  label('Curl past the guards. Steal the end.', 64, 360, 22, pale)
  button('select', 63, 408, 347, 64, 'Play match    ›', true)
  button('ladder', 63, 486, 347, 64, 'Ladder career   ' + g.wins + ' / 12')
  button('help', 63, 564, 347, 64, 'How to play')
}

export function selection(g, button) {
  const ladder = g.screen === 'ladder'
  box(0, 0, 1280, 720, 0, gradient(0, 0, 1160, 780, '#173d5c', '#081c34', '#071529'))
  label(ladder ? 'Ladder career' : 'Choose your rink', 50, 58, 44, white, 'left', 800, 580, true)
  if (ladder) label(g.wins === 12 ? 'Circuit champion' : (g.wins + 1) + ' / 12', 505, 58, 24, gold)
  button('menu', 1090, 28, 139, 53, '‹   Back')
  for (const [i, rink] of rinks.entries()) {
    const x = 50 + 299 * i, chosen = g.rink === i
    const active = !ladder
    if (active) button('rink' + i, x, 105, 281, 178, '', chosen)
    else box(x, 105, 281, 178, 12, chosen ? gold : '#22405c')
    vista(x + 4, 109, 273, 107, i)
    label(rink.name, x + 15, 237, 20, chosen ? ink : white)
    label(rink.ice, x + 15, 263, 15, chosen ? ink : pale)
  }
  label(ladder ? 'Beat each skip to advance' : 'Rival skips', 50, 325, 29, white)
  for (const [i, skip] of skips.entries()) {
    const x = 50 + Math.floor(i / 3) * 299, y = 359 + i % 3 * 74
    const chosen = i === g.skip, locked = ladder && i > g.wins
    if (!locked) button('skip' + i, x, y, 281, 65, '', chosen)
    else box(x, y, 281, 65, 9, '#193450')
    c.globalAlpha = locked ? .48 : 1
    portrait(x + 39, y + 33, i)
    label(skip.name, x + 82, y + 23, 19, chosen ? ink : white)
    label(skip.tier + '  /  ' + skip.style, x + 82, y + 46, 15, chosen ? ink : pale)
    if (ladder && i < g.wins) label('✓', x + 255, y + 30, 23, chosen ? ink : gold)
    c.globalAlpha = 1
  }
  label('Ends', 52, 648, 24)
  for (const [i, n] of [4, 6, 8].entries()) button('ends' + n, 142 + 83 * i, 620, 72, 56, String(n), g.length === n)
  label(skips[g.skip].name + '  ·  ' + rinks[g.rink].name, 895, 648, 19, pale, 'right', 700, 460)
  button('start', 947, 616, 281, 64, 'Start match    ›', true)
}

export function outcome(g, button) {
  const m = g.match, result = m.ends.at(-1)
  const final = g.screen === 'results', board = g.screen === 'board'
  const winner = Number(m.total[1] > m.total[0])
  const heading = final ? names[winner] + ' wins!' : board ? 'Linescore' :
    result.points ? names[result.team] + (result.steal ? ' steals ' : ' scores ') + result.points : 'Blank end'
  box(0, 0, 790, 720, 0, gradient(0, 0, 790, 0, '#071932fa', '#0a233ff7', '#11274400'))
  if (final) victoryCup(113, 124)
  label(heading, final ? 191 : 46, 126, 67, white, 'left', 800, final ? 421 : 575, true)
  label(final ? m.rink.name + '   /   ' + m.skip.name : board ? 'Stones inside the house count' : names[m.hammer] + ' has the next hammer', 50, 196, 23, pale)
  scoreBox(m, 48, 245, 555, true)
  circle(60, 448, 4, gold)
  label('Steal', 74, 448, 16, pale)
  if (final && g.career) label(g.wins + ' / 12 rivals beaten', 596, 448, 17, gold, 'right')
  else if (!board && result.points) {
    label(names[result.team] + (result.steal ? ' stole ' : ' scored ') + result.points + ' in end ' + m.ends.length, 596, 448, 17, white, 'right')
  }
  button(board ? 'resume' : final ? g.career ? 'ladder' : 'start' : 'next', 48, 515, 262, 62,
    board ? 'Resume' : final ? g.career ? 'Ladder' : 'Rematch' : m.complete ? 'Results' : 'Next end', true)
  if (final) button('menu', 325, 515, 221, 62, 'Main menu')
  else if (!board && m.replay) button('replay', 325, 515, 221, 62, 'Replay stone')
}

export function help(button) {
  panel(103, 56, 1074, 608)
  label('How to curl', 147, 116, 46, white, 'left', 800, 480, true)
  button('back', 974, 88, 155, 53, '‹   Back', true)
  const rows = [
    ['Aim', 'Point up or down the ice, or use A / D. Q / E or right-click changes curl.'],
    ['Weight', 'Hold to charge and release. Click or Enter throws at the W / S setting.'],
    ['Sweep', 'Hold Space or click to run farther and straighter. Shift brushes harder.'],
    ['Plan', 'Guard the front or draw into the rings. Freeze by stopping against a stone.'],
    ['Contact', 'Raise your guard into play or hit a rival with takeout weight.']
  ]
  for (const [i, [name, text]] of rows.entries()) {
    label(name, 150, 184 + i * 48, 21, gold)
    label(text, 285, 184 + i * 48, 20, white, 'left', 500, 839)
  }
  houseRings(243, 513, 87)
  granite(246, 511, 12, 0, -.4)
  granite(214, 527, 12, 0, .4)
  granite(283, 558, 12, 1, 0)
  label('Ember scores 2', 243, 631, 16, pale, 'center')
  const facts = [
    'Count each stone in the house closer than the nearest rival.',
    'The hammer throws last. The scoring team gives it up.',
    'Blanks keep the hammer. Ties go to extra ends.',
    'First four shots cannot remove rival guards between the hog',
    'and tee outside the rings. A foul resets the ice and costs the shot.'
  ]
  facts.forEach((text, i) => label(text, 381, 441 + i * 34, 19, white, 'left', 500, 740))
  label('Esc  Pause     Tab  Scores     R  Replay     M  Sound     F  Fullscreen', 381, 623, 18, gold, 'left', 700, 740)
}
