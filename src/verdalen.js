// Kartverket SSR 14492, EPSG:25833. The lip is on Skjækra, just upstream
// from the confluence. Coordinates use the same 40 m grid as kart/generer.py.
export const falls = [912.876, -209.358]
export const pool = [910, -209]
export const fishingBank = [907, -205.25]
export function inPool(x, z) {
  return z >= -210.85 && (x - pool[0]) ** 2 + (z - pool[1]) ** 2 < 6.2 ** 2
}
// The regional grid averages away the drop. Back the crest with a gently
// graded upstream reach, tapering to the original elevations at the next bend.
export function upperReach(x, z) {
  if (z > -212 || z < -245 || x < 905 || x > 954) return -Infinity
  if (z > -217) return Math.abs(x - 914) < 5 ? 11.02 - 0.96 * (z + 217) : -Infinity
  const d = -218 - z
  const centre = 913.6 + Math.max(0, Math.min(4, d)) * 0.66 + Math.max(0, d - 4) * 1.32
  const edge = Math.max(0, Math.abs(x - centre) - 7)
  return 11.035 + d * 0.008 - edge * 0.59
}
export function waterfallBed(x, z) {
  return z < -210.85 && z > -222 && Math.abs(x - 913.8) < 4.2
}

// A fictional gallery in the slope south of the road. Keep IDs independent
// of how many rocks are seeded elsewhere or which order the player mines in.
export const gate = [906, -186]
export const galleryLength = 30
export const galleryLevel = (d) => 9.49 - d * 0.035
export const oreBeds = Array.from({ length: 10 }, (_, i) => {
  const x = gate[0] + (i % 2 ? -1 : 1) * (i % 3 === 0 ? 1.87 : 2.03)
  const z = gate[1] + 3.1 + 2.64 * i
  return { x, z, id: Math.round(x * 100) + ',' + Math.round(z * 100), size: 1.04 + 0.11 * (i % 3) }
})
export function underground(x, z) {
  return Math.abs(x - gate[0]) < 2.8 && z >= gate[1] && z <= gate[1] + galleryLength
}
export function galleryBlock(x, z) {
  const dx = Math.abs(x - gate[0]),
    depth = z - gate[1]
  if (dx >= 6.2 || depth < -0.32 || depth > galleryLength + 3.8) return false
  if (depth > 28 && dx < 1.13) return true
  return dx > (depth < 1.6 ? 1.69 : 2.48) || depth > galleryLength - 0.45
}
export function clearGallery(x, z) {
  // A narrow gap between the spruces. Keep the trees by the road.
  if (z >= gate[1] - 11 && z < gate[1] && Math.abs(x - gate[0]) < 2.85) return true
  return Math.abs(x - gate[0]) < 6.85 && z >= gate[1] - 2.4 && z <= gate[1] + galleryLength + 4.3
}
export function cliff(x, z) {
  return Math.abs(x - 913.9) < 5.1 && z < -211.4 && z > -220
}
