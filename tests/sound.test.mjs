import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nearbySheep, waterNear, surfaceSound, environment } from '../src/soundscape.js'
import { musicBox } from '../src/carol.js'
import { churchTrees } from '../src/christmas.js'
import { gameSound, createMix } from '../src/sound.js'
import { start, piers, summit } from '../src/world.js'
import { peaks } from '../src/landmarks.js'
import places from '../src/funn.json' with { type: 'json' }
import bank from '../src/lyd.json' with { type: 'json' }

test('Juletreet spiller én melodi som dempes med avstand og stopper når treet er borte', () => {
  const output = { gain: 0 }, notes = [], levels = []
  const music = musicBox(output, (f, v) => { if (v > .06) notes.push(f) }, (_, v) => levels.push(v))
  const play = (t,pos,plots) => music(t,pos,plots,Date.parse('2027-01-02T12:00Z'))
  const group = [[1, 0, 0, 4], [2, 0, 0, 4]]
  play(0, [0,0], [[1,0,0,2]])
  play(1, [11,0], group)
  assert.equal(notes.length, 0)
  play(2, [0,0], group)
  assert.equal(notes.length, 1)
  assert.ok(Math.abs(notes[0] - 466.16) < .1)
  play(2.2, [8,0], group)
  assert.ok(levels[0] === 1 && levels[1] > 0 && levels[1] < 1)
  play(2.4, [0,0], [])
  assert.equal(levels.at(-1), 0)
  play(5, [0,0], group)
  assert.equal(notes.at(-1), notes[0])
  for (let i = 1; i < 300; i++) play(5 + i/10, [0,0], group)
  assert.ok(Math.abs(notes.at(-1) - 622.25) < .1)
  play(36, [0,0], null)
  assert.equal(levels.at(-1), 0)
})

test('Kirketrær og egenplantede trær spiller samme Weyse-melodi i roligere tempo, med C på «så»', () => {
  const end = Date.parse('2027-01-01T00:00:00+01:00')
  function opening(pos,plots,when) {
    const notes = []
    let time = 0
    const play = musicBox({}, (f,gain,duration,delay) => {
      if (gain > .06) notes.push([Math.round(69 + 12*Math.log2(f/440)), time + delay])
    }, () => {})
    for (let i=0; i<80; i++) {
      time = i/10
      play(time, pos, plots, when)
    }
    return notes
  }
  const own = opening([20,40], [[20,40,0,4]], end+1)
  assert.deepEqual(own.slice(16,20).map(n=>n[0]), [77,72,75,74])
  assert.ok(Math.abs(own[17][1] - own[16][1] - .608) < .001)
  for (const {gift,id} of churchTrees) {
    assert.deepEqual(opening(gift, [], end-10000), own, id)
    assert.deepEqual(opening(gift, [[...gift,0,4]], end-10000), own, id)
    assert.deepEqual(opening(gift, [], end), [], id)
    assert.deepEqual(opening(gift, false, end-10000), [], id)
  }
})

test('Hele lydbanken finnes i spillet med skille mellom hvert klipp', () => {
  const bytes = Buffer.from(bank.mp3, 'base64')
  assert.ok(bytes.length > 700000 && bytes.length < 900000)
  assert.equal(bank.rate, 24000)
  let end = 0
  for (const [offset, length] of Object.values(bank.clips)) {
    assert.ok(offset > end && length > 0)
    end = offset + length
  }
  assert.ok(end < bank.frames)
  for (const id of [
    'grove',
    'brook',
    'waves',
    'engine',
    'horn',
    'mower',
    'bark',
    'parcel',
    'gull0',
    'gull1',
    'sail',
    'bow',
    'wood',
    'split',
    'cast',
    'splash',
    ...[0, 1, 2, 3].flatMap((i) => ['grass' + i, 'gravel' + i]),
    'bleat0',
    'bleat1',
    'bleat2',
  ])
    assert.ok(bank.clips[id], id)
})

