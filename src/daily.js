import { jobById, jobPay, readJobs, uniqueIds } from './jobs.js'
import { chooseLayout } from './daily-places.js'
import { cells } from './lawn.js'
import messages from './oppdrag-tekst.json' with { type: 'json' }

// Old receipts use calendar days since 1970. Keep those IDs intact when
// two saves are merged, and put game mornings in their own range above them.
const dayOffset = 100_000
export const readGameDay = n => Number.isSafeInteger(n) && n > 0 && n < Number.MAX_SAFE_INTEGER - dayOffset ? n : 1
export const dayKey = s => dayOffset + s.gameDay

export const dailyIds = ['per', 'bear', ...Object.keys(jobById)]
const live = (s, id) => id === 'per' ? { stage: s.per, lawn: s.lawn }
  : id === 'bear' ? { stage: s.bear } : s.jobs[id]
const completed = (id) => ({ stage: id === 'bear' ? 'fed' : 'paid' })
const lawnJob = id => id === 'per' || id === 'bjorn'
const hasMower = stage => ['found', 'done', 'mowing', 'finished'].includes(stage)

export function offerPay(s, id) {
  if (!lawnJob(id)) return ' Du får ' + jobPay + ' mynter for jobben.'
  const r = s.daily[id]
  const held = r?.run?.held
  const paid = r?.finds?.includes(dayKey(s)) || hasMower(held?.stage)
  return ' ' + (paid ? messages.lawnDone : messages.lawnOffer)
}

// Before the first delivery the stage proves the mower was found. Preserve
// that payment on completion without adding it to previously paid saves.
function firstFind(s, id) {
  const record = s.daily?.[id]
  if (record) return !!record.firstFind
  return hasMower(id === 'per' ? s.per : s.jobs?.bjorn?.stage)
}
export const firstFindCoins = s => jobPay * (Number(firstFind(s, 'per')) + Number(firstFind(s, 'bjorn')))

export function canTakeMower(s, id) {
  return id === 'per' ? ['idle', 'later', 'search'].includes(s.per)
    : id === 'bjorn' && (!s.jobs.bjorn || s.jobs.bjorn.stage === 'active')
}
export function takeMower(s, id) {
  if (!canTakeMower(s, id)) return false
  const record = s.daily[id]
  if (record && (!record.run || record.run.held)) return false
  putTask(s, id, { stage: 'found', lawn: [] })
  if (!record) return true
  // A restart may need another pickup, but keeps the original payment.
  const today = dayKey(s)
  const finds = record.finds ??= []
  if (finds.includes(today)) return false
  finds.push(today)
  return true
}

export function putTask(s, id, row = completed(id)) {
  if (id === 'per') {
    s.per = row.stage
    s.lawn = row.lawn ?? []
  } else if (id === 'bear') s.bear = row.stage
  else s.jobs[id] = row
}
function progress(id, row) {
  if (!row || row.stage === completed(id).stage) return
  if (id === 'per') {
    if (['search', 'found', 'done', 'mowing', 'finished'].includes(row.stage))
      return { stage: row.stage, lawn: row.stage === 'mowing' ? uniqueIds(row.lawn, cells) : [] }
  } else if (id === 'bear') {
    if (['search', 'carrying'].includes(row.stage)) return { stage: row.stage }
  } else return readJobs({ [id]: row })[id]
}

