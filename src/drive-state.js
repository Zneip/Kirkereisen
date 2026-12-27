import { boards } from './drive-boards.js'
import { mountError, solutions } from './drivetrain.js'

export function mechanism(id, round = 0) {
  const list = boards[id]
  const index = round < list.length ? round : 5 + (round - 5) % (list.length - 5)
  const [points,fixed,parts,targets] = list[index]
  const paper = id === 'kaare'
  // Each subsequent circuit of the expert boards reflects the layout,
  // including the output positions.
  const flip = round >= 5 && Math.floor((round - 5) / (list.length - 5)) % 2 === 1
  return {
    paper, level: Math.min(index + 1, 6), round,
    points: flip ? points.map(([x,y]) => [x,300-y]) : points,
    fixed, parts, targets, governor: paper || index >= 3,
  }
}

export function readDrive(id, data) {
  if (!Number.isSafeInteger(data?.round) || data.round < 0 || !Array.isArray(data.layout)) return
  const m = mechanism(id, data.round), layout = []
  const rows = data.layout.slice(0,m.parts.length)
    .filter(p => Array.isArray(p) && [2,3].includes(p.length) && p.every(Number.isInteger))
    .sort((a,b) => a.length - b.length)
  for (const p of rows) {
    if (p.length !== (m.parts[p[0]] > 0 ? 2 : 3) || mountError(m, layout, p)) continue
    layout.push(p.slice())
  }
  return {
    round: data.round, layout,
    misses: [1,2,3].includes(data.misses) ? data.misses : 0,
    stamp: Number.isSafeInteger(data.stamp) && data.stamp >= 0 ? data.stamp : 0,
  }
}

export function openDrive(id, row, run) {
  const round = run ? run.level + 1 : 0
  const m = mechanism(id, round)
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
    row.drive = { round, layout, misses: 0, stamp: 0 }
    delete row.fixed
  }
  return m
}
