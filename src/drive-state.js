import { mountError, solutions } from './drivetrain.js'
import { mechanism, originalPlan, validPlan } from './drive-plans.js'
export { mechanism }

export function readDrive(id, data) {
  if (!Number.isSafeInteger(data?.round) || data.round < 0 || !Array.isArray(data.layout)) return
  const plan = validPlan(id, data.round, data.plan) ? {pins:data.plan.pins, parts:data.plan.parts} : null
  const m = mechanism(id, data.round, plan), layout = []
  const rows = data.layout.slice(0,m.parts.length)
    .filter(p => Array.isArray(p) && [2,3].includes(p.length) && p.every(Number.isInteger))
    .sort((a,b) => a.length - b.length)
  for (const p of rows) {
    if (p.length !== (m.parts[p[0]] > 0 ? 2 : 3) || mountError(m, layout, p)) continue
    layout.push(p.slice())
  }
  return {
    round: data.round, layout,
    ...(plan && {plan}),
    misses: [1,2,3].includes(data.misses) ? data.misses : 0,
    stamp: Number.isSafeInteger(data.stamp) && data.stamp >= 0 ? data.stamp : 0,
  }
}

// Only re-index surviving parts and shafts, never merge two different layouts.
function remap(id, state, plan) {
  const fixed = mechanism(id, state.round).fixed.length
  const old = state.plan ?? originalPlan(id, state.round)
  const next = plan ?? originalPlan(id, state.round)
  const pin = a => {
    if (a < fixed) return a
    const j = next.pins.findIndex(p=>p[0]===old.pins[a-fixed]?.[0])
    return j < 0 ? -1 : j+fixed
  }
  const layout = state.layout.map(([i,...pins])=>[next.parts.indexOf(old.parts[i]),...pins.map(pin)])
  return readDrive(id, {...state, plan, layout:layout.filter(p=>!p.includes(-1))})
}

export function openDrive(id, row, run, plan) {
  const round = run ? run.level + 1 : 0
  const previous = row.drive?.round === round ? row.drive.plan : null
  if (plan === undefined) plan = previous
  const m = mechanism(id, round, plan)
  if (row.drive?.round !== round) {
    const layout = []
    // Translate progress from the old matching game once. A complete old
    // assembly still needs a test run, and pays through the regular receipt.
    if (row.fixed?.length) {
      const answer = solutions(m,1)[0]
      const oldCount = id === 'kaare' ? 7 : 5
      const n = Math.ceil(answer.length * row.fixed.length / oldCount)
      layout.push(...answer.sort((a,b) => a.length-b.length).slice(0,n))
    }
    row.drive = { round, layout, misses: 0, stamp: 0, ...(plan && {plan}) }
    delete row.fixed
  } else if (JSON.stringify(plan ?? null) !== JSON.stringify(previous ?? null)) {
    row.drive = remap(id, row.drive, plan)
  }
  return m
}