test('Sauen høres tydeligere nært og bytter side når kameraet snur', () => {
  const [x, z] = places.sheep[1]
  const bag = { sheep: [], diamond: false }
  const far = nearbySheep([x - 18, z], 0, bag)
  const near = nearbySheep([x - 3, z], 0, bag)
  assert.equal(far.id, 1)
  assert.equal(near.id, 1)
  assert.ok(near.volume > far.volume * 3 && near.pan > 0)
  assert.ok(nearbySheep([x - 3, z], Math.PI, bag).pan < 0)
  bag.sheep.push(1)
  assert.equal(nearbySheep([x - 3, z], 0, bag), null)
  assert.equal(nearbySheep([summit[0] + 9, summit[1]], 0, bag), null)
  assert.equal(nearbySheep(summit, 0, bag), null)
  assert.equal(nearbySheep(peaks[0].sheep, 0, bag).id, places.sheep.length)
  bag.diamond = true
  assert.equal(nearbySheep(peaks[0].sheep, 0, bag), null)
})

test('Skrittene skiller grus, gress, brygge og egen bro', () => {
  const land = () => null
  assert.equal(surfaceSound(start, land), 'gravel')
  assert.equal(surfaceSound(places.sheep[1], land), 'grass')
  assert.equal(surfaceSound(piers[1], land), 'wood')
  assert.equal(
    surfaceSound(start, () => 0),
    'wood',
  )
})

test('Sildring, bølger og motor følger terrenget og fergeturen', () => {
  assert.deepEqual(waterNear(start), { waves: 0, brook: 0 })
  const coast = environment(piers[0], null, false)
  const river = environment([523, -60], null, false)
  const lake = environment(places.fishing.find((p) => p.kind === 2).bank, null, false)
  assert.ok(river.brook > 0 && river.waves === 0)
  assert.ok(coast.brook === 0 && coast.waves > lake.waves && lake.waves > 0)
  assert.ok(environment([523, -60], null, true).brook < river.brook)
  const departure = environment(piers[0], { t: 0 }, false)
  const underway = environment(piers[0], { t: 0.5 }, false)
  assert.ok(coast.engine === 0 && departure.engine > 0 && departure.engine < underway.engine)
  assert.ok(underway.rpm > departure.rpm)
  assert.ok(environment(summit, null, false).grove < environment(start, null, false).grove)
})

function soundPage(t) {
  const control = () => ({
    setAttribute(key, value) {
      this[key] = value
    },
  })
  const button = control(), sailButton = control()
  const messages = []
  const events = {}
  const listen = (type, fn) => {
    events[type] = fn
  }
  const saved = new Map()
  const globals = {
    document: { addEventListener: listen, hidden: false },
    addEventListener: listen,
    localStorage: { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) },
  }
  for (const [key, value] of Object.entries(globals)) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (prior) Object.defineProperty(globalThis, key, prior)
      else delete globalThis[key]
    })
  }
  const load = (factory, decode) =>
    gameSound(
      (id) => id === 'sailSound' ? sailButton : button,
      (msg) => messages.push(msg),
      factory,
      decode,
    )
  return { load, button, sailButton, events, messages }
}

const settle = () => new Promise((resolve) => setImmediate(resolve))

test('Lyden er på fra start og spiller uten knappetrykk når nettleseren tillater det', async (t) => {
  const { load, button, messages, events } = soundPage(t)
  const played = []
  const ctx = {
    state: 'running',
    resume: async () => {},
    createDynamicsCompressor: () => ({
      threshold: {},
      knee: {},
      ratio: {},
      attack: {},
      release: {},
      connect() {},
    }),
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({
      playbackRate: {},
      connect() {},
      start() {
        played.push(this.buffer)
      },
    }),
  }
  const sound = load(
    () => ctx,
    async () => ({ horn: 'ferje', bark: 'voff' }),
  )
  assert.equal(button.title, 'Slå av lyden')
  assert.equal(button['aria-pressed'], 'true')
  await settle()
  sound.cue('depart')
  sound.cue('bark')
  assert.deepEqual(played, ['ferje', 'voff'])
  events.keydown({})
  assert.deepEqual(messages, [])
})

