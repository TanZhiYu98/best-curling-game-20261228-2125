export const rinks = [
  { name: 'Harbourside Club', ice: 'Keen ice · Big curl', mu: .016, curl: 1.16, wear: .0009, paint: '#125886' },
  { name: 'Old Mill Pond Hall', ice: 'Slow ice · Low curl', mu: .019, curl: .71, wear: .0005, paint: '#8a4235' },
  { name: 'Aurora Arena', ice: 'Fast ice · Medium curl', mu: .015, curl: .9, wear: .0013, paint: '#483c86' },
  { name: 'Glacier Cup Final', ice: 'Fast ice · Heavy wear', mu: .0146, curl: 1.06, wear: .0024, paint: '#126171' }
]

export function polish(wear, traversed, rink) {
  return wear.map((old, i) => {
    const shoulder = (traversed[i - 1] || 0) + (traversed[i + 1] || 0)
    return Math.min(.045, old + rink.wear * (traversed[i] + .25 * shoulder) / 35)
  })
}
