import { sites } from './world.js'

// One Christmas only. Both midnights are Norwegian winter time, independent
// of the phone's time zone. Keep the IDs after January for old saves.
const start = Date.parse('2026-12-01T00:00:00+01:00')
const end = Date.parse('2027-01-01T00:00:00+01:00')
export const christmasOpen = (now = Date.now()) => now >= start && now < end
export const presentCoins = 10

// Relative to each church. The last number points the parcel out from under
// the lower boughs towards the approach, in twelfths of a turn from +Z.
const locations = {
  levanger: [7.56, 6.50, 9],
  kapell: [3.38, -6.37, 8],
  ytteroy: [6.35, 3.75, 10],
  alstadhaug: [2.83, 7.03, 10.5],
  ekne: [3.02, 4.64, 10.5],
  asen: [-6.2, 4.34, 2],
  frosta: [-2.35, 6.21, 2],
  markabygd: [-5.44, 4.66, 2],
  okkenhaug: [-6, 4.27, 2],
  vinne: [5.8, 4.84, 10],
  stiklestad: [4.4, 6.13, 9.5],
  vuku: [-4.92, 4.06, 2],
  vera: [2.81, 5.37, 9.5],
  verdalsora: [-2.98, 6.95, 2],
  logtun: [4.48, 5.55, 10],
}
export const churchTrees = sites.filter(s => locations[s.id]).map(({ id, x, z }) => {
  const [dx, dz, turn] = locations[id]
  const angle = turn * Math.PI / 6
  const tree = [x + dx, z + dz]
  const gift = [tree[0] + 1.24 * Math.sin(angle), tree[1] + 1.24 * Math.cos(angle)]
  return { id, tree, gift, angle }
})

export function readPresents(raw) {
  return Array.isArray(raw) ? Object.keys(locations).filter(id => raw.includes(id)) : []
}

export function openPresent(s, id, now) {
  if (!christmasOpen(now) || !Object.hasOwn(locations, id) || s.presents.includes(id)) return false
  s.presents.push(id)
  return true
}
