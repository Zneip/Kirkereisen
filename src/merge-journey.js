import { inside, spent, readCabin, packed } from './home-data.js'
import { unbox } from './checkpoint.js'
import { mergeDaily } from './daily.js'
import { inventory } from './collection.js'
import { flightLog } from './flight/log.js'
import { bestRuns } from './runs.js'
import { kayakLog } from './kayak/log.js'
import { bestRegatta } from './regatta/log.js'
import { quote } from './market.js'

const union = (a = [], b = []) => [...new Set([...a, ...b])]
const furthest = (steps, a, b) => steps.indexOf(a) >= steps.indexOf(b) ? a : b
const donated = (s) => s.gifts.reduce((sum, gift) => sum + gift.amount, 0)

function combinedJobs(left, right) {
  const result = {}
  for (const id of union(Object.keys(left), Object.keys(right))) {
    const a = left[id], b = right[id]
    if (!a || !b) {
      result[id] = a ?? b
      continue
    }
    const stage = furthest(['active', 'found', 'mowing', 'finished', 'paid'], a.stage, b.stage)
    const row = result[id] = { stage }
    if (id === 'dagpetter' && stage === 'active')
      row.emptied = Math.max(a.emptied, b.emptied)
    // Wheels can be moved or removed. Keep one whole assembly, never
    // combine two arrangements into a third that neither player made.
    if (stage === 'active' && (a.drive || b.drive)) {
      row.drive = (a.drive?.stamp ?? -1) >= (b.drive?.stamp ?? -1) ? a.drive : b.drive
      continue
    }
    if (a.pose || b.pose) {
      const progress = r => (r.worked?.length ?? 0) * 3 + (r.load?.length ?? 0)
      row.pose = (progress(b) > progress(a) ? b.pose : a.pose) ?? b.pose ?? a.pose
    }
    // readJobs discards intermediate progress for paid tasks.
    for (const key of ['found', 'fixed', 'cleaned', 'lawn', 'worked', 'load'])
      if (a[key] || b[key]) row[key] = union(a[key], b[key])
  }
  return result
}

function combinedGold(a, b) {
  const gold = {}, ore = []
  const unsoldA = new Set(a.ore), unsoldB = new Set(b.ore)
  for (const id of union(Object.keys(a.gold), Object.keys(b.gold))) {
    // One rock can roll different values on two devices. A completed sale
    // takes precedence over an unsold find, even if the latter rolled higher.
    const sold = Math.max(unsoldA.has(id) ? 0 : a.gold[id] ?? 0, unsoldB.has(id) ? 0 : b.gold[id] ?? 0)
    gold[id] = sold || Math.max(a.gold[id] ?? 0, b.gold[id] ?? 0)
    if (!sold) ore.push(id)
  }
  return { gold, ore }
}

function combinedFish(a, b) {
  const fish = {}
  for (const id of Object.keys(a.fish)) {
    const x = a.fish[id], y = b.fish[id]
    fish[id] = {
      count: Math.max(x.count, y.count),
      length: Math.max(x.length, y.length),
      weight: Math.max(x.weight, y.weight),
    }
  }
  // Sales have no transaction IDs. Keep the basket with its sales ledger
  // so a previous catch cannot be sold twice after a transfer.
  const paid = (s) => (s.daily.stian ? 5 * (s.daily.stian.days.length + 1) : 0)
    + (s.daily.pilgrim ? s.daily.pilgrim.days.length + 1 : 0)
    + Number((s.daily.pilgrim?.run?.held ?? s.jobs.pilgrim)?.stage === 'finished')
  const prior = a.soldGrams !== b.soldGrams ? a.soldGrams > b.soldGrams
    : paid(a) !== paid(b) ? paid(a) > paid(b) : quote(a).grams >= quote(b).grams
  const { basket, soldGrams } = prior ? a : b
  return { fish, basket, soldGrams }
}

