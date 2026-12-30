import { cultureBlocked } from './stiklestad.js'
import { cabinWall } from './cabins.js'
import { factories, peaks, lotAt, industryBlocked } from './landmarks.js'
import { blocksYard, gradeYard } from './mule.js'
import { frostaWest, raiseTing } from './frosta.js'
import { mountainLine } from './runs.js'
import { waterKind } from './hydrology.js'
import { gradeRoads } from './roads.js'
import { jamtland, toSpring } from './sul.js'
import { fromMule, fromMarkabygd } from './tomtvatnet.js'
import { gradeIsland, islandRoads } from './ytteroy.js'
import { halfLength, rampLength } from './ferry.js'
import { jettyAt } from './regatta/harbors.js'
import map from './kartdata.json' with { type: 'json' }

// Local axes are east and south. Each terrain cell covers 80 m of the source map.
import { galleryBlock, gate, galleryLevel, galleryLength, cliff, upperReach } from './verdalen.js'
export const { towns, piers } = map
const extensions = [...islandRoads, fromMule, fromMarkabygd, jamtland, toSpring, frostaWest]
export const roads = [...map.roads, ...extensions]
// The last plank ends 1.49 units beyond the pier marker. Let the lowered
// ramp rest on it, and keep the last few metres of both approaches straight.
const berth = halfLength + rampLength + 1.4
const [[lx, lz], [yx, yz]] = piers
export const sailing = [
  [lx, lz - berth],
  [lx, lz - berth - 4],
  ...map.sailing.slice(1, -2),
  [yx + 7, yz + 14],
  [yx + 2, yz + 12],
  [yx, yz + 10.6],
  [yx, yz + berth],
]
export const speed = 6.9
export const start = [-3.6, 29.5]
// The church may sit a little behind the survey point to leave room
// between its steps and the road. Map markers and discovery radii stay put.
const setback = {
  ytteroy: 0.76,
  ekne: 1.08,
  asen: 0.73,
  frosta: 1.23,
  markabygd: 1.12,
  okkenhaug: 0.97,
  vinne: 0.9,
  vuku: 1.01,
  vera: 0.91,
  logtun: 0.96,
}
export const sites = [
  ['levanger', 'Levanger kirke', 'jugend'],
  ['kapell', 'Levanger kapell', 'chapel'],
  ['ytteroy', 'Ytterøy kirke', 'wood'],
  ['alstadhaug', 'Alstadhaug kirke', 'stone'],
  ['ekne', 'Ekne kirke', 'wood'],
  ['asen', 'Åsen kirke', 'wood'],
  ['frosta', 'Frosta kirke', 'cross'],
  ['markabygd', 'Markabygd kirke', 'wood'],
  ['okkenhaug', 'Okkenhaug kirke', 'wood'],
  ['vinne', 'Vinne kirke', 'octagon'],
  ['stiklestad', 'Stiklestad kirke', 'stone'],
  ['vuku', 'Vuku kirke', 'wood'],
  ['vera', 'Vera kirke', 'wood'],
  ['verdalsora', 'Verdalsøra kapell', 'verdalsora'],
  ['logtun', 'Logtun kirke', 'stone', 'A'],
  ['tautra-ruin', 'Tautra klosterruin', 'ruin', 'B'],
  ['munkeby', 'Munkeby klosterruin', 'ruin', 'C'],
  ['tautra-taarn', 'Klokketårnet på Tautra', 'bell', 'D'],
  ['gevik', 'Klokketårnet på Gevik', 'bell', 'E'],
].map(([id, name, model, poi]) => {
  const [x, z, moh] = map.points[name]
  const large = id === 'levanger'
  return {
    id,
    name,
    model,
    poi,
    x,
    z,
    moh,
    buildingZ: z - (setback[id] ?? 0),
    rx: large ? 4.7 : id === 'verdalsora' ? 4.21 : id === 'alstadhaug' ? 3.97 : 2.48,
    rz: large ? 5.4 : id === 'verdalsora' ? 3.23 : id === 'alstadhaug' ? 2.18 : 3.08,
    radius: large ? 8.25 : 5.65,
  }
})
export const destinations = [...sites, ...factories]
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const near = ([x, z], s) => (s.x - x) ** 2 + (s.z - z) ** 2 <= s.radius ** 2
export const dockIndex = (pos) => piers.findIndex((p) => distance(pos, p) < 3)
export const landing = (i) => [piers[i][0], piers[i][1] + (i ? -1.4 : 1.4)]
export const home = (i) => (i ? sailing.at(-1) : sailing[0])
export function atFerry(x, z, margin = 0) {
  for (let i = 0; i < piers.length; i++) {
    const [a, b] = home(i)
    if (Math.abs(x - a) < 2.04 + margin && Math.abs(z - b) < halfLength + margin) return true
  }
  return false
}
const raw = atob(map.terrain)
const grid = new Uint16Array(map.w * map.h)
for (let i = 0; i < grid.length; i++) grid[i] = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8)
// UTM 32V 639359 7059202 projected to the local 40 m units (EPSG:25833).
// The raster smooths away the last 20 metres. Restore the crown on the
// walkable side of the municipal boundary, keeping the original land mask.
export const summit = peaks[0].point
const peakCol = Math.round((summit[0] - map.x0) / 2)
const peakRow = Math.round((summit[1] - map.z0) / 2)
for (let row = peakRow - 4; row <= peakRow + 4; row++)
  for (let col = peakCol - 4; col <= peakCol + 4; col++) {
    const i = row * map.w + col
    const d = Math.hypot(map.x0 + col * 2 - summit[0], map.z0 + row * 2 - summit[1])
    const t = Math.max(0, Math.min(1, (8 - d) / 5.4))
    const h = grid[i] & 4095
    grid[i] = (grid[i] & 0xf000) | Math.round(h + (1035 * 2 - h) * t * t * (3 - 2 * t))
  }
