// The last plot on the north side of the bend out of Mule. Local +v faces the road.
// Dimensions and offsets match blender/mule.py, including the projecting entrance.
export const mule = { x: 138, z: -45.8, angle: 0.3, base: 1.64 }
const c = Math.cos(mule.angle),
  s = Math.sin(mule.angle)
export function yardPoint(u, v) {
  return [mule.x + c * u + s * v, mule.z - s * u + c * v]
}
function local(x, z) {
  const a = x - mule.x, b = z - mule.z
  return [c * a - s * b, s * a + c * b]
}
export const doorstep = yardPoint(-0.18, 4.38)
export const door = yardPoint(-0.18, 3.91)
export const houseSign = yardPoint(-4.72, 5.54)
export function atDoor([x, z]) {
  return (x - doorstep[0]) ** 2 + (z - doorstep[1]) ** 2 <= 1.58 ** 2
}

export function blocksYard(x, z) {
  if (Math.abs(x - mule.x) > 14 || Math.abs(z - mule.z) > 9) return false
  const [u, v] = local(x, z)
  return (
    (Math.abs(u) < 5.6 && Math.abs(v) < 3.4) ||
    (Math.abs(u - 0.57) < 2.36 && v > 3.2 && v < 4.15) ||
    (Math.abs(u - 8.66) < 2.65 && Math.abs(v - 2.65) < 2.75)
  )
}

// Clear only the lot and the approach, after generating the original forest.
// This preserves IDs of previously felled trees everywhere else.
export function clearForYard(x, z) {
  if (Math.abs(x - mule.x) > 16 || Math.abs(z - mule.z) > 13) return false
  const [u, v] = local(x, z)
  return (
    (u > -9 && u < 13 && v > -5 && v < 8.5) ||
    (u > -4 && u < 10 && v > 11 && v < 15.9)
  )
}

// Level the hillside under both foundations. Leave the road shoulders intact.
export function gradeYard({ x0, z0, heights, w }, roadDistance) {
  const cx = Math.round((mule.x - x0) / 2), cz = Math.round((mule.z - z0) / 2)
  for (let row = cz - 6; row <= cz + 11; row++)
    for (let col = cx - 8; col <= cx + 8; col++) {
      const a = x0 + col * 2, b = z0 + row * 2
      const [u, v] = local(a, b)
      if (roadDistance(a, b) < 2.8) continue
      const i = col + row * w
      // Soften the bank across the road to keep the walker visible when zoomed out.
      if (v > 11) {
        const weight = Math.min(1, (u + 9) / 4, (11 - u) / 4, (22 - v) / 4)
        if (weight > 0) heights[i] -= Math.max(0, heights[i] - 2.16) * weight
        continue
      }
      const edge = Math.min(u + 7.4, 12.7 - u, v + (u < 6 ? 4.8 : 1.8), 6.1 - v)
      if (edge > -2) heights[i] += (mule.base - heights[i]) * Math.min(1, 1 + edge / 2)
    }
}