// The original reward stays earned while the ordinary game state drives a replay.
// Old journeys have no completion date. Zero lets them replay immediately.
export function readDaily(input, s) {
  const daily = {}
  const today = dayKey(s)
  const validDay = n => Number.isInteger(n) && n > 0 && n <= today && n !== dayOffset
  for (const id of dailyIds) {
    const raw = input?.[id], row = live(s, id)
    const first = validDay(raw?.first) ? raw.first : 0
    const days = [...new Set(Array.isArray(raw?.days) ? raw.days : [])]
      .filter(d => validDay(d) && d > first).sort((a, b) => a - b)
    const run = raw?.run
    const ready = row?.stage === completed(id).stage
    if (!ready && !(run && progress(id, row) && (first || raw.first === 0))) continue
    const record = daily[id] = { first, days, stamp: Number.isSafeInteger(raw?.stamp) ? raw.stamp : 0 }
    if (lawnJob(id)) {
      if (raw?.firstFind === true) record.firstFind = true
      if (Array.isArray(raw?.finds))
        record.finds = [...new Set(raw.finds)].filter(d => validDay(d) && d > first).sort((a, b) => a - b)
    }
    if (validDay(run?.day) && run.day > (days.at(-1) ?? first)) {
      const held = progress(id, run.held)
      if (!ready || held) {
        record.run = { day: run.day, level: Math.min(validLevel(run.level), days.length) }
        if (Number.isInteger(run.layout) && run.layout >= 0 && run.layout < 12)
          record.run.layout = run.layout
        else {
          const layout = chooseLayout(s, id, record.run)
          if (layout !== undefined) record.run.layout = layout
        }
        if (held) record.run.held = held
        // An older active or paused save may already have the mower.
        if (lawnJob(id) && !record.finds && hasMower((held ?? row).stage)) record.finds = [run.day]
      }
    }
    if (!record.run || record.run.held) putTask(s, id)
  }
  return daily
}
const validLevel = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
export const repeatCoins = s => Object.values(s.daily ?? {}).reduce((sum, r) =>
  sum + jobPay * (r.days.length + (r.finds?.length ?? 0)), 0)
export function available(s, id) {
  const r = s.daily?.[id]
  return !!r && (!!r.run?.held || (!r.run && (r.days.at(-1) ?? r.first) < dayKey(s)))
}

export function changeRound(s, id, action, now = Date.now()) {
  // Wall time orders edits from different devices, never rewards.
  const r = s.daily?.[id]
  if (!r || !dailyIds.includes(id)) return false
  if (action === 'start' && !r.run && available(s, id)) {
    r.run = { day: dayKey(s), level: r.days.length }
    const layout = chooseLayout(s, id, r.run)
    if (layout !== undefined) r.run.layout = layout
    putTask(s, id, progress(id, { stage: id === 'per' || id === 'bear' ? 'search' : 'active' }))
  } else if (action === 'pause' && r.run && !r.run.held) {
    r.run.held = live(s, id)
    putTask(s, id)
  } else if (action === 'resume' && r.run?.held) {
    putTask(s, id, r.run.held)
    delete r.run.held
  } else if (action === 'abandon' && r.run) {
    delete r.run
    putTask(s, id)
  } else return false
  r.stamp = Math.max(now, r.stamp + 1)
  return true
}

export function complete(s, id, now = Date.now()) {
  const r = s.daily[id], today = dayKey(s)
  if (r) {
    if (!r.run || r.run.held || (r.days.at(-1) ?? r.first) >= today) return false
    r.days.push(today)
    r.stamp = Math.max(now, r.stamp + 1)
    delete r.run
  } else {
    const found = lawnJob(id) && firstFind(s, id)
    s.daily[id] = { first: today, days: [], stamp: now }
    if (found) s.daily[id].firstFind = true
  }
  putTask(s, id)
  return true
}

// A receipt is identified by errand and game day, never by device.
// Keep ordinary progress unions only when both saves play the same round.
export function mergeDaily(a, b, tasks) {
  const daily = {}
  for (const id of dailyIds) {
    const x = a.daily[id], y = b.daily[id]
    if (!x && !y) continue
    const latest = !y || (x && x.stamp >= y.stamp) ? a : b
    const { stamp, run } = latest.daily[id]
    // An undated older copy cannot unlock a second payment on a known first day.
    const first = x?.first && y?.first ? Math.min(x.first, y.first) : x?.first || y?.first || 0
    const days = [...new Set([...(x?.days ?? []), ...(y?.days ?? [])])].sort((i, j) => i - j)
    const record = daily[id] = { first, days, stamp }
    if (x?.firstFind || y?.firstFind) record.firstFind = true
    if (x?.finds || y?.finds)
      record.finds = [...new Set([...(x?.finds ?? []), ...(y?.finds ?? [])])].sort((i, j) => i - j)
    if (run && run.day > (days.at(-1) ?? first)) {
      record.run = run
      if (x?.stamp === y?.stamp && x.run?.day === y.run?.day &&
          x.run?.layout === y.run?.layout && x.run?.level === y.run?.level && !x.run?.held && !y.run?.held) continue
      putTask(tasks, id, live(latest, id))
    } else putTask(tasks, id)
  }
  return { ...tasks, daily }
}
