import {
  angle,
  berth,
  furnishings,
  inside,
  offset,
  pierLength,
  plotRadius,
  relative,
  unpack,
  yardContains,
} from './home-data.js'
import { buildingGround } from './planting.js'
import { distance, navigable, piers, roadDistance, surface, zone } from './world.js'
import { shoreDistance, waterKind } from './hydrology.js'
import { waterHeight } from './water.js'
import { reservedForJob } from './daily-places.js'
import { valley } from './errand-sites.js'
import { launchCourse, mooring, stranded } from './rowboat.js'

export const front = (p) => relative(p, 0, pierLength - 0.7)
// Fit both ends of each plank to the bank, including oblique shorelines.
// Walking and rendering follow the same ramp down to the mooring.
export function gangway(p) {
  const bank = (d) => Math.max(
    surface(...relative(p, -1, d)),
    surface(...relative(p, -0.5, d)),
    surface(...relative(p, 0, d)),
    surface(...relative(p, 0.5, d)),
    surface(...relative(p, 1, d)),
  )
  const high = Math.max(bank(0), bank(0.65), bank(1.25)) + 0.14
  const low = waterHeight(...front(p)) + 0.47
  return (d) => {
    const ramp = high + (low - high) * Math.min(1, Math.max(0, (d - 1.25) / 2.35))
    return Math.max(ramp, bank(d) + 0.1)
  }
}

export function yardDeck(c, x, z, base) {
  if (!c?.extras) return -Infinity
  if (c.extras.terrace) {
    const [u, v] = offset(c, x, z)
    if (Math.abs(u) < 2.84 && v >= 3.35 && v <= 5.06) return base + 0.39
  }
  const p = unpack(c, 'pier')
  if (p) {
    const [u, v] = offset(p, x, z)
    if (Math.abs(u) <= 0.93 && v >= 0 && v <= pierLength) return gangway(p)(v)
  }
  return -Infinity
}

const footprint = {
  terrace: [2.85, 0.68],
  annex: [1.95, 1.51],
  fire: [1.17, 1.46],
  shed: [1.44, 1],
}

// Anchor the level floor on the uphill side. Use the same height while dragging.
export function padLevel(key, p) {
  const y = surface(p.x, p.z)
  if (!footprint[key]) return y
  // The uphill bench can sit closer to the ground than the fire ring.
  const [w, d] = key === 'fire' ? [0.85, 0.85] : footprint[key]
  let high = y
  if (key === 'fire')
    for (const i of [-1, 0, 1]) high = Math.max(high, surface(...relative(p, i, -1.32)) - 0.23)
  for (const i of [0, -w, w])
    for (const j of [0, -d, d]) high = Math.max(high, surface(...relative(p, i, j)))
  return Number.isFinite(high) ? high - (key === 'fire' ? 0.04 : 0.14) : y
}

function dryPlot(c, key, p, terrain, forest, s) {
  const terrace = key === 'terrace'
  const r = furnishings[key].radius ?? 0
  if (!terrace && inside(c, p.x, p.z, r + 0.6)) return false
  if (!terrace && distance([p.x, p.z], relative(c, 0, 5)) < r + 2.15) return false
  const [w, d] = footprint[key]
  const y = surface(p.x, p.z)
  for (const i of [0, -w, w])
    for (const j of [0, -d, d]) {
      const [x, z] = relative(p, i, j)
      if (
        yardContains(c, x, z, 0.85) ||
        (!s.daily?.bear && s.bear !== 'fed' && valley(x, z) <= 1) ||
        Math.abs(surface(x, z) - y) > (key === 'fire' ? 0.68 : 1.15) ||
        s.grove.plots.some(([a, b]) => Math.hypot(x - a, z - b) < 2.1) ||
        !buildingGround(terrain, forest, x, z)
      )
        return false
    }
  return !reservedForJob(s, (a, b, pad) => Math.hypot(a - p.x, b - p.z) < pad + (r || w))
}

