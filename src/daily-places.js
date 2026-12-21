import layouts from './daily-spots.json' with { type: 'json' }
import { inside } from './home-data.js'
import { pilgrims } from './pilgrims.js'

// Each row is a complete, reachable set of locations in the game terrain.
// Two variants per tier. After tier four, rotate the three outer tiers.
function margin(id) {
  return id === 'per' || id === 'bjorn' ? 4.5 : id === 'ole' ? 2.2 : 1.5
}
export function chooseLayout(s, id, run) {
  const rows = layouts[id]
  if (!rows) return
  const tier = run.level < 3 ? run.level : 3 + run.level % 3
  const index = tier * 2 + run.day % 2
  const pad = margin(id)
  for (let i = 0; i < rows.length; i++) {
    const key = (index + i) % rows.length
    if (!rows[key].some(([x, z]) => inside(s.cabin, x, z, pad) ||
      s.grove?.plots.some(([a,b]) => Math.hypot(x-a,z-b) < pad))) return key
  }
  return index
}

// Reserve only current and paused rounds so the rest of the forest stays available.
export function reservedForJob(s, overlaps) {
  if (pilgrims.some(({ at }, i) => !s.pilgrims?.safe.includes(i) && overlaps(...at, 1.6))) return true
  return Object.keys(layouts).some(id => {
    const run = s.daily?.[id]?.run
    return run && layouts[id][run.layout]?.some(([x,z]) => overlaps(x,z,margin(id)))
  })
}

export function spots(s, id) {
  const run = s.daily?.[id]?.run
  if (run && !run.held) return layouts[id]?.[run.layout]
}

const directions = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest']
export function bearing(from, to) {
  const a = Math.atan2(to[0] - from[0], from[1] - to[1])
  return directions[(Math.round(a * 4 / Math.PI) + 8) % 8]
}

const variants = new WeakMap()
export function currentJob(s, j) {
  const items = spots(s, j.id)
  if (!items) return j
  if (!variants.has(items)) {
    const job = { ...j }
    if (j.items) job.items = items
    if (j.clues) job.clues = items.map(p => 'Se mot ' + bearing(j.at, p) + ' fra Peter')
    if (j.id === 'ole') job.message = 'Alle tre robotklipperne er på tur igjen! Følg lyden av pip rundt kirka.'
    if (j.id === 'bjorn') {
      job.hint = 'Lytt etter motoren mot ' + bearing(j.at, items[0])
      job.message = job.hint + '. Kjør rett til plenen øst for kirka.'
    }
    if (j.id === 'dagpetter') job.hint = 'Let langs bredden mot ' + bearing(j.at, items[0])
    variants.set(items, job)
  }
  return variants.get(items)
}