test('Tast, mus og berøring kan starte lyd etter blokkert autospill med én dekoding', async (t) => {
  const { load, button, messages, events } = soundPage(t)
  for (const type of ['keydown', 'pointerdown', 'pointerup', 'touchend']) {
    let unlocked = false,
      decodes = 0,
      mixes = 0
    const ctx = {
      state: 'suspended',
      async resume() {
        if (!unlocked) throw new DOMException('Blocked', 'NotAllowedError')
        this.state = 'running'
      },
      createDynamicsCompressor() {
        mixes++
        return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {} }
      },
      createGain: () => ({ gain: {}, connect() {} }),
    }
    load(
      () => ctx,
      async () => {
        decodes++
        return {}
      },
    )
    await settle()
    assert.equal(button['aria-pressed'], 'true')
    assert.equal(mixes, 0)
    unlocked = true
    await events[type]({})
    await events.pointerup({})
    assert.equal(mixes, 1)
    assert.equal(decodes, 1)
    assert.deepEqual(messages, [])
  }
})

test('Demping under første dekoding varer også etter fanebytte og omlasting', async (t) => {
  const { load, button, sailButton, messages, events } = soundPage(t)
  let resolve,
    started = 0
  const sound = load(
    () => ({
      resume() {
        started++
      },
    }),
    () =>
      new Promise((r) => {
        resolve = r
      }),
  )
  sound.cue('church')
  sound.step(start)
  assert.equal(started, 1)
  assert.equal(sailButton['aria-pressed'], 'true')
  sailButton.onclick()
  assert.equal(sailButton['aria-pressed'], 'false')
  resolve({})
  await settle()
  document.hidden = true
  events.visibilitychange()
  document.hidden = false
  events.visibilitychange()
  events.keydown({})
  assert.equal(started, 1)
  assert.equal(button['aria-pressed'], 'false')
  assert.equal(button.title, 'Slå på lyden')
  assert.deepEqual(messages, [])
  load(() => {
    throw Error('Audio unavailable')
  })
  assert.equal(button.title, 'Slå på lyden')
  assert.deepEqual(messages, [])
  await button.onclick()
  assert.equal(button.title, 'Slå på lyden')
  assert.equal(sailButton.title, button.title)
  assert.equal(messages.length, 1)
})

test('Regattaen følger vinden, veksler måkeskrik og stopper ved pause og retur', () => {
  const sources = [], filters = []
  const param = () => ({ setTargetAtTime(value) { this.value = value } })
  const ctx = {
    currentTime: 0,
    createDynamicsCompressor: () => ({
      threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {},
    }),
    createGain: () => ({ gain: param(), connect() {} }),
    createStereoPanner: () => ({ pan: param(), connect() {} }),
    createBiquadFilter() {
      const filter = { frequency: param(), Q: {}, connect(output) { this.output = output } }
      filters.push(filter)
      return filter
    },
    createBuffer: () => ({ name: 'wind', getChannelData: () => new Float32Array(10) }),
    createBufferSource: () => ({
      playbackRate: param(),
      connect(node) { this.output = node },
      start() { sources.push(this) },
      stop(t) { this.until = t },
    }),
  }
  const clips = Object.fromEntries(Object.keys(bank.clips).map(name => [name, { name, duration: 1 }]))
  const mix = createMix(ctx, clips, () => 0.5)
  const calls = (name) => sources.filter(s => s.buffer.name === name)
  const boat = { speed: 0, boom: -0.82, turn: 0, seconds: 0 }
  const wind = { speed: 6, relative: 0.8, apparent: 0.8 }
  function tick(t) {
    ctx.currentTime = t
    mix.sail(boat, wind)
  }

  assert.equal(sources.length, 0)
  tick(0)
  const waves = calls('waves')[0], breeze = filters[0]
  const idle = waves.output.gain.value, light = breeze.frequency.value
  assert.ok(waves.loop && calls('wind')[0].loop)
  tick(1.5)
  assert.equal(calls('gull0').length, 1)
  Object.assign(boat, { speed: 9, boom: 0.31, turn: 0.7, seconds: 1 })
  wind.speed = 12
  tick(3)
  assert.ok(waves.output.gain.value > idle && breeze.frequency.value > light)
  assert.equal(calls('bow').length, 1)
  assert.equal(calls('sail').length, 0)
  boat.boom = -0.4
  tick(4)
  boat.boom = 0.3
  tick(4.3)
  assert.equal(calls('sail').length, 1)
  boat.grounded = 1
  tick(5)
  tick(5.6)
  assert.equal(calls('wood').length, 1)
  assert.equal(calls('gull1').length, 0)
  assert.equal(calls('waves').length, 1)
  mix.sail(null)
  assert.ok(sources.filter(s => s.loop).every(s => s.until < 5.75))
  boat.grounded = 0
  tick(6)
  tick(8)
  assert.equal(calls('waves').length, 2)
  assert.equal(calls('gull0').length, 1)
  tick(23)
  assert.equal(calls('gull1').length, 1)
  mix.sail(null)
  assert.ok(sources.filter(s => s.loop).every(s => s.until < 23.15))
})

