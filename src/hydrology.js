import reaches from './elver.json' with { type: 'json' }
import packed from './vann.json' with { type: 'json' }
import map from './kartdata.json' with { type: 'json' }

// One sample per horizontal game unit. Negative distances are land. The
// same triangle diagonal is used by the shoreline, physics and fish paths.
const w = 2 * map.w - 1,
  h = 2 * map.h - 1
const samples = new Uint8Array(w * h),
  levels = new Uint16Array(w * h),
  vectors = new Uint8Array(w * h)
function unpack(encoded) {
  const data = atob(encoded)
  let p = 0
  const get = () => data.charCodeAt(p++)
  const word = () => get() | (get() << 8)
  while (p < data.length) {
    const i = word() * w + word(),
      end = i + word()
    for (let j = i; j < end; j++) {
      const code = (samples[j] = get())
      if (code >= 128) levels[j] = word()
      if (code >= 192) vectors[j] = get()
    }
  }
}
unpack(packed)
// Preserve the original banks during the deterministic scenery pass only.
const original = samples.slice()
unpack(reaches.data)
export const node = (x, z) => x - map.x0 + w * (z - map.z0)
export const channel = (i) => samples[i] >> 6
export const bank = (i, data = samples) => ((data[i] & 63) - 31.5) * 0.1
export const bearing = (i) => (vectors[i] * Math.PI) / 128
export const waterLevel = (i) => (samples[i] < 128 ? -0.54 : levels[i] / 36 - 0.28)
export function shoreDistance(x, z, legacy = false) {
  const a = Math.floor(x),
    b = Math.floor(z),
    i = node(a, b)
  const data = legacy ? original : samples
  const u = x - a,
    v = z - b
  return u + v <= 1
    ? (1 - u - v) * bank(i, data) + u * bank(i + 1, data) + v * bank(i + w, data)
    : (u + v - 1) * bank(i + w + 1, data) + (1 - u) * bank(i + w, data) + (1 - v) * bank(i + 1, data)
}
export function wetNode(x, z) {
  const i = node(Math.round(x), Math.round(z))
  if (channel(i)) return i
  const j = node(Math.floor(x), Math.floor(z))
  return channel(j) ? j : channel(j + 1) ? j + 1 : channel(j + w) ? j + w : j + w + 1
}
export function waterKind(x, z, legacy = false) {
  return shoreDistance(x, z, legacy) < 0 ? 0 : channel(wetNode(x, z))
}
