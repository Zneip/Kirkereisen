import { boards } from './drive-boards.js'
import { solutions } from './drivetrain.js'

export function mechanism(id, round = 0, plan) {
  const list = boards[id]
  const index = round < list.length ? round : 5 + (round - 5) % (list.length - 5)
  const [points,fixed,parts,targets] = list[index]
  const paper = id === 'kaare'
  // Each subsequent circuit of the expert boards reflects the layout,
  // including the output positions.
  const flip = round >= 5 && Math.floor((round - 5) / (list.length - 5)) % 2 === 1
  const m = {
    paper, level: Math.min(index + 1, 6), round,
    points: flip ? points.map(([x,y]) => [x,300-y]) : points,
    fixed, parts, targets, governor: paper || index >= 3,
  }
  if (plan) {
    m.points = m.points.slice(0,fixed.length).concat(plan.pins.map(([,x,y])=>[x,y]))
    m.parts = plan.parts.map(i=>parts[i])
  }
  return m
}

// Each normal or reflected board has its own stable slot in the daily cycle.
export function boardIndex(id, round) {
  const cycle = (boards[id].length - 5) * 2
  return round < 5 ? round : 5 + (round - 5) % cycle
}

export function validBoard(id, index) {
  return (id === 'selmar' || id === 'kaare') && Number.isInteger(index) &&
    index >= 0 && boardIndex(id, index) === index
}

// Keep the original pin and tray indices so an edit cannot change the identity
// of a wheel in a saved assembly, even when two wheels have the same radius.
export function originalPlan(id, round) {
  const {points, fixed, parts} = mechanism(id, round)
  return {
    pins: points.map(([x,y], i) => [i,x,y]).slice(fixed.length),
    parts: parts.map((_, i) => i),
  }
}

export function validPlan(id, round, plan) {
  if (!Array.isArray(plan?.pins) || !Array.isArray(plan.parts)) return false
  const {points, fixed, parts, paper} = mechanism(id, round)
  if (plan.pins.length > points.length - fixed.length || plan.parts.length > parts.length) return false
  const used = points.slice(0, fixed.length)
  let last = fixed.length - 1
  for (const pin of plan.pins) {
    if (!Array.isArray(pin) || pin.length !== 3 || !pin.every(Number.isInteger)) return false
    const [i,x,y] = pin
    if (i <= last || i >= points.length || x < 65 || x > (paper ? 662 : 724) || y < 52 || y > 248) return false
    if (used.some(([a,b]) => Math.hypot(x-a,y-b) < 70)) return false
    used.push([x,y])
    last = i
  }
  return plan.parts.every((i,n) => Number.isInteger(i) && i >= 0 && i < parts.length && (!n || i > plan.parts[n-1]))
}

export function inspectPlan(id, round, plan) {
  if (!validPlan(id, round, plan)) return {error:'Plasser akslingene med litt mer avstand.'}
  let results
  try {
    results = solutions(mechanism(id, round, plan), 2, null, 50000)
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return {error:'For mange muligheter. Spre akslingene litt mer.'}
  }
  if (!results.length) return {error:'Ingen løsning. Flytt en aksling eller angre.'}
  if (results.length > 1) return {error:'Flere løsninger. Fjern en del eller flytt en aksling.'}
  return {solution:results[0]}
}
