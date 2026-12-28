import { runout } from './stonePhysics.js'

export const tiers = ['Club', 'Regional', 'National', 'Elite']
export const skips = [
  ['Kit Bell', 'Guard', 1.28, 3.7, .23],
  ['Vera Holt', 'Takeout', 1.16, 3.4, .29],
  ['Bo Crane', 'Raise', 1.03, 3.25, .35],
  ['Tess Vale', 'Freeze', .78, 2.14, .4],
  ['Jiro Snow', 'Draw', .63, 1.83, .46],
  ['Mae North', 'Guard', .54, 1.4, .51],
  ['Lev Pine', 'Takeout', .4, 1.14, .6],
  ['Nia Strand', 'Raise', .32, .92, .66],
  ['Otto Glen', 'Freeze', .25, .76, .72],
  ['Luz Park', 'Guard', .18, .55, .81],
  ['Finn Reed', 'Takeout', .12, .4, .88],
  ['Ada Frost', 'Draw', .069, .24, .97]
].map(([name, style, lineError, weightError, sweep], i) =>
  ({ name, style, lineError, weightError, sweep, tier: tiers[Math.floor(i / 3)] }))

export function sweepController(match, s, plan) {
  const short = plan.goal - runout(s, match.rink, match.wear)
  if (plan.hit || short <= .08) return 0
  const remaining = Math.max(1, plan.goal - s.x)
  return match.skip.sweep * Math.min(1, 5 * short / remaining)
}
