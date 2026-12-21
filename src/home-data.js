export const buildPrice = 10,
  movePrice = 5
export const styles = ['Fjellstua', 'Seterbua', 'Skogshytta']
// true means purchased. Freestanding structures keep [x, z, turn] when placed.
// A move packs those structures for free placement on the new lot.
export const furnishings = {
  terrace: { name: 'Større terrasse', price: 5 },
  fire: { name: 'Bålplass', price: 5, radius: 1.65 },
  shed: { name: 'Vedbod', price: 8, radius: 1.7 },
  annex: { name: 'Anneks', price: 10, radius: 2.55 },
  pier: { name: 'Brygge', price: 10, radius: 1.2 },
  boat: { name: 'Robåt', price: 10 },
}
export const additions = Object.keys(furnishings)
export const plotRadius = key => key === 'pier' ? 27 : 16
export const spent = (c) =>
  c
    ? buildPrice +
      movePrice * c.moves +
      additions.reduce((n, k) => n + (c.extras?.[k] ? furnishings[k].price : 0), 0)
    : 0

export function unpack(c, key) {
  const p = c?.extras?.[key]
  return Array.isArray(p) ? { x: p[0], z: p[1], turn: p[2] } : null
}
export function packed(c) {
  return c.extras ? { extras: Object.fromEntries(Object.keys(c.extras).map((k) => [k, true])) } : {}
}
export function offset(c, x, z) {
  const a = angle(c),
    u = x - c.x,
    v = z - c.z
  return [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]
}
// The steps descend into the ground. Only the exposed treads lift the player.
const staircase = (edge, width) =>
  Array.from({ length: 10 }, (_, i) => ({
    width, start: edge + i * 0.18, end: edge + (i + 1) * 0.18, top: 0.22 - i * 0.29,
  }))
const porchSteps = staircase(3.34, 1.56)
const deckSteps = staircase(5.02, 2.04)
export const steps = (terrace) => terrace ? deckSteps : porchSteps
export function stepLevel(c, x, z, base) {
  if (!c || Math.abs(x - c.x) > 7 || Math.abs(z - c.z) > 7) return -Infinity
  const [u, v] = offset(c, x, z)
  for (const step of steps(c.extras?.terrace)) {
    if (Math.abs(u) <= step.width / 2 && v >= step.start && v < step.end) return base + step.top
  }
  return -Infinity
}

export const pierLength = 4.15
export const berth = (p) => relative(p, 0, pierLength + 2.25)
export const onPier = (pier, x, z, extra = 0) => {
  if (!pier) return false
  const [u, v] = offset(pier, x, z)
  return Math.abs(u) <= 0.93 + extra && v >= -extra && v <= pierLength + extra
}
export function yardContains(c, x, z, pad = 0) {
  if (!c?.extras || Math.hypot(c.x - x, c.z - z) > 40 + pad) return false
  for (const k of additions) {
    const p = unpack(c, k)
    if (!p) continue
    const [u, v] = offset(p, x, z)
    if (k === 'pier') {
      if (Math.abs(u) < 1 + pad && v >= -pad && v < pierLength + pad) return true
    } else if (k === 'fire') {
      if (Math.hypot(u, v) < 0.78 + pad || (Math.abs(u) < 1.02 + pad && Math.abs(v + 1.29) < 0.22 + pad))
        return true
    } else {
      const w = k === 'annex' ? 1.84 : 1.31
      if (Math.abs(u) < w + pad && Math.abs(v) < w - 0.47 + pad) return true
    }
  }
  return false
}

export function cabinName(value, style) {
  const name =
    typeof value === 'string'
      ? value
          .normalize()
          .replace(/[<>\p{Cc}\p{Cf}]/gu, '')
          .replace(/\s+/g, ' ')
          .trim()
      : ''
  return [...name].slice(0, 20).join('') || styles[style]
}

export function readCabin(c, available) {
  if (
    !c ||
    ![c.x, c.z].every((n) => Number.isFinite(n) && Math.abs(n) < 2000) ||
    !Number.isInteger(c.turn) ||
    c.turn < 0 ||
    c.turn > 7 ||
    !Number.isInteger(c.style) ||
    !styles[c.style] ||
    !Number.isSafeInteger(c.moves) ||
    c.moves < 0 ||
    buildPrice + movePrice * c.moves > available
  )
    return null
  const { x, z, turn, style, moves } = c
  const home = { x, z, turn, style, moves, name: cabinName(c.name, style) }
  for (const k of additions) {
    const v = c.extras?.[k]
    if (
      v !== true &&
      !(
        furnishings[k].radius &&
        Array.isArray(v) &&
        v.length === 3 &&
        v.every(Number.isFinite) &&
        Number.isInteger(v[2]) &&
        v[2] >= 0 &&
        v[2] < 8 &&
        Math.hypot(v[0] - x, v[1] - z) <= plotRadius(k)
      )
    )
      continue
    if (k === 'boat' && !home.extras?.pier) continue
    if (spent(home) + furnishings[k].price > available) continue
    ;(home.extras ??= {})[k] = v === true ? true : v.slice()
  }
  if (c.sailing === true && home.extras?.boat && unpack(home, 'pier')) home.sailing = true
  return home
}

export const angle = (c) => (c.turn * Math.PI) / 4
export function relative(c, right, front) {
  const a = angle(c)
  return [
    c.x + right * Math.cos(a) + front * Math.sin(a),
    c.z - right * Math.sin(a) + front * Math.cos(a),
  ]
}
export function inside(c, x, z, pad = 0) {
  if (!c) return false
  if (pad > 0.2 && yardContains(c, x, z, pad)) return true
  if (Math.hypot(x - c.x, z - c.z) > 6 + 2 * pad) return false
  const a = angle(c)
  const right = (x - c.x) * Math.cos(a) - (z - c.z) * Math.sin(a)
  const front = (x - c.x) * Math.sin(a) + (z - c.z) * Math.cos(a)
  return (
    Math.abs(right) < 3.05 + pad &&
    front > -2.5 - pad &&
    front < (pad > 0.2 && c.extras?.terrace ? 5 : 3.5) + pad
  )
}
