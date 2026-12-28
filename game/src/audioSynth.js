import { seeded } from './random.js'

let ctx, volume, slide, brush, crowd
export function unlock() {
  if (!window.AudioContext) return
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  volume = ctx.createGain()
  volume.gain.value = .32
  volume.connect(ctx.destination)
  const rng = seeded(441)
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = rng() * 2 - 1
  function noise(hz) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    band.type = 'bandpass'
    band.frequency.value = hz
    gain.gain.value = 0
    src.connect(band).connect(gain).connect(volume)
    src.start()
    return gain.gain
  }
  slide = noise(165)
  brush = noise(3600)
  crowd = noise(640)
}

export function sound(hz = 510, length = .08, gain = .24, delay = 0) {
  if (!ctx) return
  const tone = ctx.createOscillator(), envelope = ctx.createGain()
  const t = ctx.currentTime + delay
  tone.type = 'triangle'
  tone.frequency.value = hz
  envelope.gain.setValueAtTime(gain, t)
  envelope.gain.exponentialRampToValueAtTime(.0001, t + length)
  tone.connect(envelope).connect(volume)
  tone.start(t)
  tone.stop(t + length)
}

export function mix(muted, velocity, sweeping, venue) {
  if (!ctx) return
  const t = ctx.currentTime
  volume.gain.setTargetAtTime(muted ? 0 : .32, t, .02)
  slide.setTargetAtTime(velocity * .33, t, .04)
  brush.setTargetAtTime(sweeping * (.35 + .23 * Math.sin(32 * t)), t, .03)
  crowd.setTargetAtTime(venue ? venue * (.022 + .007 * Math.sin(t * 1.5)) : 0, t, .18)
}
