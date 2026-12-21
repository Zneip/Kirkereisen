import { inPool, waterfallBed, fishingBank, pool } from './verdalen.js'
import { channel, node, shoreDistance, waterKind, wetNode } from './hydrology.js'
import { roadMesh, zone, distance, atFerry } from './world.js'
import { waterHeight } from './water.js'
import basins from './fiskevann.json' with { type: 'json' }

// Look up only wet nodes of the requested kind. Runs skip land and other water types.
function spanAt(spans, i) {
  let lo = 0,
    hi = spans.length / 2
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (spans[mid * 2] <= i) lo = mid
    else hi = mid
  }
  return spans[lo * 2 + 1]
}
// Two separate lakes can share a name. Preserve the basin record as their identity.
export function lakeAt(x, z) {
  if (shoreDistance(x, z) < 0) return null
  const i = wetNode(x, z)
  return channel(i) === 2 ? basins.lakes[spanAt(basins.spans, i)] : null
}
export function makeSpot(bank, point) {
  const [x, z] = point
  const kind = waterKind(x, z)
  if (!kind) return null
  const lake = kind === 2 ? lakeAt(x, z) : null
  const rapids = kind === 3 && inPool(x, z)
  const name = rapids
    ? 'Skjækerfossen'
    : kind === 3
      ? basins.rivers[spanAt(basins.riverSpans, wetNode(x, z))]
      : lake?.[0]
  const title =
    name ||
    (kind === 1
      ? Math.hypot(x + 36, z - 34) < 31
        ? 'Eidsbotn'
        : 'Trondheimsfjorden'
      : lake
        ? lake[1] < 20
          ? 'Lite vann'
          : 'Innsjø'
        : 'Elv')
  return { bank, float: point, kind, lake, name, title, rapids, hectares: lake?.[1] }
}
export function nearJump(spot, jump) {
  if (!jump || spot.kind !== jump.kind || distance(spot.float, [jump.x, jump.z]) > 16) return false
  if (spot.lake && spot.lake !== lakeAt(jump.x, jump.z)) return false
  // A nearby river on the other side of a peninsula is a different reach.
  const [x, z] = spot.float
  for (let j = 1; j < 12; j++) {
    if (waterKind(x + ((jump.x - x) * j) / 12, z + ((jump.z - z) * j) / 12) !== spot.kind) return false
  }
  return true
}

const directions = Array.from({ length: 24 }, (_, i) => [
  Math.sin((i * Math.PI) / 12),
  Math.cos((i * Math.PI) / 12),
])
const noDeck = () => -Infinity
export function openWater(x, z, deck = noDeck) {
  return !waterfallBed(x, z) && !Number.isFinite(roadMesh.deck(x, z)) && !Number.isFinite(deck(x, z))
}
// Sample a fan from the bank. Prefer a clear patch ahead of the player,
// while allowing a cast into very narrow streams and alongside a bridge.
export function findCast([a, b], heading = 0, deck = noDeck, aboard = false) {
  if (shoreDistance(a, b) < -2.65) return null
  if (distance([a, b], fishingBank) < 2.1 && distance([a, b], pool) < 6.3 && openWater(...pool, deck))
    return makeSpot([a, b], pool)
  const hx = Math.sin(heading),
    hz = Math.cos(heading)
  let best = -Infinity,
    target
  function consider(x, z, d, alignment, depth) {
    // Cast beyond the bow and leave room for the fishing camera and oars.
    if (aboard && d < 3.6) return
    const score = Math.min(2.6, depth) * 1.4 + alignment * 0.7 - Math.abs(d - (aboard ? 6 : 4.8)) * 0.29
    if (score <= best || !openWater(x, z, deck) || zone(x, z) === 4) return
    if (atFerry(x, z, 1.15)) return
    target = [x, z]
    best = score
  }
  for (const [dx, dz] of directions) {
    let crossed = aboard,
      firstLake = aboard ? lakeAt(a, b) : null
    for (let d = 0.24; d < 6.4; d += 0.38) {
      const x = a + dx * d,
        z = b + dz * d
      const depth = shoreDistance(x, z)
      if (atFerry(x, z, 0.12)) break
      if (depth < 0) {
        if (crossed || d > 2.35) break
        continue
      }
      if (!crossed && waterKind(x, z) === 2) firstLake = lakeAt(x, z)
      if (firstLake && lakeAt(x, z) !== firstLake) break
      crossed = true
      consider(x, z, d, hx * dx + hz * dz, depth)
    }
  }
  // A pond reduced to one wet vertex may be missed by every ray.
  if (!target && !aboard)
    for (let x = Math.round(a) - 3; x <= a + 3; x++)
      for (let z = Math.round(b) - 3; z <= b + 3; z++) {
        const d = Math.hypot(x - a, z - b)
        if (d > 3 || !channel(node(x, z))) continue
        consider(x, z, d, 0, shoreDistance(x, z))
      }
  if (!target) return null
  const spot = makeSpot([a, b], target)
  if (spot && aboard) spot.aboard = true
  return spot
}

// Keep the camera over the same patch of open water as the cork, including
// on steep banks. A closer view scales the tackle and the fish with it.
export function framing(spot, deck = noDeck) {
  const [x, z] = spot.float,
    [a, b] = spot.bank
  const angle = Math.atan2(a - x, b - z)
  const waterY = waterHeight(x, z)
  let best = -Infinity,
    view
  for (let i = 0; i < 16; i++) {
    const yaw = angle + (i * Math.PI) / 8,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    let d = 0
    for (let j = 0; j <= 14; j++) {
      const t = j === 0 ? 0.13 : j * 0.26
      const p = x + dx * t,
        q = z + dz * t
      // The lens and the line to the float must clear the bow and its ramp.
      if (atFerry(p, q, 0.92)) break
      if (shoreDistance(p, q) < 0.016 || !openWater(p, q, deck) || zone(p, q) === 4) break
      if (waterHeight(p, q) - waterY > t * 0.39) break
      d = t
    }
    const score = d + Math.min(0.9, d * 0.35) * Math.cos(yaw - angle)
    if (score > best) {
      best = score
      view = { yaw, scale: Math.min(1, Math.max(0.04, d / 3.64)) }
    }
    if (d >= 3.63 && i === 0) break
  }
  if (spot.aboard) view.scale = Math.min(view.scale, (distance(spot.bank, spot.float) - 2.2) / 3.64)
  return view
}
