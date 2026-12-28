import { courses, payout } from './courses.js'

// The original 0.60.0 per-device subtotals are kept as earned. New payouts
// belong to a summit and a game day, regardless of device or course revision.
export function flightLog(today, ...logs) {
  const silver = {},
    records = {},
    paid = {}
  for (const log of logs) {
    for (const course of courses) {
      const id = course.peak.id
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
  return { silver, records, paid }
}

export function alreadyPaid(s, course) {
  return !!s.flight.paid[course.peak.id]?.[s.gameDay]
}

export function recordFlight(s, course, stats) {
  if (stats.status !== 'finish' || stats.free) return { best: false, coins: 0 }
  const { records, paid } = s.flight
  const key = course.recordKey
  const best = !records[key] || stats.elapsed < records[key]
  if (best) records[key] = stats.elapsed
  if (stats.practice || alreadyPaid(s, course)) return { best, coins: 0 }
  const days = (paid[course.peak.id] ??= {})
  const coins = payout(course, stats.hits)
  days[s.gameDay] = coins
  return { best, coins }
}

export function flightCoins(log) {
  let total = Object.values(log?.silver ?? {}).reduce((a, b) => a + b, 0)
  for (const days of Object.values(log?.paid ?? {})) for (const n of Object.values(days)) total += n
  return total
}