const heights = Float64Array.from(grid, level)
export const terrain = { ...map, grid, heights }
const index = (x, z) => Math.round((x - map.x0) / 2) + map.w * Math.round((z - map.z0) / 2)
export function zone(x, z, originalLand = false) {
  if (x <= map.x0 || z <= map.z0 || x >= map.x0 + 2 * (map.w - 1) || z >= map.z0 + 2 * (map.h - 1))
    return 4
  const original = grid[index(x, z)] >> 12
  if (original === 6) return originalLand ? 4 : waterKind(x, z)
  return waterKind(x, z, originalLand) || (water(original) ? 0 : original)
}
export const water = (k) => k >= 1 && k <= 3
export function islandAt([x, z]) {
  const kind = zone(x, z)
  if (kind === 5) return true
  if (kind !== 1 && kind !== 0) return false
  const pier = jettyAt(x, z)
  return !!pier && zone(pier.x, pier.z) === 5
}
export function level(cell) {
  const kind = cell >> 12
  return (cell & 4095) / 36 - (kind === 1 ? 0.54 : kind === 2 || kind === 3 ? 0.28 : 0)
}
// Match the renderer's diagonal in every grid square. No vertical gap on slopes.
export function ground(x, z) {
  const gx = (x - map.x0) / 2,
    gz = (z - map.z0) / 2,
    col = Math.min(map.w - 2, Math.floor(gx)),
    row = Math.min(map.h - 2, Math.floor(gz))
  const i = col + row * map.w,
    a = gx - col,
    b = gz - row
  const l = heights[i + 1],
    r = heights[i + map.w]
  if (a + b <= 1) return (1 - a - b) * heights[i] + a * l + b * r
  return (a + b - 1) * heights[i + map.w + 1] + (1 - b) * l + (1 - a) * r
}

