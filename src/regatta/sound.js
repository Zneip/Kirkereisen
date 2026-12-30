// The main mixer owns the context, compressor and master volume. Only keep
// the extra loops alive while the player is looking out over the fjord.
export function sailingAudio(ctx, { master, bus, sample, start, target, random }) {
  let noise, deck, surf, breeze, gust, windPan
  let nextUpdate = 0, nextGull = 0, nextSpray = 0, nextTack = 0
  let side = 0, call = 0, grounded = false, spray = false

  function pan(output) {
    const node = ctx.createStereoPanner?.()
    node?.connect(output)
    return node
  }

  function begin(t) {
    deck = bus(master)
    target(deck.gain, 1, 0.18)
    surf = sample('waves', 0, 1, 0, deck, true)

    // A broad band of noise follows the apparent wind at the helm.
    if (!noise) {
      noise = ctx.createBuffer(1, 72000, 24000)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
    }
    gust = ctx.createBiquadFilter()
    gust.type = 'bandpass'
    gust.Q.value = 0.78
    gust.frequency.value = 370
    windPan = pan(deck)
    const volume = bus(windPan || deck)
    gust.connect(volume)
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.connect(gust)
    start(source, t)
    breeze = { source, volume }
    side = 0
    grounded = false
    nextUpdate = t
    nextGull = Math.max(nextGull, t + 0.65 + random() * 0.8)
  }

  function stop() {
    if (!deck) return
    target(deck.gain, 0, 0.018)
    for (const loop of [surf, breeze]) loop.source.stop(ctx.currentTime + 0.12)
    deck = surf = breeze = gust = windPan = null
  }

  function effect(name, gain, rate, direction) {
    const out = pan(deck)
    if (out) out.pan.value = direction
    sample(name, gain, rate, 0, out || deck)
  }

  return (boat, wind) => {
    if (!boat) return stop()
    const t = ctx.currentTime
    if (!deck) begin(t)
    if (t < nextUpdate) return
    nextUpdate = t + 0.08

    const pace = Math.min(1, boat.speed / 10)
    const across = wind.speed * Math.sin(wind.relative)
    const head = wind.speed * Math.cos(wind.relative) + 0.46 * boat.speed
    const air = Math.min(1, Math.hypot(across, head) / 15)
    target(gust.frequency, 215 + 540 * air, 0.22)
    target(breeze.volume.gain, 0.018 + 0.082 * air, 0.2)
    if (windPan) target(windPan.pan, 0.48 * Math.sin(wind.apparent))
    target(surf.level.gain, 0.115 + pace * 0.094, 0.24)
    target(surf.source.playbackRate, 0.81 + pace * 0.38, 0.3)

    if (t >= nextGull) {
      const right = random() < 0.5 ? -1 : 1
      effect('gull' + call, 0.092 + random() * 0.05, 0.87 + random() * 0.16, right * (0.22 + 0.48 * random()))
      call = 1 - call
      nextGull = t + 13 + random() * 15
    }

    // Wait for the boom to settle across the centreline. Ignore small
    // changes of tack when pointing into the wind or starting a new race.
    if (!boat.seconds || boat.grounded) side = 0
    else if (Math.abs(boat.boom) > 0.075) {
      const next = Math.sign(boat.boom)
      if (side && next !== side && t >= nextTack) {
        effect('sail', 0.14 + 0.16 * air, 0.94 + 0.25 * air, 0.37 * next)
        nextTack = t + 1.65
      }
      side = next
    }
    if (boat.grounded && !grounded) {
      sample('wood', 0.25, 0.64, 0, deck)
      sample('bow', 0.18, 0.81, 0.08, deck)
    }
    grounded = !!boat.grounded
    if (pace > 0.32 && !grounded && t >= nextSpray) {
      const turn = Math.min(1, Math.abs(boat.turn))
      const pan = turn > 0.2 ? -0.42 * Math.sign(boat.turn) : random() - 0.5
      const rate = 0.8 + pace * 0.32 + random() * 0.23
      const volume = 0.052 + 0.092 * pace + turn * 0.065
      spray = !spray && (turn > 0.25 || random() < 0.65)
      if (spray) effect('bow', volume, rate, pan)
      else effect('cast', volume * 0.76, rate * 0.87, pan)
      nextSpray = t + 1.65 + (1 - pace) * 2.1 + random() * 2.8
    }
  }
}
