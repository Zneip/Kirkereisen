import { activities, validActivityId } from '../src/activity-data.js'

// A fixed number of private objects keeps the admin dashboard independent of
// the number of journey backups. Never read a player's encrypted save here.
const path = digit => 'activity/v1/' + digit
const day = 86400000

export async function recordActivity(body, env, reply, now = Date.now()) {
  if (!body || !validActivityId(body.id) || !validActivityId(body.session) ||
      !Number.isSafeInteger(body.seconds) || body.seconds < 0 || body.seconds > 86400 ||
      typeof body.named !== 'boolean' || typeof body.churches !== 'boolean' ||
      !Number.isSafeInteger(body.tasks) || body.tasks < 0 || body.tasks >= 2 ** activities.length)
    return reply(400)
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.id))
  const key = Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('')
  const bucket = path(key[0])
  for (let i = 0; i < 4; i++) {
    const old = await env.SAVES.get(bucket)
    const rows = old ? await old.json() : {}
    const returning = !!rows[key]
    const row = rows[key] ??= { first: now, last: now, seconds: 0, named: false, churches: false, tasks: 0, sessions: [] }
    // Cumulative session time makes a retry, a late pagehide and out-of-order
    // delivery harmless. A rename updates the same row, never a name counter.
    const previous = row.sessions.find(s => s[0] === body.session)
    const delta = Math.max(0, body.seconds - (previous?.[1] ?? 0))
    if (previous && !delta && (!body.named || row.named) && (!body.churches || row.churches) &&
        (row.tasks | body.tasks) === row.tasks) return reply(200, { ok: true })
    // Do not charge the same wall-clock interval twice when a second tab or
    // device is playing. First contact may include a short offline interval.
    const available = returning ? Math.max(0, Math.ceil((now - row.last) / 1000)) : 120
    row.seconds += Math.min(delta, available)
    row.last = Math.max(row.last, now)
    row.named ||= body.named
    row.churches ||= body.churches
    row.tasks |= body.tasks
    row.sessions = [[body.session, Math.max(previous?.[1] ?? 0, body.seconds)],
      ...row.sessions.filter(s => s !== previous).slice(0, 2)]
    const onlyIf = new Headers(old ? { 'If-Match': old.httpEtag } : { 'If-None-Match': '*' })
    if (await env.SAVES.put(bucket, JSON.stringify(rows), { onlyIf })) return reply(200, { ok: true })
  }
  return reply(409)
}

export async function activityReport(env, reply, now = Date.now()) {
  const result = { total: 0, named: 0, day: 0, week: 0, churches: 0, average: 0,
    first: null, tasks: activities.map(() => 0) }
  let seconds = 0
  await Promise.all(Array.from('0123456789abcdef', async digit => {
    const file = await env.SAVES.get(path(digit))
    if (!file) return
    for (const row of Object.values(await file.json())) {
      result.first = Math.min(result.first ?? now, row.first)
      result.total++
      if (row.named) result.named++
      if (row.last >= now - day) result.day++
      if (row.last >= now - 7 * day) result.week++
      if (row.churches) result.churches++
      seconds += row.seconds
      for (let i = 0; i < activities.length; i++) if (row.tasks & (1 << i)) result.tasks[i]++
    }
  }))
  result.average = Math.round(seconds / (result.total || 1))
  return reply(200, result)
}
