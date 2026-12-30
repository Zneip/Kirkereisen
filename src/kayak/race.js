import { at, clamp, finish } from './course.js'
import { validKayakTime } from './log.js'

export const gates = [
  [9, 0],
  [23, 0.45],
  [45, -0.47],
  [64, 0.64],
  [81, -0.62],
  [104, 0.65],
  [122, -0.78],
  [141, 0.64],
  [161, -0.62],
  [182, 0.62],
  [203, -0.84],
  [222, 0.96],
  [243, -0.71],
  [263, 0.79],
  [280, -0.77],
  [309, 1.23],
  [329, -0.81],
  [352, 0.83],
  [370, -1.08],
  [389, 1.23],
  [408, -1.52],
  [426, 1.29],
  [451, -1.38],
].map(([s, offset], i) => ({
  s,
  offset,
  radius: i < 3 ? 0.94 : i < 15 ? 0.73 : 0.84,
  type: 'gate',
  number: i + 1,
}))

export const rapids = [
  [54, 0.23],
  [112, -0.21],
  [173, 0.42],
  [233, -0.42],
  [271, -0.13],
  [318, -0.19],
  [360, -0.37],
  [397, -0.33],
  [443, -0.45],
].map(([s, offset]) => ({ s, offset, radius: 0.62, type: 'rapid' }))

export const obstacles = [
  [72, 0.62],
  [96, -0.52, 1],
  [133, -0.78],
  [151, 0.6, 1],
  [191, 0.67],
  [212, -0.62],
  [254, -0.6, 1],
  [288, 0.69],
  [302, -0.66],
  [340, -0.64, 1],
  [363, 1.12],
  [379, -0.67],
  [401, 1.05, 1],
  [415, 0.69],
  [434, -1.11],
  [456, 1.43, 1],
].map(([s, offset, log]) => ({ s, offset, radius: log ? 0.92 : 0.72, type: log ? 'log' : 'rock' }))
const markers = [...gates, ...rapids, ...obstacles].sort((a, b) => a.s - b.s)
export const missCost = 2
export const tick = 1 / 120
export const result = (run) => Math.round(100 * (run.seconds + run.missed * missCost))
export function recordKayak(s, run) {
  if (run.tour || !run.done || run.s !== finish) return { best: false, perfectBest: false }
  const cs = result(run)
  const best = !s.kayak || cs < s.kayak
  const perfectBest = run.hits === gates.length && run.missed === 0 && validKayakTime(cs) &&
    (!s.kayakPerfect || cs < s.kayakPerfect)
  if (best) s.kayak = cs
  if (perfectBest) s.kayakPerfect = cs
  return { best, perfectBest }
}
export function timeText(hundredths) {
  const mm = Math.floor(hundredths / 6000)
  const pad = (n) => String(n).padStart(2, '0')
  return mm + ':' + pad(Math.floor(hundredths / 100) % 60) + ',' + pad(hundredths % 100)
}

export function launch(tour = false) {
  const p = at(0)
  return {
    tour,
    s: 0,
    offset: 0,
    speed: 0,
    angle: Math.atan2(p.dz, p.dx),
    spin: 0,
    vx: 0,
    vz: 0,
    lean: 0,
    seconds: 0,
    next: 0,
    hits: 0,
    missed: 0,
    bumps: 0,
    boosts: 0,
    boost: 0,
    bump: 0,
    done: false,
  }
}

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Integrate in world space. Recover distance along the channel by projecting
// onto successive cross sections, so the inside line is shorter in a bend.
function project(s, x, z) {
  const old = s
  for (let i = 0; i < 3; i++) {
    const p = at(s)
    const along = (x - p.x) * p.dx + (z - p.z) * p.dz
    if (Math.abs(along) < 0.00002) break
    s = clamp(s + along, old, old + 0.17)
  }
  const p = at(s)
  const offset = (z - p.z) * p.dx - (x - p.x) * p.dz
  return { s, offset, p }
}

