import { distance, inHouse } from './sheetGeometry.js'

export function scoreEnd(stones) {
  const ranked = stones.filter(inHouse).sort((a, b) => distance(a) - distance(b))
  const team = ranked[0]?.team
  const other = ranked.find(s => s.team !== team)
  const cutoff = other ? distance(other) - 1e-7 : Infinity
  const points = ranked.filter(s => distance(s) < cutoff).length
  return { team: points ? team : null, points }
}

export function hammerAfter(hammer, result) {
  return result.points ? 1 - result.team : hammer
}

export function recordEnd(match) {
  const result = scoreEnd(match.stones)
  result.steal = result.points > 0 && result.team !== match.hammer
  match.ends.push(result)
  if (result.points) match.total[result.team] += result.points
  match.hammer = hammerAfter(match.hammer, result)
  match.complete = match.ends.length >= match.length && match.total[0] !== match.total[1]
  return result
}
