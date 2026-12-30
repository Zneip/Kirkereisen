import { farms } from './farms.js'
import localJobs from './oppdrag.json' with { type: 'json' }
import { cells, mownPercent } from './lawn.js'
import { pilgrim } from './sul.js'
import { wood } from './timber.js'
import { readDrive } from './drive-state.js'
import { quote } from './market.js'

// Leave the church approach clear and keep each conversation outside the visit radius.
export const talkRange = 3.08
export const buckets = 5
export const jobs = [
  ...localJobs,
  {
    id: 'pilgrim',
    name: 'Einar',
    model: 'Pilgrim',
    role: 'Pilegrim',
    place: 'Olskjelda i Sul',
    at: pilgrim,
    kind: 'camp',
    ask: 'En frossen pilegrim',
    message: 'Åh, så godt å se et menneske! Jeg har gått helt fra Sverige, og nå fryser jeg så jeg skjelver. Jeg har heller ikke spist siden i går. Kan du hjelpe meg med et bål og en grillet fisk?',
    hint: 'Bruk tre vedkubber på bålplassen',
    thanks: 'Nå er jeg både mett og varm! Takk for maten. Nå kan jeg gå videre mot Stiklestad.',
  },
  ...farms,
]
export const buyer = {
  id: 'persteinar',
  name: 'Per Steinar',
  role: 'Byggleder',
  model: 'PerSteinar',
  place: 'Stiklestad Nasjonale Kultursenter',
  at: [320, -129.5],
  kind: 'timber',
}
export const residents = [...jobs, buyer]
// Keep the portrait sheet independent of quest order. Cell 12 holds the Vuku key.
const portraits = ['Ole', 'Henning', 'Selmar', 'Gudrun', 'Bob', 'Kaare', 'Bjorn', 'Stian',
  'Anne', 'Peter', 'Sunniva', 'PerSteinar', 'VukuKey', 'DagPetter', 'Pilgrim', 'Sabine']
export function portraitPosition(model) {
  const index = portraits.indexOf(model)
  const offset = (cell, count) => (((cell + 0.5) * 320 - 85.5) / (count * 320 - 171)) * 100 + '%'
  return offset(index % 4, 4) + ' ' + offset(Math.floor(index / 4), 4)
}
export const jobById = Object.fromEntries(jobs.map((j) => [j.id, j]))
export const jobPay = 20
export const vehicleAt = [-335.5, 377.6]
export const secondMower = [239, 36.5]
export const secondParking = [193, 61.6]
export const jobCoins = (s) =>
  jobs.reduce((n, j) => n + (s.daily?.[j.id] || s.jobs?.[j.id]?.stage === 'paid' ? jobPay : 0), 0)
export const uniqueIds = (v, max) =>
  [...new Set(Array.isArray(v) ? v : [])].filter((i) => Number.isInteger(i) && i >= 0 && i < max)
export function readJobs(input) {
  const result = {}
  for (const j of jobs) {
    const row = input?.[j.id],
      stage = row?.stage
    if (stage === 'paid') {
      result[j.id] = { stage }
      continue
    }
    if (j.kind === 'tractor') {
      if (stage === 'active') {
        const worked = uniqueIds(row.worked, j.total)
        const state = result[j.id] = { stage, worked }
        const pose = row.pose
        if (Array.isArray(pose) && pose.length === 3 && pose.every(Number.isFinite) &&
            Math.abs(pose[0]) <= 18.65 && Math.abs(pose[1]) <= 9.75) state.pose = [...pose]
        if (j.id === 'rundball')
          state.load = uniqueIds(row.load, j.total).filter(i => !worked.includes(i)).slice(0, 2)
      }
      continue
    }
    if (j.kind === 'camp') {
      if (['active', 'found', 'finished'].includes(stage)) result[j.id] = { stage }
      continue
    }
    if (j.kind === 'row') {
      if (stage === 'active') {
        const n = row.emptied
        result[j.id] = { stage, emptied: Number.isInteger(n) && n >= 0 && n < buckets ? n : 0 }
      } else if (stage === 'found' || stage === 'finished') result[j.id] = { stage }
      continue
    }
    if (stage !== 'active' && !(j.kind === 'mow' && ['found', 'mowing', 'finished'].includes(stage)))
      continue
    const state = (result[j.id] = { stage })
    if (j.kind === 'mow') state.lawn = stage === 'mowing' ? uniqueIds(row.lawn, cells) : []
    if (j.kind === 'find') state.found = uniqueIds(row.found, j.items.length)
    if (j.kind === 'repair') {
      const drive = readDrive(j.id, row.drive)
      if (drive) state.drive = drive
      else state.fixed = uniqueIds(row.fixed, j.id === 'kaare' ? 7 : 5)
    }
    if (j.kind === 'wash') state.cleaned = uniqueIds(row.cleaned, 4096)
  }
  return result
}
export function deliverFish(s, amount = 5) {
  if (quote(s).count < amount) return false
  // Keep the heaviest species for the player. The basket stores weight per species.
  const byAverage = Object.entries(s.basket).sort(
    ([, a], [, b]) => a.grams / a.count - b.grams / b.count,
  )
  let needed = amount
  for (const [key, row] of byAverage) {
    const n = Math.min(row.count, needed)
    if (n === row.count) delete s.basket[key]
    else {
      row.grams -= Math.round((row.grams * n) / row.count)
      row.count -= n
    }
    needed -= n
    if (!needed) break
  }
  return true
}
export function jobStatus(s, j) {
  const t = s.jobs?.[j.id]
  if (!t) return j.hint
  if (t.stage === 'paid') return '✓ Fullført · ' + jobPay + ' mynter' +
    (j.kind === 'row' ? ' · Du kan låne båten' : '')
  if (j.kind === 'tractor') return j.hint + ' · ' +
    (t.load ? t.worked.length + ' / ' + j.total + ' levert' : Math.floor(100*t.worked.length/j.total) + ' %')
  if (j.kind === 'camp') {
    if (t.stage === 'finished') return 'Server fisken til Einar'
    if (t.stage === 'found') return quote(s).count ? 'Grill en fisk på bålet' : 'Fisk i Inna ved Sul'
    return wood(s) >= 3 ? 'Tenn bålet ved Einar' : 'Hogg ved · ' + wood(s) + ' / 3'
  }
  if (j.kind === 'row') {
    if (t.stage === 'finished') return 'Hent lønn hos Dag Petter'
    if (t.stage === 'found') return 'Ro båten tilbake til hytta'
    return t.emptied ? 'Øs ut vannet · ' + t.emptied + ' / ' + buckets + ' bøtter' : j.hint
  }
  if (j.clues && t.found.length < j.items.length) {
    const missing = j.clues.findIndex((_, i) => !t.found.includes(i))
    return t.found.length + ' / ' + j.items.length + ' · ' + j.labels[missing] + ' · ' + j.clues[missing]
  }
  if (j.kind === 'find')
    return t.found.length === j.items.length
      ? 'Tilbake til ' + j.name
      : t.found.length + ' / ' + j.items.length + ' · ' + j.hint
  if (j.kind === 'fish') return Math.min(quote(s).count, 5) + ' / 5 fisk i kurven'
  if (t.stage === 'found') return 'Kjør rett til plenen øst for kirka'
  if (t.stage === 'mowing') return mownPercent(t.lawn.length) + ' % klippet øst for kirka'
  if (t.stage === 'finished') return 'Hent lønn hos Bjørn'
  if (j.kind === 'repair' && t.drive) return j.hint + ' · Nivå ' + Math.min(6, t.drive.round + 1)
  return j.hint
}
