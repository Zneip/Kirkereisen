import { atFerry, zone } from '../world.js'
import { clearSea, driveBoat, gates, launch, step } from './race.js'
import { harbors } from './harbors.js'

export const distanceTo = (b, [x, z]) => Math.hypot(x - b.x, z - b.z)
export const approach = p => [p.berth[0] + 4 * p.dx, p.berth[1] + 4 * p.dz]
export const nearbyPier = b => harbors.find(p => distanceTo(b, p.berth) < 12)

// Allow half a hull length on either side of the line between the buoys.
export function atStartLine(b) {
  const g = gates[0], x = b.x - g.x, z = b.z - g.z
  return Math.abs(x * g.dx + z * g.dz) <= 2.5 && Math.abs(z * g.dx - x * g.dz) <= g.radius
}

// Keep the bow clear of the jetty and shoreline, including around the ferry ramps.
export function fairway(x, z) {
  if (!clearSea(x, z) || zone(x, z) !== 1) return false
  for (const p of harbors) {
    const u = (x - p.x) * p.dx + (z - p.z) * p.dz
    const v = (x - p.x) * p.dz - (z - p.z) * p.dx
    if (u < p.length + 2.6 && u > -2.6 && Math.abs(v) < 3.5) return false
  }
  return true
}

export function castOff(port, clock = 0) {
  const [x, z] = approach(port)
  return { ...launch(0, clock), x, z, angle: port.angle, trail: [[x, z]] }
}

// The helmsman needs room to turn before the next leg, especially at the ferry.
function channel(x, z) {
  return fairway(x, z) && !atFerry(x, z, 7) &&
    fairway(x + 2, z) && fairway(x - 2, z) && fairway(x, z + 2) && fairway(x, z - 2)
}

export function sail(b, steer, adjust = 0) {
  // Ease in on approach so there is time to tap “Legg til” even under full sail.
  // Departures and boats passing offshore keep their normal speed.
  if (b.speed > 2.5) {
    for (const { berth: [x, z] } of harbors) {
      const dx = x - b.x, dz = z - b.z
      if (dx * dx + dz * dz >= 16 ** 2 || dx * Math.cos(b.angle) + dz * Math.sin(b.angle) <= 0) continue
      b.speed -= (b.speed - 2.5) * step * 3 * Math.min(1, (16 - Math.hypot(dx, dz)) / 6)
    }
  }
  const [x, z] = driveBoat(b, steer, adjust)
  // As speed drops, tiny forward steps must not keep re-triggering the
  // impact sound and resetting the recovery timer on the same shoal.
  const clear = !b.grounded || fairway(x + 0.1 * Math.cos(b.angle), z + 0.1 * Math.sin(b.angle))
  if (clear && fairway(x, z)) {
    b.x = x
    b.z = z
    b.grounded = 0
    if (distanceTo(b, b.trail.at(-1)) >= 1) {
      b.trail.push([x, z])
      if (b.trail.length > 6) b.trail.shift()
    }
    return
  }
  b.speed *= 0.6
  b.grounded += step
  // Keep the helm live when aground. If stuck, back out along our own wake.
  if (b.grounded > 2 && !nearbyPier(b)) {
    const [a, c] = b.trail[0]
    b.angle = Math.atan2(c - b.z, a - b.x)
    b.x = a
    b.z = c
    b.grounded = b.turn = b.speed = 0
    b.trail.length = 1
  }
}

// Sample the same coast as the 3D terrain once, on the first free sail.
// Each chart cell is three world units. A route may only cross open water.
const left = -1023, top = -267, columns = 424, rows = 284, size = 3
const count = columns * rows
const point = i => [left + (i % columns) * size, top + Math.floor(i / columns) * size]
const cell = ([x, z]) => Math.round((x - left) / size) + columns * Math.round((z - top) / size)
export const chartBox = [left, top, columns * size, rows * size].join(' ')
let chart
export function seaChart() {
  if (chart) return chart
  const water = new Uint8Array(count)
  const terrain = ['', '', '']
  for (let j = 0; j < rows; j++) {
    const z = top + j * size
    let start = left, previous = -1
    for (let i = 0; i <= columns; i++) {
      const x = left + i * size
      const kind = i < columns ? zone(x, z) : 4
      const shade = kind === 4 ? -1 : kind !== 1 ? 0 : fairway(x, z) ? 2 : 1
      if (shade === 2) water[j * columns + i] = Number(channel(x, z))
      if (shade !== previous) {
        if (previous >= 0) terrain[previous] += 'M' + (start - 1.5) + ' ' + (z - 1.5) + 'h' + (x - start) + 'v3H' + (start - 1.5) + 'Z'
        start = x
        previous = shade
      }
    }
  }
  chart = { terrain, water }
  return chart
}

function clearLine([x, z], [u, v], allow = channel) {
  const n = Math.ceil(2 * Math.hypot(u - x, v - z))
  for (let i = 1; i < n; i++)
    if (!allow(x + (u - x) * i / n, z + (v - z) * i / n)) return false
  return true
}

export const navigatorFor = port => navigatorTo(approach(port))

// Flood out from the destination once. Reuse the field if the player detours
// or tacks against the wind. It only guides the arrow, never the rudder.
export function navigatorTo(end) {
  const { water } = seaChart()
  const queue = new Int32Array(count), next = new Int32Array(count).fill(-1)
  const goal = cell(end)
  queue[0] = next[goal] = goal
  let length = 1
  for (let n = 0; n < length; n++) {
    const i = queue[n]
    for (const j of [i + 1, i - 1, i + columns, i - columns]) {
      if (!water[j] || next[j] !== -1 || (Math.abs(i - j) === 1 && Math.floor(i / columns) !== Math.floor(j / columns))) continue
      next[j] = i
      queue[length++] = j
    }
  }
  return b => {
    const from = [b.x, b.z]
    if (clearLine(from, end)) return [end]
    const origin = cell(from)
    let i = -1, best = Infinity
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
      const j = origin + columns * r + c
      if (!(next[j] >= 0) || r * r + c * c >= best || !clearLine(from, point(j), fairway)) continue
      i = j
      best = r * r + c * c
    }
    if (i < 0) return []
    const path = []
    while (i !== goal) {
      path.push(point(i))
      i = next[i]
    }
    path.push(end)
    const route = []
    let a = from
    for (let j = 0; j < path.length; j++) {
      // Probe exponentially along long open stretches before refining the turn.
      let span = 1
      while (j + span < path.length && clearLine(a, path[j + span])) {
        j += span
        span *= 2
      }
      while (span > 1) {
        span /= 2
        if (j + span < path.length && clearLine(a, path[j + span])) j += span
      }
      a = path[j]
      route.push(a)
    }
    return route
  }
}
