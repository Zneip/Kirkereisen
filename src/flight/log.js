// Each device only increments its own subtotal. Shared history survives a
// merge exactly once, even when two devices flew the same course offline.
let device
function counterId() {
  if (device) return device
  const key = 'kirkereisen.flyenhet.v1'
  try {
    const previous = localStorage.getItem(key)
    if (/^[0-9a-f]{24}$/.test(previous)) return (device = previous)
  } catch {}
  device = Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  try {
    localStorage.setItem(key, device)
  } catch {}
  return device
}

export function flightLog(...logs) {
  const silver = {},
    records = {}
  for (const log of logs) {
    for (const [id, n] of Object.entries(log?.silver ?? {}))
      if (/^[0-9a-f]{24}$/.test(id) && Number.isSafeInteger(n) && n > 0)
        silver[id] = Math.max(silver[id] ?? 0, n)
    for (const [id, seconds] of Object.entries(log?.records ?? {}))
      if (/^(haar|haervola|havren|hermann)(-v\d+)?$/.test(id) && Number.isFinite(seconds) && seconds > 0)
        records[id] = Math.min(records[id] ?? Infinity, seconds)
  }
  return { silver, records }
}

export function creditRing(log, coins) {
  const id = counterId()
  log.silver[id] = (log.silver[id] ?? 0) + coins
}
export function flightCoins(log) {
  return Object.values(log?.silver ?? {}).reduce((a, b) => a + b, 0)
}
