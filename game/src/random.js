export function seeded(seed) {
  let bits = (seed | 0) || 907
  function draw() {
    bits ^= bits << 13
    bits ^= bits >>> 17
    bits ^= bits << 5
    return (bits >>> 0) / 4294967296
  }
  // Diffuse nearby small match seeds before their first use.
  for (let i = 0; i < 6; i++) draw()
  return draw
}

export function normal(rng) {
  return Math.cos(2 * Math.PI * rng()) * Math.sqrt(-2 * Math.log(1 - rng()))
}
