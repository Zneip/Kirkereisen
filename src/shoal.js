import { catchFish } from './species.js'
import { phase } from './daylight.js'

export const flightTime = 0.74
const tugTime = 0.38, tau = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const turn = a => Math.atan2(Math.sin(a), Math.cos(a))

// Speed, preferred depth, number of tasting motions, chance of taking the bait
// outright, and what this species does once hooked.
export const habits = {
  Abbor:   { speed: 1.24, depth: 0.28, taps: 3, rush: 0.46, run: 0.62, turns: 1.85 },
  Orret:   { speed: 0.85, depth: 0.35, taps: 1, rush: 0.09, run: 1.05, turns: 1.2, jumps: 0.43 },
  Roye:    { speed: 0.53, depth: 0.78, taps: 1, rush: 0.13, run: 0.88, turns: 0.72 },
  Laks:    { speed: 1.02, depth: 0.51, taps: 2, rush: 0.37, run: 1.35, turns: 0.93, jumps: 0.74 },
  Sjoorret:{ speed: 1.26, depth: 0.36, taps: 2, rush: 0.31, run: 1.15, turns: 1.7, jumps: 0.54 },
  Torsk:   { speed: 0.46, depth: 0.85, taps: 1, rush: 0.21, run: 1.1, turns: 0.47 },
  Sei:     { speed: 1.52, depth: 0.45, taps: 2, rush: 0.56, run: 1.16, turns: 2.15 },
  Hyse:    { speed: 0.76, depth: 0.59, taps: 4, rush: 0.05, run: 0.86, turns: 1.05 },
}

export function newCast(rng = Math.random, hot = false) {
  const tugs = []
  let settled = flightTime
  for (let i = 0; i < 3; i++) {
    const first = settled + 4 + rng() * (hot ? 3 : 8)
    tugs.push(first)
    if (i === 2 || rng() >= (hot ? 0.1 : 0.3)) break
    settled = first + tugTime
  }
  const strike = tugs.at(-1) + 0.91 + rng() * 1.19
  return { tugs, strike, escape: strike + 0.81 + rng() * 0.22 }
}
export function stage(cast, t) {
  if (t < flightTime) return 'cast'
  if (t >= cast.escape) return 'gone'
  if (t >= cast.strike) return 'bite'
  if (cast.tugs.some(q => t >= q && t < q + tugTime)) return 'tug'
  return 'wait'
}