// Small spatial buckets are shared by collision checks, scenery placement and camera avoidance.
const cell = (x, z) => Math.floor(x / 16) + 4096 * Math.floor(z / 16)
export function spatial() {
  const cells = new Map()
  const empty = []
  return {
    add(item, x, z, x2 = x, z2 = z, margin = 12) {
      for (
        let a = Math.floor((Math.min(x, x2) - margin) / 16);
        a <= Math.floor((Math.max(x, x2) + margin) / 16);
        a++
      )
        for (
          let b = Math.floor((Math.min(z, z2) - margin) / 16);
          b <= Math.floor((Math.max(z, z2) + margin) / 16);
          b++
        ) {
          const k = a + 4096 * b
          if (!cells.has(k)) cells.set(k, [])
          cells.get(k).push(item)
        }
    },
    at: (x, z) => cells.get(cell(x, z)) || empty,
  }
}
const paths = spatial()
export const segments = []
for (const road of roads)
  for (let j = 1; j < road.length; j++) {
    const [x, z] = road[j - 1],
      [u, v] = road[j],
      dx = u - x,
      dz = v - z
    const length = Math.hypot(dx, dz)
    const s = { x, z, dx, dz, length, main: road === roads[0], extension: extensions.includes(road),
      newer: road === jamtland || road === toSpring || road === frostaWest }
    paths.add(s, x, z, u, v)
    segments.push(s)
  }
export function roadDistance(x, z, original = false) {
  let min = Infinity
  for (const s of paths.at(x, z)) {
    if (original === 'legacy' ? s.newer : original && s.extension) continue
    const a = x - s.x,
      b = z - s.z
    const t = Math.max(0, Math.min(1, (a * s.dx + b * s.dz) / (s.length * s.length)))
    min = Math.min(min, (a - t * s.dx) ** 2 + (b - t * s.dz) ** 2)
  }
  return Math.sqrt(min)
}
// A footbridge keeps the trail around Hovatnet open above Dag Petter's rowing route.
const footbridge = [[-138,428.26],[-130.4,428.85]]
export const roadMesh = gradeRoads({ roads: [...roads, footbridge], sites, terrain, heights, ground, zone, water, spatial })
gradeIsland(ground, heights, index, zone, roadDistance)
gradeYard(terrain, roadDistance)
raiseTing(heights, index)
// Shape a short shelf across the steep slope below Hermannssnasa. Blend it
// into the mountainside before the summit, without moving the cairn.
const [shelfX, shelfZ] = mountainLine.point
const shelfLevel = ground(shelfX, shelfZ)
for (let z = -8; z <= 8; z += 2)
  for (let x = -8; x <= 8; x += 2) {
    const t = Math.max(0, Math.min(1, (8 - Math.hypot(x, z)) / 4))
    const i = index(shelfX+x, shelfZ+z)
    heights[i] += (shelfLevel - heights[i]) * .94 * t*t*(3-2*t)
  }
for (let z = -244; z <= -212; z += 2)
  for (let x = 906; x <= 954; x += 2) {
    const i = index(x, z)
    heights[i] = Math.max(heights[i], upperReach(x, z) + 0.15)
  }
// Lower only the dry strip under the vaulted mine. Both feet and rock
// instances now rest on the same floor as the rendered terrain.
for (let d = 0; d <= galleryLength + 2; d += 2)
  for (let x = gate[0] - 4; x <= gate[0] + 4; x += 2) heights[index(x, gate[1] + d)] = galleryLevel(d)