function combinedForest(a, b) {
  const cut = union(a.cut, b.cut)
  const x = a.grove, y = b.grove
  // Reserve the newest home once, even when both offline branches spent the same logs.
  const newest = (b.cabin?.moves ?? -1) > (a.cabin?.moves ?? -1) ? b.cabin : a.cabin
  const older = newest === a.cabin ? b.cabin : a.cabin
  const harvested = Math.max(x.harvested, y.harvested)
  // Retain the active yard. Independent purchases arrive packed so they
  // cannot overlap another structure or appear at the previous address.
  const cabin = newest && readCabin({
    ...newest, sailing: newest === a.cabin && !!newest.sailing,
    extras: { ...packed(older || {}).extras, ...newest.extras },
  }, cut.length + harvested)
  const available = cut.length + harvested - spent(cabin)
  const sold = Math.min(Math.max(x.sold, y.sold), available)
  const plots = []
  const seen = new Set()
  for (const branch of [x, y]) {
    // An older generation can still contain trees already harvested.
    if (branch.harvested !== harvested) continue
    for (const plot of branch.plots) {
      const key = plot[0] + ',' + plot[1]
      if (seen.has(key) || plots.length >= sold - harvested || inside(cabin, plot[0], plot[1], 2)) continue
      seen.add(key)
      plots.push(plot)
    }
  }
  const bridges = []
  const built = new Set()
  for (const span of [...a.bridges, ...b.bridges]) {
    const key = [span.slice(0, 2).join(','), span.slice(2).join(',')].sort().join('/')
    if (built.has(key) || 3 * (bridges.length + 1) > available - sold) continue
    built.add(key)
    bridges.push(span)
  }
  return { cut, bridges, campLogs: Math.max(a.campLogs, b.campLogs), grove: { sold, harvested, plots }, cabin }
}

// Merge the underlying discoveries, never the two totals shown in the HUD.
// Keep the local position and camera. Always work on normalized copies.
export function mergeJourneys(local, cloud) {
  const here = unbox(local), there = unbox(cloud)
  const a = here.bag, b = there.bag
  const gameDay = Math.max(a.gameDay, b.gameDay)
  const bag = inventory({
    coins: union(a.coins, b.coins),
    masterSeen: a.masterSeen || b.masterSeen,
    presents: union(a.presents, b.presents),
    sheep: union(a.sheep, b.sheep),
    diamond: a.diamond || b.diamond,
    summits: union(a.summits, b.summits),
    runs: bestRuns(a.runs, b.runs),
    ...kayakLog(a, b),
    regatta: bestRegatta(a.regatta, b.regatta),
    regattaManual: bestRegatta(a.regattaManual, b.regattaManual),
    harbors: union(a.harbors, b.harbors),
    flight: flightLog(gameDay, a.flight, b.flight),
    pilgrims: {
      safe: union(a.pilgrims.safe, b.pilgrims.safe),
      following: union(a.pilgrims.following, b.pilgrims.following),
    },
    // Each summit carries only its earliest recorded visit, even after repeated merges.
    summitDates: Object.fromEntries(union(a.summits, b.summits).map((id) =>
      [id, Math.min(a.summitDates[id] ?? Infinity, b.summitDates[id] ?? Infinity)])),
    borge: a.borge || b.borge,
    goldIntro: a.goldIntro || b.goldIntro,
    ...mergeDaily(a, b, {
      gameDay,
      bear: furthest(['waiting', 'search', 'carrying', 'fed'], a.bear, b.bear),
      per: furthest(['idle', 'later', 'search', 'found', 'done', 'mowing', 'finished', 'paid'], a.per, b.per),
      lawn: union(a.lawn, b.lawn),
      jobs: combinedJobs(a.jobs, b.jobs),
    }),
    gifts: donated(a) >= donated(b) ? a.gifts : b.gifts,
    ...combinedGold(a, b),
    ...combinedFish(a, b),
    ...combinedForest(a, b),
  })
  const profile = here.profile ?? there.profile
  if (profile && there.profile?.player === profile.player) profile.paused ||= there.profile.paused
  const activityId = there.activityId ?? here.activityId
  // Keep the sky with its day counter. An older local night must not
  // trigger a second morning just after merging a newer day from the cloud.
  const point = b.gameDay > a.gameDay ? { ...here.point, daytime: there.point.daytime } : here.point
  return unbox({ ...here, point, visits: union(here.visits, there.visits), bag, profile, activityId })
}