// The cast sets a window for each visit. The visitor is chosen from the live
// school. Its mouth, rather than its centre, is the point that touches the bait.
export function fishingSchool(spot, hot, daytime, flow, rng = Math.random) {
  const river = spot.kind === 3, fjord = spot.kind === 1
  const period = phase(daytime)
  const twilight = ['Morgengry', 'Morgen', 'Solnedgang', 'Kveld'].includes(period)
  const active = twilight || spot.aboard
  const cast = newCast(rng, hot)
  let visit = 0, visitor = null, rival = null, turnAt = 0, approach = 0
  let lastJerk = -10, fleeUntil = -1, time = 0, tempted = null
  const fish = [], cork = { x: 0, z: 0, y: 0, tilt: 0 }
  const count = Math.min(5, 1 + Math.floor(rng() * (active || hot ? 5 : 4)) + (hot ? 1 : 0))
  const groupSwim = !river && count > 1 && rng() < 0.52
  const schoolAngle = rng() * tau
  for (let i = 0; i < count; i++) {
    const bonus = hot || (spot.aboard && rng() < 0.34)
    const catchData = catchFish(spot.kind, rng, bonus, spot.hectares, spot.rapids)
    const style = habits[catchData.species]
    const together = groupSwim && i < 3
    const a = together ? schoolAngle + i * 0.33 : rng() * tau
    const r = 0.86 + rng() * 1.29
    const deep = style.depth + (period === 'Natt' ? 0.11 : 0) + (fjord ? 0.08 : 0) + (spot.aboard ? 0.08 : 0)
    fish.push({
      catchData, style, together, deep,
      x: r * Math.cos(a), z: 0.75 * r * Math.sin(a),
      angle: river ? flow + Math.PI : a + Math.PI, seed: rng() * tau,
      size: 0.017 * catchData.length, opacity: 0, scared: 0,
    })
  }
  function shift(delta) {
    for (let i = visit; i < cast.tugs.length; i++) cast.tugs[i] += delta
    cast.strike += delta
    cast.escape += delta
  }
  function schedule() {
    const min = (visit ? cast.tugs[visit - 1] + tugTime : flightTime) + 4
    if (active && !hot) shift(-(cast.tugs[visit] - min) * 0.27)
    turnAt = cast.tugs[visit] - 2.35 - rng() * 1.4
  }
  schedule()
  function canJerk() {
    return stage(cast, time) === 'wait' && time < cast.tugs[visit] && time >= fleeUntil
  }
  function jerk() {
    if (!canJerk()) return
    const rapid = time - lastJerk < 2.25
    lastJerk = time
    if (rapid) {
      for (const f of fish) f.scared = time + 1.55
      visitor = rival = tempted = null
      fleeUntil = time + 1.65
      shift(Math.max(2.25, time + 4.1 - cast.tugs[visit]))
      turnAt = Math.max(fleeUntil, cast.tugs[visit] - 2.3)
      return 'scared'
    }
    if (!visitor) {
      const i = Math.floor(rng() * fish.length)
      tempted = fish[i]
      const min = (visit ? cast.tugs[visit - 1] + tugTime : flightTime) + 4
      shift(-Math.max(0, Math.min(2.1, cast.tugs[visit] - Math.max(min, time + 2.5))))
      turnAt = time
    } else {
      const min = (visit ? cast.tugs[visit - 1] + tugTime : flightTime) + 4
      const left = cast.tugs[visit] - time
      const gain = Math.max(0, Math.min(left * 0.26, cast.tugs[visit] - min))
      // Shorten the approach without a discontinuity in the swimming path.
      approach += (time - approach) * gain / left
      shift(-gain)
    }
    return 'lure'
  }
  function intercept(f, competing) {
    const dx = f.x - cork.x, dz = f.z - cork.z
    const angle = Math.atan2(dz, dx)
    const rush = rng() < f.style.rush
    const circle = !rush && rng() < (f.catchData.species === 'Orret' ? 0.7 : 0.31)
    const arc = circle ? 4.4 + rng() * 2.2 : rush ? 0.12 : rng() * 1.05
    const side = rng() < 0.5 ? -1 : 1
    const target = competing ? visitor.path.end + Math.PI * 0.78
      : river ? flow + (rng() - 0.5) * 0.94 : angle + arc * side
    const sweep = river || competing ? turn(target - angle) : arc * side
    f.path = { angle, opacity: f.opacity, end: target, sweep, start: f.angle, radius: Math.hypot(dx, dz), rush, circle }
  }
  function choose() {
    visitor = tempted || fish[Math.floor(rng() * count)]
    tempted = null
    approach = time
    intercept(visitor, false)
    if (count > 1 && rng() < 0.32) {
      rival = fish[(fish.indexOf(visitor) + 1 + Math.floor(rng() * (count - 1))) % count]
      intercept(rival, true)
    }
    if (visit === cast.tugs.length - 1) {
      const delay = visitor.path.rush ? 0.41 : 0.65 + rng() * 0.89 + visitor.style.taps * 0.18
      const diff = cast.tugs[visit] + delay - cast.strike
      cast.strike += diff
      cast.escape += diff
    }
  }
  function swim(f, dt) {
    const t = time * f.style.speed, a = f.seed
    let heading = f.angle + Math.sin(a + t * 1.25) * 0.86
    const fleeing = f.scared > time
    const radius = Math.hypot(f.x, f.z * 1.16)
    if (fleeing) heading = Math.atan2(f.z - cork.z, f.x - cork.x)
    else if (radius > 2.45) heading = Math.atan2(-f.z, -f.x) + 0.38 * Math.sin(a)
    else if (river) heading = flow + Math.PI + Math.sin(a + t) * 0.52
    else if (f.together) heading = schoolAngle + Math.PI + 0.87 * Math.sin(time * 0.9)
    f.angle += turn(heading - f.angle) * (1 - Math.exp(-dt * (fleeing ? 9 : 2.4)))
    const pace = fleeing ? 1.88 : (river ? 0.32 : 0.56) * f.style.speed * (1 + 0.38 * Math.sin(a + t * 2))
    f.x += dt * (Math.cos(f.angle) * pace + (river ? 0.24 * Math.cos(flow) : 0))
    f.z += dt * (Math.sin(f.angle) * pace + (river ? 0.24 * Math.sin(flow) : 0))
    const depth = clamp(f.deep + 0.27 * Math.sin(a + t * 0.91))
    f.opacity = (0.94 - depth * 0.74) * (1 - ease((radius - 2.1) / 1.4))
  }
  function investigate(f, at, t, competitor) {
    const p = f.path, u = clamp((time - approach) / (at - approach))
    const curve = ease(u / 0.84), dir = p.angle + p.sweep * curve
    const close = p.rush ? u ** 3 : p.circle ? ease((u - 0.48) / 0.52) : ease(u / 0.68)
    const probe = p.rush ? 0 : 0.23 * (1 - ease((u - 0.81) / 0.19))
    let distance = p.radius * (1 - close) + probe * close
    if (competitor) distance += 0.21 * close + ease((t + 0.06) / 0.5) * 0.85
    else if (t > tugTime && time < cast.strike) {
      distance = (p.rush ? 0.03 : 0.18) * Math.sin(Math.PI * (t - tugTime) / (cast.strike - at - tugTime))
    }
    f.x = cork.x + distance * Math.cos(dir)
    f.z = cork.z + distance * Math.sin(dir)
    const tangent = dir + Math.PI - Math.atan(p.sweep * 0.85) * Math.sin(Math.PI * curve)
    f.angle = p.start + turn(p.angle + Math.PI - p.start) * ease(u * 4) + tangent - p.angle - Math.PI
    if (competitor) f.angle += Math.PI * ease((t + 0.08) / 0.38)
    f.opacity = p.opacity + (0.95 - p.opacity) * ease(u)
  }
  function takeBait(elapsed, bite) {
    const f = visitor
    const force = bite ? 1 : Math.sin(Math.PI * clamp(elapsed / tugTime)) *
      (0.58 - 0.42 * Math.cos(elapsed / tugTime * tau * f.style.taps))
    const travel = bite ? 0.52 * ease((time - cast.strike) / 0.59) : f.path.rush ? 0.21 : 0.125
    f.x += Math.cos(f.angle) * force * travel
    f.z += Math.sin(f.angle) * force * travel
    // The hook is in this fish's mouth. Lateral pulls tip the float, while
    // the full strike takes it under. A blind nibble cannot sink the whole tip.
    cork.x = f.x
    cork.z = f.z
    cork.tilt = Math.cos(f.angle) * force * 0.79
    cork.y = bite ? -0.83 : -force * (f.path.rush ? 0.33 : 0.23)
  }
  function update(now, dt) {
    time = now
    const t = Math.max(0, time - flightTime)
    const drift = river ? (spot.rapids ? 0.68 : 0.49) * (1 - Math.exp(-t * 0.25)) : 0
    const pulse = clamp((time - lastJerk) / 0.52)
    const wave = fjord ? 0.073 : spot.rapids ? 0.056 : 0.022
    cork.x = drift * Math.cos(flow) + wave * Math.sin(time * 2.4)
    cork.z = drift * Math.sin(flow) + 0.18 * Math.sin(pulse * Math.PI)
    cork.y = wave * Math.sin(3.3 * time) + 0.12 * Math.sin(pulse * Math.PI)
    cork.tilt = wave * 2.6 * Math.sin(2.8 * time)
    if (time > cast.tugs[visit] + tugTime && visit < cast.tugs.length - 1) {
      visitor.scared = time + 0.95
      visitor = rival = null
      visit++
      schedule()
    }
    if (!visitor && time >= turnAt) choose()
    const at = cast.tugs[visit], since = time - at
    const phase = stage(cast, time)
    if (visitor) {
      investigate(visitor, at, since, false)
      if (phase === 'tug' || phase === 'bite') takeBait(since, phase === 'bite')
    }
    for (const f of fish) {
      if (f === visitor) continue
      if (f === rival) investigate(f, at, since, true)
      else {
        if (visitor && since > -0.92 && visitor.size > f.size * 1.65 &&
            Math.hypot(f.x - visitor.x, f.z - visitor.z) < 1.21) f.scared = time + 0.81
        swim(f, dt)
      }
    }
    return phase
  }
  return { fish, cast, cork, update, jerk, get canJerk() { return canJerk() }, get visitor() { return visitor }, get rival() { return rival } }
}
