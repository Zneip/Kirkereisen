import { musicBox } from './carol.js'
import { motorSignal } from './errand-sites.js'
import { sailingAudio } from './regatta/sound.js'
import bank from './lyd.json' with { type: 'json' }
import { environment, nearbySheep, surfaceSound } from './soundscape.js'

// Decode once. Use independent short buffers for
// effects so a pitch change cannot run into a neighbouring sound.
export async function decodeSounds(ctx) {
  let bytes
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(bank.mp3)
  else {
    const encoded = atob(bank.mp3)
    bytes = new Uint8Array(encoded.length)
    for (let i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i)
  }
  const decoder = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, bank.rate) : ctx
  const source = await decoder.decodeAudioData(bytes.buffer)
  const ratio = source.sampleRate / bank.rate
  // Some decoders include the MP3 encoder and decoder delay in the PCM.
  const shift = source.length / ratio > bank.frames + 900 ? 1105 : 0
  const pcm = source.getChannelData(0)
  const clips = {}
  for (const [key, [offset, length]] of Object.entries(bank.clips)) {
    const start = Math.round((offset + shift) * ratio),
      frames = Math.round(length * ratio)
    const buffer = ctx.createBuffer(1, frames, source.sampleRate)
    buffer.getChannelData(0).set(pcm.subarray(start, start + frames))
    clips[key] = buffer
  }
  return clips
}

const phrases = {
  on: [523, 784],
  coin: [1047, 1568],
  gift: [523, 659, 784, 1047],
  milestone: [784, 1047, 1319, 1568],
  cabin: [523, 659, 784, 1047, 1319, 1568],
  morning: [659, 988, 784, 1175],
  site: [392, 494, 587],
  summit: [392, 587, 784, 988, 1175],
  caught: [659, 784, 988],
  record: [659, 784, 988, 1319, 1568],
  bridge: [330, 494, 659],
  wood: [330, 440],
  reward: [784, 1047, 1319, 1568, 2093],
  dock: [440, 659],
}

