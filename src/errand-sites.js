// The bear guards every approach to Vera. Positions use the world grid.
export const bear = [1192, -127.25]
export const patches = [
  [1173, -104],
  [1164, -101],
  [1176, -92],
]
// Guide only as far as the opening between the trees, never to a bush.
export const woods = [1179, -112]
export const per = [258.25, -128.5]
export const perRange = 4.3
// Centre of a clearing at three times the original distance from the chapel.
export const mower = [291, -187.25]
export const dropoff = [259.1, -131.45]
export const lapSeconds = 10
export const lapRadius = 3.2

export function mowerAt(time, out = [], center = mower) {
  const angle = (time * Math.PI * 2) / lapSeconds
  out[0] = center[0] + lapRadius * Math.cos(angle)
  out[1] = center[1] + lapRadius * Math.sin(angle)
  return out
}

export function valley(x, z) {
  return ((x - 1306) / 116) ** 2 + ((z + 126) / 174) ** 2
}
export const veraLocked = (s, site) => site.id === 'vera' && !s.daily?.bear && s.bear !== 'fed'

// Find a place across the player's path on the inside of the rim.
// Offset the bear a little so its face clears the hiker's hat.
export function intercept([x, z], free) {
  const inward = Math.atan2((1306 - x) / 116 ** 2, (-126 - z) / 174 ** 2)
  let best,
    score = -Infinity
  for (const radius of [4.2, 3.3, 5]) {
    for (const offset of [
      -0.34,
      0.34,
      0,
      -0.65,
      0.65,
      -0.95,
      0.95,
      -1.28,
      1.28,
      -1.62,
      1.62,
      -2.15,
      2.15,
      Math.PI,
    ]) {
      const a = inward + offset,
        dx = Math.sin(a),
        dz = Math.cos(a)
      const u = x + dx * radius,
        v = z + dz * radius
      if (!free(u, v)) continue
      let clear = 0
      for (const [along, side] of [
        [1, 0],
        [-1, 0],
        [0, 0.77],
        [0, -0.77],
        [-1.9, 0],
        [-2.8, 0],
      ]) {
        if (free(u + dx * along + dz * side, v + dz * along - dx * side)) clear++
      }
      const inside = valley(u, v) < 1
      const value = clear + (inside ? 2 : 0) - Math.abs(offset) * 0.6 - Math.abs(4.2 - radius) * 0.5
      if (value > score) {
        best = [u, v]
        score = value
      }
      if (clear === 6 && inside) return best
    }
  }
  // Even a narrow bridge over water must allow the player to hand over berries.
  return best ?? [x + 3.5 * Math.sin(inward), z + 3.5 * Math.cos(inward)]
}

// Seek an open run into the woods from this particular meeting point.
export function escapeFrom([x, z], yaw, free) {
  let end,
    best = 0
  const offsets = [1.42, -1.42, 2, -2, 2.45, -2.45, Math.PI, 0.94, -0.94, 0.45, -0.45]
  // On a narrow bank, search between the usual escape directions before giving up.
  for (let i = 0; i < offsets.length + 48; i++) {
    if (i === offsets.length && best >= 4) break
    const offset = offsets[i] ?? ((i - offsets.length) * Math.PI / 24)
    const dx = Math.sin(yaw + offset),
      dz = Math.cos(yaw + offset)
    for (let d = 0.5; d <= 23; d += 0.5) {
      const u = x + d * dx,
        v = z + d * dz
      if (!free(u, v) || !free(u - 0.48 * dz, v + 0.48 * dx) || !free(u + 0.48 * dz, v - 0.48 * dx))
        break
      if (d > best) {
        end = [u, v]
        best = d
      }
    }
    if (best >= 16) break
  }
  return [[x, z], end ?? [x - 1.5 * Math.sin(yaw), z - 1.5 * Math.cos(yaw)]]
}

export const driving = (s, pos) =>
  (s.per === 'found' && Math.hypot(pos[0] - per[0], pos[1] - per[1]) < 104) ||
  (s.per === 'mowing' && Math.hypot(pos[0] - per[0], pos[1] - per[1]) < 38)

export function motorSignal([x, z], yaw, s, location) {
  if (['done', 'finished', 'paid'].includes(s.per) || !location) return null
  if (s.per === 'found' || s.per === 'mowing') {
    if (!driving(s, [x, z]) || Math.hypot(location[0] - x, location[1] - z) > 2.5) return null
    return { distance: 1.7, pan: 0, volume: 0.46 }
  }
  const dx = location[0] - x,
    dz = location[1] - z
  const distance = Math.hypot(dx, dz)
  if (distance >= 53) return null
  const pan = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, distance)
  return { distance, pan: 0.86 * pan, volume: 1.32 * (1 - distance / 53) ** 0.88 }
}