export function surface(x, z) {
  return Math.max(ground(x, z), roadMesh.deck(x, z), lotAt(x, z)?.base ?? -Infinity)
}
export function walkable([x, z]) {
  if (cabinWall(x, z)) return false
  if (cultureBlocked(x, z) || blocksYard(x, z) || galleryBlock(x, z) || cliff(x, z)) return false
  const k = zone(x, z)
  if (k === 4 || (water(k) && !Number.isFinite(roadMesh.deck(x, z)))) return false
  const lot = lotAt(x, z, 0.5)
  if (lot && industryBlocked(lot, x, z)) return false
  for (const {
    cairn: [a, b],
  } of peaks)
    if ((x - a) ** 2 + (z - b) ** 2 < 1.18 ** 2) return false
  return !sites.some((s) => {
    const dx = x - s.x,
      dz = z - s.buildingZ
    if (Math.abs(dx) >= s.rx || Math.abs(dz) >= s.rz) return false
    // The Vuku path turns around the narrow porch to its side entrance.
    if (s.id === 'vuku' && dx > 1.02 && dz > 1.77) return false
    return true
  })
}
export function navigable(blocked, x, z) {
  return (
    walkable([x, z]) &&
    blocked.at(x, z).every((ob) => ob.cut || (ob[0] - x) ** 2 + (ob[1] - z) ** 2 > (ob[2] + 0.2) ** 2)
  )
}
export function approach(site, free) {
  if (site.id === 'levanger') return [...start]
  if (site.model === 'industry') {
    for (const len of [11, 10, 9, 8, 7, 6, 5, 4, 3]) {
      const a = site.entry[0] + (site.angle ? len : 0),
        b = site.entry[1] + (site.angle ? 0 : len)
      let clear = true
      for (let t = 0; t <= len; t += 0.2)
        if (!free(a - (site.angle ? t : 0), b - (site.angle ? 0 : t))) clear = false
      if (clear) return [a, b]
    }
  }
  for (const r of [site.id === 'frosta' ? 21 : site.id === 'verdalsora' ? 13 : 17, 14, 12, 10, 8, 7]) {
    for (let i = 0; i < 24; i++) {
      const angle =
          ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 12 +
          (site.id === 'kapell'
            ? Math.PI
            : site.id === 'frosta'
              ? 0.07
              : site.id === 'verdalsora'
                ? -0.29
                : 0),
        dx = Math.sin(angle),
        dz = Math.cos(angle)
      const pos = [site.x + r * dx, site.z + r * dz]
      if (sites.some((s) => near(pos, s)) || islandAt(pos) !== (site.id === 'ytteroy')) continue
      let ok = true
      for (let t = r; t > site.radius - 0.4; t -= 0.16)
        if (!free(site.x + t * dx, site.z + t * dz)) ok = false
      // Keep the return camera clear of buildings immediately behind the player.
      for (let d = 1; ok && d <= 5; d++) {
        const x = pos[0] + d * dx,
          z = pos[1] + d * dz
        if (!water(zone(x, z)) && !free(x, z)) ok = false
      }
      if (ok) return pos
    }
  }
  return null
}
export function destination(pos, found) {
  const ferry = { point: piers[0], label: 'Ferje til Ytterøy' }
  if (islandAt(pos))
    return found.has('ytteroy')
      ? { point: piers[1], label: 'Ferje til Levanger' }
      : { point: [sites[2].x, sites[2].z], label: sites[2].name }
  if (
    found.has('kapell') &&
    found.has('levanger') &&
    !found.has('ytteroy') &&
    distance(pos, piers[0]) < 66
  )
    return ferry
  let goal = null,
    best = Infinity
  for (const s of destinations) {
    if (s.id === 'ytteroy' || found.has(s.id)) continue
    const d = (s.x - pos[0]) ** 2 + (s.z - pos[1]) ** 2
    if (d < best) {
      goal = s
      best = d
    }
  }
  if (goal) return { point: [goal.x, goal.z], label: goal.name }
  return found.has('ytteroy') ? null : ferry
}
export function routeLength(points) {
  return points.slice(1).reduce((n, p, i) => n + distance(p, points[i]), 0)
}
export function ferryPosition(progress) {
  let left = routeLength(sailing) * progress
  for (let i = 1; i < sailing.length; i++) {
    const a = sailing[i - 1],
      b = sailing[i],
      len = distance(a, b)
    if (left <= len || i === sailing.length - 1) {
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      return [a[0] + (dx * left) / len, a[1] + (dz * left) / len, Math.atan2(-dx, -dz)]
    }
    left -= len
  }
}
