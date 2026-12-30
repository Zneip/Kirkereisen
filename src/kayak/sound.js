import { decodeSounds } from '../sound.js'

// River loop and short splashes use Kirkereisen's existing sound bank.
// Trigger a splash at the catch, alternating the pan with the paddle.
export function riverSounds() {
  let ctx,
    master,
    bank,
    current,
    enabled = true,
    lastSide = 0
  function start() {
    if (!enabled || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.78
      master.connect(ctx.destination)
      decodeSounds(ctx)
        .then((clips) => {
          bank = clips
          current = ctx.createGain()
          current.gain.value = 0
          current.connect(master)
          const stream = ctx.createBufferSource()
          stream.buffer = bank.brook
          stream.loop = true
          stream.connect(current)
          stream.start()
        })
        .catch(() => {})
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function sample(id, volume, rate, side = 0) {
    if (!enabled || !bank) return
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = bank[id]
    source.playbackRate.value = rate
    gain.gain.value = volume
    source.connect(gain)
    if (side && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = side * 0.42
      gain.connect(pan).connect(master)
    } else gain.connect(master)
    source.start()
  }
  function flow(speed, stroke = 0) {
    if (!enabled || !current) return
    current.gain.setTargetAtTime(speed > 0 ? 0.22 + speed * 0.026 : 0, ctx.currentTime, 0.12)
    const side = Math.sign(stroke)
    if (side !== lastSide && Math.abs(stroke) > 0.52 && speed > 0) {
      sample('cast', 0.14 * Math.abs(stroke), 0.91 + Math.random() * 0.24, -side)
      lastSide = side
    }
  }
  function cue(type) {
    if (!ctx || !enabled) return
    if (type === 'rock' || type === 'log') sample('wood', 0.27, 0.75)
    if (type === 'boost' || type === 'finish') sample('splash', 0.34, 1.2)
    const signal = {
      hit: [920, 1570, 0.22],
      miss: [310, 172, 0.2],
      finish: [630, 1660, 0.65],
      go: [550, 620, 0.21],
    }[type]
    if (!signal) return
    const [from, to, length] = signal,
      now = ctx.currentTime
    const tone = ctx.createOscillator(),
      volume = ctx.createGain()
    tone.frequency.setValueAtTime(from, now)
    tone.frequency.exponentialRampToValueAtTime(to, now + length * 0.47)
    volume.gain.setValueAtTime(0, now)
    volume.gain.linearRampToValueAtTime(0.107, now + 0.012)
    volume.gain.exponentialRampToValueAtTime(0.0001, now + length)
    tone.connect(volume).connect(master)
    tone.start()
    tone.stop(now + length)
  }
  function toggle(next = !enabled) {
    if (next === enabled) return enabled
    if (enabled) flow(0)
    enabled = next
    if (enabled) start()
    if (master) master.gain.setTargetAtTime(enabled ? 0.78 : 0, ctx.currentTime, 0.018)
    return enabled
  }
  return { start, toggle, flow, cue }
}
