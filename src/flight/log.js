import { courses, defaults, payout } from './courses.js'
import { scale } from './glide.js'

export const flightFields = courses.map((c) => c.scoreField)
export const flightTime = (cs) => (cs / 100).toFixed(2).replace('.', ',') + ' s'

// Public times use hundredths, just like running. Reject times beyond the
// maximum clock or faster than the direct line at a generous 60 m/s.
export function validFlightTime(c, cs) {
  const goal = c.gates.at(-1)
  const distance = Math.hypot(goal.x - c.start.x, goal.z - c.start.z) - 2 * goal.radius
  return (
    Number.isSafeInteger(cs) &&
    cs >= Math.floor((distance * 100) / (60 * scale)) &&
    cs <= (c.seconds + c.rings * defaults.bonus) * 100
  )
}

// The original 0.60.0 per-device subtotals are kept as earned. New payouts
// belong to a summit and a game day, regardless of device or course revision.
export function flightLog(today, ...logs) {
  const silver = {},
    records = {},
    perfect = {},
    paid = {}
  for (const log of logs) {
    for (const course of courses) {
      const id = course.peak.id
      // Legacy records have no hit counts. Only merge independently recorded
      // clean finishes, never infer the time from a past payout.
      const field = course.scoreField
      const cs = log?.perfect?.[field]
      if (validFlightTime(course, cs)) perfect[field] = Math.min(perfect[field] ?? Infinity, cs)
      for (const [key, n] of Object.entries(log?.paid?.[id] ?? {})) {
        const day = Number(key)
        if (!Number.isSafeInteger(day) || day < 1 || day > today || String(day) !== key) continue
        if (!Number.isInteger(n) || n < course.finishBonus || n > payout(course, course.rings)) continue
        const days = (paid[id] ??= {})
        // Two offline branches can each have a first finish. Count only one.
        days[day] = Math.max(days[day] ?? 0, n)
      }
    }
    for (const [id, n] of Object.entries(log?.silver ?? {}))
      if (/^[0-9a-f]{24}$/.test(id) && Number.isSafeInteger(n) && n > 0)
        silver[id] = Math.max(silver[id] ?? 0, n)
    for (const [id, seconds] of Object.entries(log?.records ?? {}))
      if (/^(haar|haervola|havren|hermann)(-v\d+)?$/.test(id) && Number.isFinite(seconds) && seconds > 0)
        records[id] = Math.min(records[id] ?? Infinity, seconds)
  }
  return { silver, records, perfect, paid }
}

export function alreadyPaid(s, course) {
  return !!s.flight.paid[course.peak.id]?.[s.gameDay]
}

export function recordFlight(s, course, stats) {
  if (stats.status !== 'finish' || stats.free) return { best: false, perfectBest: false, coins: 0 }
  const { records, perfect, paid } = s.flight
  const { recordKey, scoreField } = course
  const best = !records[recordKey] || stats.elapsed < records[recordKey]
  if (best) records[recordKey] = stats.elapsed
  const cs = Math.round(stats.elapsed * 100)
  const perfectBest =
    stats.hits === course.rings &&
    validFlightTime(course, cs) &&
    (!perfect[scoreField] || cs < perfect[scoreField])
  if (perfectBest) perfect[scoreField] = cs
  if (stats.practice || alreadyPaid(s, course)) return { best, perfectBest, coins: 0 }
  const days = (paid[course.peak.id] ??= {})
  const coins = payout(course, stats.hits)
  days[s.gameDay] = coins
  return { best, perfectBest, coins }
}

export function flightCoins(log) {
  let total = Object.values(log?.silver ?? {}).reduce((a, b) => a + b, 0)
  for (const days of Object.values(log?.paid ?? {})) for (const n of Object.values(days)) total += n
  return total
}