function dockFits(c, p, terrain, forest, s) {
  const bank = [p.x, p.z]
  if (
    inside(c, ...bank, 1.3) ||
    !buildingGround(terrain, forest, ...bank) ||
    [...piers, mooring, stranded].some((point) => distance(bank, point) < 7.5)
  )
    return false
  const water = zone(...berth(p))
  if (![1, 2].includes(water) || Math.abs(waterHeight(...front(p)) - surface(...bank)) > 2.75)
    return false
  if ([mooring, stranded].some((q) => distance(q, berth(p)) < 5) || shoreDistance(...berth(p)) < 1.65)
    return false
  for (let d = -0.5; d <= 7.5; d += 0.5) {
    for (const side of [-1, 0, 1]) {
      const [x, z] = relative(p, side, d)
      if (d < 0 && !navigable(terrain.blocked, x, z)) return false
      if (d >= 3 && zone(x, z) !== water) return false
      if (d >= 5.5 && shoreDistance(x, z) < 1.0) return false
      if (
        roadDistance(x, z) < 2.6 ||
        inside(c, x, z, 0.75) ||
        forest.built.some((b) => b.gap(x, z) < 1.5) ||
        s.grove.plots.some(([a, b]) => Math.hypot(a - x, b - z) < 1.8) ||
        terrain.blocked.at(x, z).some((o) => !o.cut && distance(o, [x, z]) < o[2] + 0.5)
      )
        return false
    }
  }
  return launchCourse(p) !== null && !reservedForJob(s, (a, b, pad) => distance([a, b], bank) < pad + 3)
}

// Scan out from the house, then snap the jetty to one of eight headings.
// The landward end must be reachable and the turning circle clear of the bank.
function docks(c, terrain, forest, s) {
  const options = []
  for (let n = 0; n < 64; n++) {
    const a = angle(c) + (n * Math.PI) / 32
    const ray = (d) => [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d]
    for (let d = 3; d <= 28; d += 0.4) {
      if (!waterKind(...ray(d))) continue
      const [u, v] = ray(d)
      for (const delta of [0, 1, -1, 2, -2]) {
        const turn = (c.turn + Math.round(n / 8) + delta + 8) % 8
        const [x, z] = relative({ x: u, z: v, turn }, 0, -1.9)
        const p = { x: +x.toFixed(2), z: +z.toFixed(2), turn }
        if (distance([p.x, p.z], [c.x, c.z]) <= plotRadius('pier') && dockFits(c, p, terrain, forest, s)) {
          options.push(p)
          break
        }
      }
      break
    }
  }
  const dist = (p) => Math.hypot(c.x - p.x, c.z - p.z)
  return options
    .sort((a, b) => dist(a) - dist(b))
    .filter((p, i, list) => !list.slice(0, i).some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2.5))
}

// Exclude the old footprint only for the item being moved. Until confirmation
// the player, save and boat physics all keep using the original cabin.
function vacant(c, key) {
  if (!unpack(c, key)) return c
  const extras = { ...c.extras }
  delete extras[key]
  return { ...c, extras }
}

export function placementError(key, p, terrain, forest, s, pos) {
  const c = vacant(s.cabin, key)
  if (Math.hypot(c.x - p.x, c.z - p.z) > plotRadius(key)) return 'Velg en plass innenfor ringen'
  if (key === 'pier')
    return dockFits(c, p, terrain, forest, s) ? '' : 'Sett brygga på land med pila ut mot åpent vann'
  const r = furnishings[key].radius
  if (Math.hypot(pos[0] - p.x, pos[1] - p.z) <= r + 0.4) return 'Flytt litt unna spilleren'
  if (inside(c, p.x, p.z, r + 0.6) || distance([p.x, p.z], relative(c, 0, 5)) < r + 2.15)
    return 'Hold avstand til bygg og inngang'
  return dryPlot(c, key, p, terrain, forest, s) ? '' : 'Velg åpen mark uten bratte kanter'
}

export function optionsFor(key, terrain, forest, s) {
  const c = vacant(s.cabin, key)
  if (key === 'pier') return docks(c, terrain, forest, s)
  if (key === 'boat') {
    const p = unpack(c, 'pier')
    return p ? [p] : []
  }
  if (key === 'terrace') {
    const [x, z] = relative(c, 0, 4.28)
    const p = { x, z, turn: c.turn }
    return dryPlot(c, key, p, terrain, forest, s) ? [p] : []
  }
  const options = []
  for (const r of [6.7, 8.6, 11, 13.8]) {
    for (const k of [1, 7, 2, 6, 3, 5, 4, 0]) {
      const turn = (c.turn + k) % 8
      const [x, z] = relative({ ...c, turn }, 0, r)
      const p = { x: +x.toFixed(2), z: +z.toFixed(2), turn: (turn + 4) % 8 }
      if (options.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 3)) continue
      if (dryPlot(c, key, p, terrain, forest, s)) options.push(p)
      if (options.length >= 8) return options
    }
  }
  return options
}
