import { destinations, landing, zone } from './world.js'
import { shops } from './market.js'
import { district } from './journey.js'
import { inventory, totalCoins } from './collection.js'
import { savedNickname } from './rankings.js'
import { validActivityId } from './activity-data.js'
import { peaks, summitTarget } from './landmarks.js'
import { lines, startTarget } from './runs.js'
import { tingTarget } from './frosta.js'
import { kayakTarget } from './kayak/log.js'
import { harbors, portTarget } from './regatta/harbors.js'

export const keys = {
  visits: 'kirkereisen.local.v1',
  bag: 'kirkereisen.samling.v1',
  profile: 'kirkereisen.toppliste.v1',
  activity: 'kirkereisen.statistikk.v1',
  point: 'kirkereisen.sted.v1',
  link: 'kirkereisen.sky.v1',
  previous: 'kirkereisen.forrige.v1',
}
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max
const pair = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => number(v, -2000, 2000))
export function waypoint(pos, view, rotation, focus, travel, trail) {
  const target = focus?.id
    ? { id: focus.id }
    : focus?.town
      ? { shop: shops.indexOf(focus) }
      : focus?.startLine ? { startLine: focus.startLine } : focus
        ? focus.cabin ? { cabin: true } : focus.peak ? { peak: focus.peak } : { pin: [focus.x, focus.z] }
        : null
  return {
    pos: travel ? landing(travel.from) : [...pos],
    view,
    rotation,
    target,
    trail: trail?.index?.() ?? 0,
  }
}
export function resume(p, free, home = null) {
  if (!pair(p?.pos) || zone(...p.pos) === 4 || !number(p.rotation, -1e7, 1e7)) return null
  const v = p.view
  if (!number(v?.yaw, -1e7, 1e7) || !number(v?.tilt, -0.11, 1.07) || !number(v?.distance, 3.6, 8.6))
    return null
  let [x, z] = p.pos
  // A moved tree or post after an update must never lock the player in place.
  if (!free(x, z)) {
    let replacement
    for (let r = 0.5; r <= 8 && !replacement; r += 0.5)
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12,
          u = x + r * Math.sin(a),
          w = z + r * Math.cos(a)
        if (free(u, w)) {
          replacement = [u, w]
          break
        }
      }
    if (!replacement) return null
    ;[x, z] = replacement
  }
  const { id, shop, pin } = p.target ?? {}
  const port = pair(pin) && harbors.find(p => p.x === pin[0] && p.z === pin[1])
  const peak = peaks.find((s) => s.id === p.target?.peak)
  const line = lines.find((s) => s.name === p.target?.startLine)
  const focus =
    (line ? startTarget(line) : null) ??
    (pair(pin) && pin[0] === tingTarget.x && pin[1] === tingTarget.z ? tingTarget : null) ??
    (pair(pin) && pin[0] === kayakTarget.x && pin[1] === kayakTarget.z ? kayakTarget : null) ??
    (port ? portTarget(port) : null) ??
    (peak ? summitTarget(peak) : null) ??
    (p.target?.cabin === true ? home : null) ??
    destinations.find((s) => s.id === id) ??
    (Number.isInteger(shop) ? shops[shop] : null) ??
    (pair(pin) ? { custom: true, name: 'Kartpunkt', radius: 1.5, x: pin[0], z: pin[1] } : null)
  return {
    pos: [x, z],
    daytime: p.daytime,
    focus,
    rotation: p.rotation,
    view: { ...v, overhead: v.overhead === true },
    trail: p.trail,
  }
}
export function locationName(p) {
  if (!pair(p?.pos)) return 'Ukjent sted'
  const [x, z] = p.pos
  const dist = (s) => Math.hypot(x - s.x, z - s.z)
  const nearest = destinations.reduce((a, b) => (dist(a) < dist(b) ? a : b))
  return dist(nearest) < 13 ? nearest.name : district(p.pos) || 'Nær ' + nearest.name
}
export function traveler(profile) {
  if (!profile) return null
  const { nick, player, key, paused } = profile
  if (
    typeof nick !== 'string' ||
    !savedNickname(nick) ||
    typeof player !== 'string' ||
    player.length !== 88 ||
    typeof key !== 'string' ||
    key.length > 512 ||
    key.length < 80
  )
    throw Error('invalid')
  return { nick, player, key, paused: !!paused }
}
export function unbox(value) {
  if (
    value?.version !== 1 ||
    !Array.isArray(value.visits) ||
    !Array.isArray(value.bag?.coins) ||
    !Array.isArray(value.bag?.sheep) ||
    !resume(value.point, () => true)
  )
    throw Error('invalid')
  const visits = destinations.filter((s) => value.visits.includes(s.id)).map((s) => s.id)
  const bag = inventory(value.bag)
  if (bag.bridges.length > 3000 || bag.bridges.some((p) => p.some((v) => Math.abs(v) > 2000)))
    throw Error('invalid')
  return { version: 1, point: value.point, bag, visits, profile: traveler(value.profile),
    ...(validActivityId(value.activityId) ? { activityId: value.activityId } : {}) }
}
export function summary(value, withCoins = true) {
  const churches = destinations.filter((s) => !s.poi && value.visits.includes(s.id)).length
  const count = (n, single, plural) => n + ' ' + (n === 1 ? single : plural)
  return [
    count(churches, 'kirke', 'kirker'),
    ...(withCoins ? [count(totalCoins(value.bag), 'mynt', 'mynter')] : []),
    count(value.bag.sheep.length + Number(value.bag.diamond), 'sau', 'sauer'),
  ].join('  ·  ')
}
// Restore only after the player has confirmed a preview. Roll back partial
// writes if quota is exhausted. The previous game is still available locally.
export function install(save, link, previous) {
  const entries = [
    [keys.previous, previous],
    [keys.visits, save.visits],
    [keys.bag, save.bag],
    [keys.profile, save.profile],
    [keys.activity, save.activityId ?? null],
    [keys.point, save.point],
    [keys.link, link],
  ]
  const before = entries.map(([k]) => [k, localStorage.getItem(k)])
  let count = 0
  try {
    for (const [k, v] of entries) {
      localStorage.setItem(k, JSON.stringify(v))
      count++
    }
  } catch {
    for (const [k, v] of before.slice(0, count).reverse()) {
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
    }
    throw Error('storage')
  }
}
