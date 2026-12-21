import { falls, underground } from './verdalen.js'
import { channel, node, waterKind } from './hydrology.js'
import { roadMesh, ground, piers } from './world.js'
import { peaks } from './landmarks.js'
import places from './funn.json' with { type: 'json' }
import map from './kartdata.json' with { type: 'json' }

// Sound extends further inland than the signed shoreline grid. Search the
// underlying wet nodes instead, independently for brooks and open water.
const banks = []
for (let x = -15; x <= 15; x++)
  for (let z = -15; z <= 15; z++) {
    if (x * x + z * z <= 225) banks.push([x, z])
  }
export function waterNear([x, z]) {
  const px = Math.round(x),
    pz = Math.round(z)
  let sea = 196,
    lake = 100,
    river = 121
  for (const [u, v] of banks) {
    const a = px + u,
      b = pz + v
    if (a < map.x0 || b < map.z0 || a > map.x0 + 2 * (map.w - 1) || b > map.z0 + 2 * (map.h - 1))
      continue
    const kind = channel(node(a, b))
    if (!kind) continue
    const r = (a - x) ** 2 + (b - z) ** 2
    if (kind === 3) river = Math.min(river, r)
    if (kind === 2) lake = Math.min(lake, r)
    if (kind === 1) sea = Math.min(sea, r)
  }
  return {
    waves: Math.max(1 - Math.sqrt(sea) / 14, 0.46 * (1 - Math.sqrt(lake) / 10)),
    brook: 1 - Math.sqrt(river) / 11,
  }
}
const flock = [...places.sheep, peaks[0].sheep]
export function nearbySheep([x, z], yaw, bag) {
  let best = 20 * 20,
    nearest = -1
  for (let id = 0; id < flock.length; id++) {
    const [a, b] = flock[id],
      d = (a - x) ** 2 + (b - z) ** 2
    if (d >= best || (id === places.sheep.length ? bag.diamond : bag.sheep.includes(id))) continue
    if (id === places.sheep.length && d > 8 ** 2) continue
    best = d
    nearest = id
  }
  if (nearest < 0) return null
  const [a, b] = flock[nearest],
    distance = Math.sqrt(best)
  const pan = ((a - x) * Math.cos(yaw) + (b - z) * Math.sin(yaw)) / Math.max(1, distance)
  return { id: nearest, distance, pan: 0.8 * pan, volume: 0.07 + 0.75 * (1 - distance / 20) ** 1.45 }
}

export function surfaceSound([x, z], deck) {
  if (
    Number.isFinite(deck(x, z)) ||
    piers.some(([a, b]) => Math.abs(x - a) < 1.45 && Math.abs(z - b) < 3.3)
  )
    return 'wood'
  if (underground(x, z)) return 'gravel'
  if (Number.isFinite(roadMesh.deck(x, z))) return waterKind(x, z) ? 'wood' : 'gravel'
  return 'grass'
}

export function environment(pos, travel, fishing) {
  const { waves, brook } = waterNear(pos)
  const cruising = travel ? Math.sin(Math.PI * travel.t) : 0
  const roar = Math.max(0, 1 - Math.hypot(pos[0] - falls[0], pos[1] - falls[1]) / 26)
  const birds = underground(...pos) ? 0.05 : Math.max(0.16, 1 - ground(...pos) / 42)
  return {
    grove: 0.24 * birds * (travel ? 0.24 : 1 - 0.38 * Math.max(waves, brook)),
    waves: travel ? 0.155 + 0.08 * cruising : waves * (fishing ? 0.16 : 0.245),
    brook: brook * (fishing ? 0.155 : 0.27) + roar * (fishing ? 0.29 : 0.6),
    engine: travel ? 0.31 + 0.18 * cruising : 0,
    rpm: 0.82 + 0.24 * cruising,
  }
}