test('Hakka har metallklang og steinsprut, mens julegaven har ett eget lydklipp', () => {
  const tones = [],
    samples = []
  const mix = createMix(
    {
      currentTime: 0,
      createDynamicsCompressor: () => ({
        threshold: {},
        knee: {},
        ratio: {},
        attack: {},
        release: {},
        connect() {},
      }),
      createGain: () => ({
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      }),
      createOscillator: () => ({
        frequency: {},
        connect() {},
        start() {
          tones.push(this.frequency.value)
        },
        stop() {},
      }),
      createBufferSource: () => ({
        playbackRate: {},
        connect() {},
        start() {
          samples.push(this.buffer)
        },
      }),
    },
    { gravel0: 0, gravel1: 1, gravel2: 2, gravel3: 3, split: 'brudd', parcel: 'papir og klirr', wood: 'klakk', grass1: 'reim' },
  )
  for (let i = 1; i <= 5; i++) {
    mix.cue('pick', i)
    assert.equal(tones.length, i * 4)
    assert.ok(tones.at(-1) > 3500)
  }
  assert.deepEqual(samples, [1, 2, 3, 0, 1])
  mix.cue('gold')
  assert.equal(samples[5], 'brudd')
  assert.ok(tones.length > 20)
  samples.length = 0
  const before = tones.length
  mix.cue('parcel')
  assert.deepEqual(samples, ['papir og klirr'])
  assert.equal(tones.length, before)
  mix.cue('reel', 0.2)
  assert.equal(tones.length, before + 6)
  mix.cue('reel', 0.9)
  assert.equal(tones.length, before + 13)
  samples.length = 0
  for (const effect of ['gearFit','beltFit','driveJam']) mix.cue(effect)
  assert.deepEqual(samples, ['klakk','reim',0,1,2,3])
  assert.equal(tones.length, before + 21)
})

test('Nøkler klirrer i riktig retning, sterkere på nært hold, og blir stille ved funn', () => {
  const tones = [],
    pans = []
  function param() {
    return {
      setValueAtTime() {},
      setTargetAtTime() {},
      linearRampToValueAtTime(v) {
        this.volume = v
      },
      exponentialRampToValueAtTime() {},
    }
  }
  const ctx = {
    currentTime: 0,
    createDynamicsCompressor: () => ({
      threshold: {},
      knee: {},
      ratio: {},
      attack: {},
      release: {},
      connect() {},
    }),
    createGain: () => ({ gain: param(), connect() {} }),
    createStereoPanner: () => ({
      pan: {
        setTargetAtTime(v) {
          pans.push(v)
        },
      },
      connect() {},
    }),
    createBufferSource: () => ({ playbackRate: param(), connect() {}, start() {}, stop() {} }),
    createOscillator: () => ({
      frequency: {},
      connect(env) {
        this.env = env
      },
      start() {
        tones.push([this.frequency.value, this.env.gain.volume])
      },
      stop() {},
    }),
  }
  const mix = createMix(ctx, { grove: { duration: 3 }, brook: { duration: 3 } })
  const key = [543, -34]
  const signal = (x, heading, enabled = true) => {
    ctx.currentTime += 3
    const local = enabled ? { keySignal: { point: key, distance: Math.abs(x - key[0]), i: 2 } } : {}
    mix.update([x, -34], heading, { sheep: [] }, null, false, false, null, local)
  }
  signal(554, 0)
  assert.equal(tones.length, 4)
  assert.equal(tones[0][0], 975)
  assert.equal(pans.at(-1), -1)
  signal(544, Math.PI)
  assert.equal(tones.length, 8)
  assert.ok(tones[4][1] > tones[0][1])
  assert.equal(pans.at(-1), 1)
  signal(544, 0, false)
  assert.equal(tones.length, 8)
})