function steerBoat(r, input, paddle, report) {
  const p = at(r.s, r.offset)
  const stream = Math.atan2(p.dz, p.dx)
  // Rudder strokes add angular momentum, never a lateral translation.
  // A relaxed paddle turns tighter. The current exerts a small restoring torque.
  const diff = wrap(stream - r.angle)
  const turn = clamp(input, -1, 1) * (paddle ? 2.19 : 2.58)
  const torque = turn + 0.38 * Math.sin(diff)
  r.spin += (torque - r.spin) * (1 - Math.exp(-tick * (input ? 9.8 : 12)))
  r.angle = wrap(r.angle + r.spin * tick)
  r.lean += (-0.122 * r.spin - r.lean) * tick * 6
  const flow = (r.tour ? 1.05 : 1.75) + 0.21 * Math.sin(r.s * 0.15) + (r.s / finish) * 0.42
  const thrust = (paddle ? 5.35 : r.tour ? 0.68 : 1.2) + (r.boost > 0 ? 2.75 : 0)
  const dx = Math.cos(r.angle),
    dz = Math.sin(r.angle)
  const slip = 1 - Math.exp(-tick * (r.bump > 0 ? 2.45 : 6.9))
  r.vx += (p.dx * flow + dx * thrust - r.vx) * slip
  r.vz += (p.dz * flow + dz * thrust - r.vz) * slip
  const next = project(r.s, p.x + r.vx * tick, p.z + r.vz * tick)
  const q = next.p
  const axis = Math.atan2(q.dz, q.dx)
  const skew = wrap(r.angle - axis)
  // The bow and stern need more space as the kayak turns across the river.
  const extra = Math.max(0, 1.18 * Math.abs(Math.sin(skew)) - 0.53)
  const min = Math.min(0, q.min + extra),
    max = Math.max(0, q.max - extra)
  const wall = next.offset < min ? 1 : next.offset > max ? -1 : 0
  r.offset = clamp(next.offset, min, max)
  if (wall) {
    const intoBank = (r.vz * q.dx - r.vx * q.dz) * wall
    if (intoBank < 0) {
      r.vx += q.dz * wall * intoBank * 1.36
      r.vz -= q.dx * wall * intoBank * 1.36
    }
    if (wall * skew < 0) r.spin += wall * tick * (6.5 + Math.abs(skew) * 14)
    if (!r.bump) {
      r.vx *= 0.66
      r.vz *= 0.66
      r.bump = 0.7
      report('bank')
    }
  }
  // The race runs downstream. Keep enough headway to escape a dead end.
  if (Math.abs(skew) > 1.38) {
    r.angle = wrap(axis + Math.sign(skew) * 1.38)
    if (skew * r.spin > 0) r.spin = 0
  }
  r.speed = Math.hypot(r.vx, r.vz)
  r.seconds += next.s <= finish ? tick : (tick * (finish - r.s)) / (next.s - r.s)
  r.s = Math.min(finish, next.s)
}

export function advance(r, steer, paddle, report = () => {}) {
  if (r.done) return
  r.boost = Math.max(0, r.boost - tick)
  r.bump = Math.max(0, r.bump - tick)
  steerBoat(r, steer, paddle, report)
  while (r.next < markers.length && r.s >= markers[r.next].s) {
    const m = markers[r.next++]
    const delta = r.offset - m.offset
    const inside = Math.abs(delta) <= m.radius
    if (m.type === 'gate') {
      if (r.tour) continue
      if (inside) r.hits++
      else r.missed++
      report(inside ? 'hit' : 'miss', m)
    } else if (inside && m.type === 'rapid') {
      r.boost = 1.65
      r.boosts++
      report('boost', m)
    } else if (inside) {
      r.bump = 0.98
      r.boost = 0
      r.bumps++
      r.spin = delta < 0 ? -0.93 : 0.93
      r.vx *= 0.39
      r.vz *= 0.39
      r.speed = Math.hypot(r.vx, r.vz)
      report(m.type, m)
    }
  }
  if (r.s >= finish) {
    r.done = true
    report('finish')
  }
}
