import { sites } from './world.js'
import { spring } from './sul.js'

function church(id, gate) {
  const { x, buildingZ, name } = sites.find(s => s.id === id)
  return { name, point: [x, buildingZ + gate], door: [x, buildingZ + 2.55], radius: 2.65 }
}
const logtun = church('logtun', 5.61)
const stiklestad = church('stiklestad', 5.41)
const sul = { name: 'Olskjelda i Sul', point: spring, radius: 4 }

// Indices are permanent save IDs. These travellers are separate from Einar's daily camp.
export const pilgrims = [
  { name: 'Ingrid', at: [354, 261], goal: logtun, dye: 0xb33e33, face: 0 },
  { name: 'Tor', at: [518, 180], goal: stiklestad, dye: 0x26768a, face: 1 },
  { name: 'Liv', at: [597, 280], goal: sul, dye: 0x885690, face: 2, rest: [873.3, 268.5] },
  { name: 'Jon', at: [668, 195], goal: stiklestad, dye: 0xc57425, face: 2 },
  { name: 'Sigrid', at: [817, 114], goal: logtun, dye: 0x307151, face: 0 },
  { name: 'Eirik', at: [989, 147], goal: sul, dye: 0x4365ae, face: 1, rest: [875.3, 269] },
  { name: 'Ragnhild', at: [1161, 122], goal: stiklestad, dye: 0x982c54, face: 2 },
  { name: 'Olav', at: [717, 294], goal: logtun, dye: 0x835436, face: 1 },
  { name: 'Astrid', at: [1019, 358], goal: sul, dye: 0x267f79, face: 0, rest: [877.2, 268.5] },
]

export function readPilgrims(raw) {
  const valid = ids => Array.isArray(ids)
    ? [...new Set(ids.filter(id => Number.isInteger(id) && id >= 0 && id < pilgrims.length))]
    : []
  const safe = valid(raw?.safe)
  return { safe, following: valid(raw?.following).filter(id => !safe.includes(id)) }
}

export const reward = count => 25 + 5 * count
const earnings = n => n * (reward(0) + reward(n - 1)) / 2
export const pilgrimCoins = s => earnings(s.pilgrims?.safe.length ?? 0)

export function pilgrimTarget(goal) {
  const [x, z] = goal.point
  return { custom: true, name: goal.name, x, z, radius: goal.radius }
}

// Keep ordinary map selections usable while walking with the group. Saved pins
// lose their label on import, so recognize the exact destination coordinates.
export function restoreTarget({ following }, focus) {
  if (!focus?.custom) return focus
  for (const id of following) {
    const { goal } = pilgrims[id]
    if (focus.x === goal.point[0] && focus.z === goal.point[1]) return pilgrimTarget(goal)
  }
  return focus
}

export function guiding({ following }, focus) {
  for (const id of following) {
    const { name, goal } = pilgrims[id]
    if (focus && (focus.x !== goal.point[0] || focus.z !== goal.point[1])) continue
    return { title: following.length === 1 ? 'Vis ' + name + ' veien' :
      following.length + ' i følget', label: goal.name, point: goal.point }
  }
}

export function partyPanel(ui, { safe, following }) {
  const panel = ui.$('pilgrimParty')
  const info = document.createElement('div')
  const title = document.createElement('b')
  title.textContent = 'Pilegrimene · ' + safe.length + ' av ' + pilgrims.length + ' framme'
  const hint = document.createElement('small')
  hint.textContent = safe.length === pilgrims.length
    ? 'Hele følget er trygt framme! Du fikk ' + earnings(safe.length) + ' mynter.'
    : (safe.length + following.length < pilgrims.length
      ? 'Let i fjellene sør for Vuku og Vera, på begge sider av veien til Sul. '
      : 'Alle er funnet! ') + 'Neste pilegrim gir ' + reward(safe.length) + ' mynter.'
  hint.textContent = 'Engangsoppdrag · ' + hint.textContent
  info.append(title)
  info.append(hint)
  const routes = document.createElement('div')
  routes.className = 'dailyActions'
  for (const goal of new Set(following.map(id => pilgrims[id].goal))) {
    const group = following.filter(id => pilgrims[id].goal === goal)
    const button = document.createElement('button')
    button.className = 'green'
    button.textContent = 'Vis vei til ' + goal.name + ' (' + group.length + ')'
    button.onclick = () => {
      ui.$('satchel').close()
      ui.navigate(pilgrimTarget(goal))
    }
    routes.append(button)
  }
  panel.replaceChildren(info, routes)
}
