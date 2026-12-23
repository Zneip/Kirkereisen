// Both collections accept public submissions. Only a signed instruction from
// the leaderboard owner can change a profile's visibility in the game.
import { serviceUrl } from './game-origins.js'
import { algorithm, bytes, message, scheme, validDecision } from './moderation-protocol.js'

const endpoint = './.herenow/data/moderation'
const serverKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEfFeWIOk+R7ho17JvnDTmvR3L1rwnK/1xdRDKhE3+F3fTC8K1GeAex4sV1xIaXZKx+3z7WMq6WxAcngH8cQcNPg=='
const owner = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE0wV7gl40HFXQuNofvnA5FWs7XilzriLU2IRwpluqm1IScMEBj7tfFqEIJN0Gn+l3qN/e6rxuLx+9WfYcavLlFw=='

export async function request(url, opts = {}) {
  const ctrl = new AbortController()
  const timeout = setTimeout(() => ctrl.abort(), 11000)
  try {
    const response = await fetch(url, { ...opts, signal: ctrl.signal, cache: 'no-store' })
    if (!response.ok) throw Object.assign(Error(String(response.status)), { status: response.status })
    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}

export async function readRecords(path, verify, get = request) {
  const rows = [], cursors = new Set()
  let cursor = ''
  do {
    const page = await get(path + '?limit=100' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''))
    if (!Array.isArray(page.records)) throw Error('Ugyldig liste')
    const checks = await Promise.all(page.records.map((r) => verify(r?.data)))
    page.records.forEach((r, i) => {
      if (checks[i]) rows.push(r.data)
    })
    cursor = page.nextCursor
    if (cursor && cursors.has(cursor)) throw Error('Ugyldig side')
    cursors.add(cursor)
  } while (cursor)
  return rows
}

export function moderation(keys = [serverKey, owner], send = request) {
  const verifiers = new Map()
  const admin = body => send(serviceUrl + '/admin', {
    method: 'POST', referrerPolicy: 'no-referrer', credentials: 'omit', redirect: 'error',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  async function unlock(pin) {
    const { token } = await admin({ op: 'login', pin })
    if (typeof token !== 'string' || token.length !== 36) throw Error('Ugyldig svar')
    return token
  }
  async function verify(d) {
    if (!validDecision(d) || typeof d.proof !== 'string' || d.proof.length !== 88) return false
    try {
      for (const key of keys) {
        if (!verifiers.has(key)) verifiers.set(key, crypto.subtle.importKey('spki', bytes(key), scheme, false, ['verify']))
        if (await crypto.subtle.verify(algorithm, await verifiers.get(key), bytes(d.proof), message(d))) return true
      }
      return false
    } catch {
      return false
    }
  }
  async function read() {
    const changes = new Map()
    // The highest verified revision wins, even if someone resubmits an old
    // instruction after a restore. Only changes of state are written.
    for (const d of await readRecords(endpoint, verify, send))
      if (d.revision > (changes.get(d.player)?.revision ?? 0)) changes.set(d.player, d)
    return changes
  }
  async function change(token, player, previous) {
    const latest = await read()
    const before = latest.get(player)
    if (before?.revision !== previous?.revision) throw Error('Endret')
    const d = { player, revision: (before?.revision ?? 0) + 1, removed: !before?.removed }
    const { proof } = await admin({ op: 'moderate', token, decision: d })
    d.proof = proof
    if (!await verify(d)) throw Error('Ugyldig endring')
    const { record } = await send(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(d),
    })
    if (!record?.id) throw Error('Endringen er ikke bekreftet')
    latest.set(player, d)
    return latest
  }
  return { unlock, read, change, statistics: token => admin({ op: 'statistics', token }) }
}
export const boardOwner = moderation()

