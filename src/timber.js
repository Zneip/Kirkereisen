import { spent } from './home-data.js'
import { inSummitClearing } from './landmarks.js'

export const species = ['Gran', 'Furu', 'Bjørk', 'Rogn', 'Juletre']
export const christmas = species.indexOf('Juletre')
export const growthSeconds = 120
export const clockSeconds = () => Math.floor(Date.now() / 1000)
export const grown = (plot, now = clockSeconds()) => now - plot[2] >= growthSeconds
export const seeds = (s) => s.grove.sold - s.grove.harvested - s.grove.plots.length
export const wood = (s) =>
  s.cut.length + (s.grove?.harvested ?? 0) - 3 * s.bridges.length - (s.grove?.sold ?? 0) - spent(s.cabin) - (s.campLogs ?? 0)

// Every sold log creates one seed. A planted seed is either still in the
// world or has been cut once. A harvested tree never leaves a stale ID.
export function loadGrove(raw, logs) {
  const count = (n) => (Number.isSafeInteger(n) && n > 0 && n <= 100000000 ? n : 0)
  const harvested = Math.min(count(raw?.harvested), count(raw?.sold))
  const sold = Math.min(count(raw?.sold), logs + harvested)
  const plots = [],
    seen = new Set()
  if (Array.isArray(raw?.plots))
    for (const row of raw.plots) {
      if (plots.length >= sold - harvested) break
      if (!Array.isArray(row) || (row.length !== 3 && row.length !== 4)) continue
      const [x, z, t] = row,
        key = x + ',' + z
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(z) ||
        Math.abs(x) > 2000 ||
        Math.abs(z) > 1500 ||
        !Number.isSafeInteger(t) ||
        t < 0 ||
        seen.has(key)
      )
        continue
      // Unused seeds are derived from the plot count. Return a seed for any
      // old planting in the clearing without changing timber, sales or coins.
      if (inSummitClearing(x, z)) continue
      seen.add(key)
      const type = row[3]
      plots.push(Number.isInteger(type) && type > 0 && type < species.length ? [x, z, t, type] : [x, z, t])
    }
  return { sold, harvested, plots }
}

export function sellTimber(s, n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > wood(s)) return false
  s.grove.sold += n
  return true
}
export function canSow(s, x, z) {
  return seeds(s) > 0 && !inSummitClearing(x, z) &&
    !s.grove.plots.some(([a, b]) => Math.hypot(a - x, b - z) < 2.7)
}
export function sow(s, x, z, now = clockSeconds(), type = 0) {
  if (!canSow(s, x, z) || !Number.isInteger(type) || !species[type]) return false
  s.grove.plots.push(type ? [x, z, now, type] : [x, z, now])
  return true
}
export function harvest(s, plot, now = clockSeconds()) {
  const i = s.grove.plots.indexOf(plot)
  if (i < 0 || !grown(plot, now)) return false
  s.grove.plots.splice(i, 1)
  s.grove.harvested++
  return true
}
