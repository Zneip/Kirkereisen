// Air rush, a short coin ping and an instrument warning. No audio downloads.
export function effects() {
  let ctx,
    noise,
    gain,
    enabled = true
  function start() {
    if (!enabled || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      gain = ctx.createGain()
      gain.gain.value = 0
      noise = ctx.createBiquadFilter()
      noise.type = 'lowpass'
      noise.Q.value = 0.3
      src.connect(noise).connect(gain).connect(ctx.destination)
      src.start()
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function wind(speed) {
    if (!ctx) return
    const level = enabled ? Math.min(24, speed) / 20 : 0
    noise.frequency.setTargetAtTime(250 + level * 930, ctx.currentTime, 0.12)
    gain.gain.setTargetAtTime(level * 0.24, ctx.currentTime, 0.1)
  }
  function cue(type) {
    if (!ctx || !enabled) return
    const [freq, peak, duration] = {
      ring: [1200, 1600, 0.29],
      finish: [720, 1850, 0.56],
      warn: [260, 205, 0.16],
      go: [730, 740, 0.24],
    }[type]
    const time = ctx.currentTime
    const oscillator = ctx.createOscillator(),
      env = ctx.createGain()
    oscillator.frequency.setValueAtTime(freq, time)
    oscillator.frequency.exponentialRampToValueAtTime(peak, time + 0.06)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(0.083, time + 0.01)
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    oscillator.connect(env).connect(ctx.destination)
    oscillator.start()
    oscillator.stop(time + duration + 0.01)
  }
  return {
    start,
    wind,
    cue,
    toggle(next = !enabled) {
      enabled = next
      if (enabled) start()
      else wind(0)
      return enabled
    },
  }
}
