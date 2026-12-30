import { courses, defaults, payout } from './courses.js'
import { scale } from './glide.js'

// A miss costs the same on the results board as a hit adds to the countdown.
// Only the finish time changes. The in-flight clock is handled in event.js.
export const flightMissCost = defaults.bonus
export function flightResult(course, stats) {
  return Math.round(stats.elapsed * 100) + (course.rings - stats.hits) * flightMissCost * 100
}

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
    ranked = {},
    paid = {}
  for (const log of logs) {
    for (const course of courses) {
      const id = course.peak.id
      // Old raw records lack hit counts. Only verified clean times can seed
      // the new standings without guessing how many rings were missed.
      const field = course.scoreField
      const cs = log?.perfect?.[field]
      if (validFlightTime(course, cs)) perfect[field] = Math.min(perfect[field] ?? Infinity, cs)
      const result = log?.ranked?.[field]
      if (validFlightTime(course, result)) ranked[field] = Math.min(ranked[field] ?? Infinity, result)
      if (perfect[field]) ranked[field] = Math.min(ranked[field] ?? Infinity, perfect[field])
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
  return { silver, records, perfect, ranked, paid }
}

export function alreadyPaid(s, course) {
  return !!s.flight.paid[course.peak.id]?.[s.gameDay]
}

export function recordFlight(s, course, stats) {
  if (stats.status !== 'finish' || stats.free || !Number.isInteger(stats.hits) ||
      stats.hits < 0 || stats.hits > course.rings)
    return { best: false, rankBest: false, perfectBest: false, coins: 0 }
  const { records, perfect, ranked, paid } = s.flight
  const { recordKey, scoreField } = course
  const best = !records[recordKey] || stats.elapsed < records[recordKey]
  if (best) records[recordKey] = stats.elapsed
  const cs = flightResult(course, stats)
  const rankBest = validFlightTime(course, cs) && (!ranked[scoreField] || cs < ranked[scoreField])
  if (rankBest) ranked[scoreField] = cs
  const perfectBest =
    stats.hits === course.rings &&
    validFlightTime(course, cs) &&
    (!perfect[scoreField] || cs < perfect[scoreField])
  if (perfectBest) perfect[scoreField] = cs
  if (stats.practice || alreadyPaid(s, course)) return { best, rankBest, perfectBest, coins: 0 }
  const days = (paid[course.peak.id] ??= {})
  const coins = payout(course, stats.hits)
  days[s.gameDay] = coins
  return { best, rankBest, perfectBest, coins }
}

export function flightCoins(log) {
  let total = Object.values(log?.silver ?? {}).reduce((a, b) => a + b, 0)
  for (const days of Object.values(log?.paid ?? {})) for (const n of Object.values(days)) total += n
  return total
}