// A single mix for all game audio. Long sounds have independent envelopes,
// so finishing a sheep or changing bank never cuts a reward short.
export function createMix(ctx, clips, random = Math.random) {
  const now = () => ctx.currentTime
  function bus(output, level = 0) {
    const tap = ctx.createGain()
    tap.gain.value = level
    tap.connect(output)
    return tap
  }
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -10
  limit.knee.value = 5
  limit.ratio.value = 5
  limit.attack.value = 0.003
  limit.release.value = 0.18
  limit.connect(ctx.destination)
  const master = bus(limit, 0.86)
  const tracked = new Set()
  function start(node, time, offset = 0) {
    tracked.add(node)
    node.onended = () => {
      tracked.delete(node)
      node.disconnect()
    }
    if (offset) node.start(time, offset)
    else node.start(time)
  }
  function sample(name, gain = 1, rate = 1, delay = 0, output = master, loop = false) {
    const source = ctx.createBufferSource()
    source.buffer = clips[name]
    source.playbackRate.value = rate
    source.loop = loop
    const level = bus(output, gain)
    source.connect(level)
    start(source, now() + delay, loop ? random() * source.buffer.duration : 0)
    return { source, level }
  }
  function target(param, value, tau = 0.12) {
    param.setTargetAtTime(value, now(), tau)
  }
  // Loops start on first use. Stop inaudible layers instead of mixing
  // diesel, waves and a brook throughout the entire walk.
  const layers = new Map()
  const motorPan = ctx.createStereoPanner?.()
  motorPan?.connect(master)
  function layer(name, level, rate = 1, output = master) {
    let voice = layers.get(name)
    if (!voice) {
      if (!level) return
      voice = sample(name, 0, rate, 0, output, true)
      layers.set(name, voice)
    }
    if (level !== voice.volume) {
      target(voice.level.gain, level, name === 'mower' ? 0.085 : name === 'engine' ? 0.16 : 0.24)
      voice.volume = level
      if (!level) voice.since = now()
    }
    if (rate !== voice.rate) {
      target(voice.source.playbackRate, rate)
      voice.rate = rate
    }
    if (!level && now() - voice.since > 1.8) {
      voice.source.stop()
      layers.delete(name)
    }
  }

  // Short struck notes, with a brass overtone and a quiet octave.
  function partial(frequency, gain, duration, delay, output = master) {
    const voice = ctx.createOscillator(),
      env = bus(output)
    const at = now() + delay
    voice.frequency.value = frequency
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(gain, at + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    voice.connect(env)
    start(voice, at)
    voice.stop(at + duration + 0.006)
  }
  function tune(notes, delay = 0, pace = 0.105, volume = 0.064) {
    notes.forEach((f, i) => {
      const at = delay + i * pace
      partial(f, volume, 0.81, at)
      partial(f * 2.008, volume * 0.26, 0.4, at)
      partial(f * 3.06, volume * 0.09, 0.17, at)
    })
  }
  function bell(f, delay, weight) {
    for (const [ratio, amplitude, decay] of [
      [0.5, 0.47, 3.7],
      [1, 1, 3.3],
      [1.19, 0.34, 2.3],
      [1.5, 0.23, 1.9],
      [2.003, 0.52, 1.45],
      [2.75, 0.16, 0.5],
      [4.14, 0.085, 0.27],
    ]) {
      partial(f * ratio, 0.085 * weight * amplitude, decay, delay)
      partial(f * ratio + 1.14, 0.027 * weight * amplitude, decay, delay + 0.026)
    }
  }

  const direction = ctx.createStereoPanner?.()
  direction?.connect(master)
  const animal = bus(direction || master)
  let audible = -1,
    lastCall = -10,
    nextCall = 0,
    near = false,
    voiceIndex = 0
  function hush() {
    if (audible === -1) return
    target(animal.gain, 0, 0.036)
    audible = -1
    near = false
  }
  function listen(closest) {
    if (!closest) {
      hush()
      return
    }
    const { id, distance, pan, volume } = closest
    if (direction) target(direction.pan, pan, 0.085)
    target(animal.gain, volume, 0.07)
    const close = distance < 8
    if (audible !== id) nextCall = Math.max(lastCall + 1.15, now())
    if (close && !near) nextCall = Math.max(lastCall + 1.25, now())
    audible = id
    near = close
    if (now() < nextCall) return
    voiceIndex = (voiceIndex + 1 + Math.floor(random() * 2)) % 3
    const pitch = 0.91 + 0.039 * (id % 5) + random() * 0.044
    sample('bleat' + voiceIndex, 1, pitch, 0, animal)
    lastCall = now()
    nextCall = lastCall + (close ? 2.9 : 4.4) + random() * 2
  }
  let foot = 0
  function step(pos, deck) {
    const kind = surfaceSound(pos, deck)
    foot = (foot + 1 + Math.floor(random() * 3)) % 4
    const rate = 0.88 + random() * 0.2
    if (kind === 'wood') {
      sample('wood', 0.28, rate * 0.78)
      partial(131 + 7 * foot, 0.05, 0.145, 0)
    } else sample(kind + foot, kind === 'grass' ? 0.214 : 0.282, rate)
  }
  function cue(name, n = 0) {
    switch (name) {
      case 'church':
        bell(392, 0, 1)
        bell(294, 0.56, 0.75)
        break
      case 'tower':
        bell(523, 0, 0.88)
        break
      case 'bark':
        sample('bark', 0.63, 0.97 + random() * 0.06)
        break
      case 'parcel':
        sample('parcel', 0.59)
        break
      case 'fruit':
        tune([660, 988, 1320], 0, 0.061, 0.063)
        break
      case 'coin':
        tune(phrases.coin, 0, 0.074, 0.067)
        break
      case 'sheep':
        hush()
        tune(
          [
            [659, 988, 1319, 1568],
            [587, 880, 1175],
            [523, 784, 1047],
            [784, 988, 1175, 1568, 1976],
          ][n],
          0,
          0.121,
        )
        break
      case 'summit':
        tune(phrases.summit, n ? 0.77 : 0, 0.18)
        break
      case 'berries':
        sample('grass2', 0.22, 1.15)
        tune([784, 988, 1175], 0.09)
        break
      case 'bear':
        sample('grass3', 0.47, 0.72, 0.38)
        sample('grass1', 0.39, 0.74, 0.64)
        for (let i = 0; i < 14; i++)
          sample('grass' + (i % 4), 0.38 * (1 - i / 14), 0.63 + (i % 3) * 0.036, 1.15 + i * 0.195)
        tune([392, 494, 587, 784], 0.95, 0.12)
        break
      case 'door':
        sample('wood', 0.6, 0.68)
        sample('wood', 0.6, 0.74, 0.16)
        tune(phrases.reward, 0.38, 0.073)
        break
      case 'gearFit':
        sample('wood', 0.22, 1.84)
        partial(1380, 0.071, 0.087, 0)
        partial(2690, 0.045, 0.095, 0.035)
        break
      case 'beltFit':
        sample('grass1', 0.16, 1.8)
        partial(148, 0.068, 0.14, 0)
        partial(239, 0.04, 0.13, 0.035)
        break
      case 'driveJam':
        for (let i=0; i<4; i++) {
          sample('gravel' + i, 0.29, 1.85 - 0.35*i, i*0.085)
          partial(1572 - 269*i, 0.042, 0.092, i*0.085)
        }
        break
      case 'pick': {
        // Inharmonic steel ring and a short, gritty contact sound.
        const pitch = 1 + 0.018 * Math.sin(n * 2.3)
        sample('gravel' + (n % 4), 0.32, 1.84)
        partial(571 * pitch, 0.072, 0.11, 0)
        partial(1463 * pitch, 0.089, 0.37, 0)
        partial(2311 * pitch, 0.048, 0.24, 0.003)
        partial(3742 * pitch, 0.025, 0.14, 0.002)
        break
      }
      case 'gold':
        sample('split', 0.46, 0.73, 0.035)
        sample('gravel1', 0.51, 0.78, 0.086)
        sample('gravel3', 0.35, 1.16, 0.16)
        tune([1047, 1319, 1568, 2093], 0.22, 0.06)
        break
      case 'axe':
        sample('wood', 0.75, 1 + n * 0.035)
        sample('split', 0.52, 0.84 + n * 0.08, 0.012)
        break
      case 'wood':
        sample('split', 0.52, 0.66, 0.11)
        tune(phrases.wood, 0.27)
        break
      case 'bridge':
        for (let i = 0; i < 3; i++) sample('wood', 0.55, 0.82 + 0.104 * i, i * 0.143)
        tune(phrases.bridge, 0.44)
        break
      case 'depart':
        sample('horn', 0.55, 0.93)
        break
      case 'regattaStart':
        sample('horn', 0.35, 1.24)
        break
      case 'buoy':
        // Small brass bell on the course marker.
        partial(896, 0.046, 0.79, 0)
        partial(1413, 0.017, 0.52, 0)
        partial(2180, 0.009, 0.21, 0.002)
        break
      case 'dock':
        sample('wood', 0.31, 0.62)
        tune(phrases.dock, 0.14, 0.12, 0.05)
        break
      case 'leap':
        sample('cast', 0.49 * n, 1.16)
        break
      case 'splash':
        sample('splash', 0.53 * n, 0.95 + random() * 0.18)
        break
      case 'cast':
        sample('grass1', 0.24, 1.46)
        break
      case 'float':
        sample('cast', 0.48, 1.24)
        break
      case 'reel':
        // Ratchet teeth click faster under load. Short envelopes die with the reel.
        for (let i = 0; i < 3; i++) {
          const at = i * (0.036 - 0.015 * n)
          partial(1040 + n * 550 + random() * 140, 0.022, 0.028, at)
          partial(2860 + random() * 290, 0.009, 0.017, at + 0.004)
        }
        if (n > 0.5) partial(540 + n * 390, 0.025, 0.145, 0)
        break
      case 'tug':
        sample('cast', 0.16, 1.46)
        break
      case 'bite':
        sample('cast', 0.37, 0.81)
        break
      case 'miss':
        sample('cast', 0.35, 1.05)
        partial(277, 0.035, 0.3, 0.105)
        partial(220, 0.032, 0.33, 0.23)
        break
      case 'record':
      case 'caught':
        sample('splash', 0.42, 1.27)
        tune(phrases[name], 0.23)
        break
      default:
        if (phrases[name]) tune(phrases[name])
    }
  }
  let nextCheck = 0,
    previousMode = '',
    lastX,
    lastZ,
    lastMix
  const carol = musicBox(bus(master), partial, target)
  const hintPan = ctx.createStereoPanner?.()
  hintPan?.connect(master)
  let nextBeep = 0,
    nextJingle = 0
  function panHint(hint, pos, heading) {
    if (!hintPan) return
    const dx = hint.point[0] - pos[0],
      dz = hint.point[1] - pos[1]
    target(
      hintPan.pan,
      (dx * Math.cos(heading) + dz * Math.sin(heading)) / Math.max(1, hint.distance),
      0.035,
    )
  }
  function update(pos, heading, bag, travel, fishing, paused, mowerPosition, local, spraying = false, driveSpeed = 0) {
    const mode = paused ? 'pause' : travel ? 'ferry' : fishing ? 'fishing' : 'walk'
    if (mode === previousMode && now() < nextCheck) return
    nextCheck = now() + 0.1
    if (travel || mode !== previousMode || pos[0] !== lastX || pos[1] !== lastZ) {
      lastMix = paused ? {} : environment(pos, travel, fishing)
      lastX = pos[0]
      lastZ = pos[1]
      previousMode = mode
    }
    carol(now(), pos, mode === 'walk' && bag.grove?.plots)
    const mix = lastMix
    for (const key of ['grove', 'waves', 'brook', 'engine'])
      layer(
        key,
        driveSpeed && key === 'engine' ? 0.31 : spraying && key === 'brook' ? 0.82 : mix[key] || 0,
        key === 'engine' ? driveSpeed || mix.rpm : spraying ? 1.85 : 1,
      )
    let motor = mode === 'walk' ? motorSignal(pos, heading, bag, mowerPosition) : null
    if (mode === 'walk' && local) {
      const extra = local.motor
      if (extra?.driving) motor = { volume: 0.46, pan: 0 }
      else if (extra?.stage === 'active')
        motor = motorSignal(pos, heading, { per: 'search' }, extra.location)
      const keys = local.keySignal
      if (keys && now() >= nextJingle) {
        panHint(keys, pos, heading)
        const strength = 1 - keys.distance / 12
        const gain = 0.012 + 0.068 * strength
        // A heavier, lower note for the iron church key.
        const pitch = [1570, 1840, 975][keys.i]
        const out = hintPan || master
        partial(pitch, gain, 0.28, 0, out)
        partial(pitch * 2.68, gain * 0.42, 0.14, 0.004, out)
        partial(pitch * 1.39, gain * 0.73, 0.32, 0.082, out)
        partial(pitch * 2.12, gain * 0.46, 0.23, 0.108, out)
        nextJingle = now() + 1.05 + keys.distance * 0.11
      }
      const bot = local.robot
      if (bot && now() >= nextBeep) {
        panHint(bot, pos, heading)
        const proximity = 1 - bot.distance / 28
        const gain = 0.024 + 0.122 * proximity
        const pitch = 632 + bot.i * 94
        partial(pitch, gain, 0.165, 0, hintPan || master)
        partial(pitch * 1.32, gain, 0.195, 0.168, hintPan || master)
        nextBeep = now() + 0.69 + bot.distance * 0.046
      }
    }
    if (motor && motorPan) target(motorPan.pan, motor.pan, 0.08)
    layer('mower', motor?.volume ?? 0, 1, motorPan || master)
    listen(mode === 'walk' ? nearbySheep(pos, heading, bag) : null)
  }
  function stop() {
    target(master.gain, 0, 0.009)
    for (const source of tracked) source.stop(now() + 0.06)
    setTimeout(() => {
      master.disconnect()
      limit.disconnect()
    }, 105)
  }
  const sail = sailingAudio(ctx, { master, bus, sample, start, target, random })
  return { cue, update, step, stop, sail }
}

const soundKey = 'kirkereisen.lyd.v1'
const makeContext = globalThis.AudioContext && (() => new AudioContext())

// The player's choice is independent of the browser's autoplay permission.
export function gameSound($, note, context = makeContext, decode = decodeSounds) {
  const button = $('sound')
  const sailButton = $('sailSound')
  let ctx,
    loading,
    mix,
    enabled = true,
    generation = 0
  try {
    enabled = localStorage.getItem(soundKey) !== 'false'
  } catch {
    // Storage may be unavailable in a private window.
  }
  function state(next) {
    enabled = next
    for (const control of [button, sailButton]) {
      control.setAttribute('aria-pressed', String(next))
      control.title = control.disabled ? 'Lyd er utilgjengelig' : next ? 'Slå av lyden' : 'Slå på lyden'
    }
  }
  function silence() {
    const token = ++generation
    mix?.stop()
    mix = null
    // Let the fade finish, then release the audio device while muted.
    if (ctx?.suspend)
      setTimeout(() => {
        if (generation === token) ctx.suspend().catch(() => {})
      }, 125)
  }
  async function activate(announce) {
    const token = ++generation
    try {
      ctx ??= context()
      const running = ctx.resume()
      loading ??= decode(ctx)
      const [, bank] = await Promise.all([running, loading])
      if (token !== generation || !enabled) return
      mix = createMix(ctx, bank)
      if (announce) mix.cue('on')
    } catch (error) {
      if (token !== generation) return
      // Some browsers reject autoplay, others leave resume() pending until input.
      if (!announce && error.name === 'NotAllowedError') return
      loading = null
      state(false)
      note('Kunne ikke starte lyden. Trykk på lydknappen for å prøve igjen.')
    }
  }
  button.onclick = sailButton.onclick = () => {
    state(!enabled)
    try {
      localStorage.setItem(soundKey, String(enabled))
    } catch {
      // Keep the choice for this session.
    }
    if (enabled) return activate(true)
    silence()
  }
  function resume(event) {
    if (!enabled || document.hidden || event.target === button || event.target === sailButton || ctx?.state === 'running') return
    if (!mix) return activate(false)
    ctx.resume().catch(() => {})
  }
  addEventListener('pointerdown', resume)
  addEventListener('pointerup', resume)
  addEventListener('touchend', resume, { passive: true })
  addEventListener('keydown', resume)
  document.addEventListener?.('visibilitychange', () => {
    if (document.hidden) silence()
    else if (enabled) activate(false)
  })
  button.disabled = sailButton.disabled = !context
  state(enabled && !button.disabled)
  if (enabled && !document.hidden) activate(false)
  return {
    cue: (name, n) => mix?.cue(name, n),
    sail: (boat, wind) => mix?.sail(boat, wind),
    update: (...args) => mix?.update(...args),
    step: (pos, deck) => mix?.step(pos, deck),
  }
}
