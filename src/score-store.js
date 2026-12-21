// Both collections accept public submissions. Only a signed instruction from
// the leaderboard owner can change a profile's visibility in the game.
const endpoint = './.herenow/data/moderation'
const owner = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE0wV7gl40HFXQuNofvnA5FWs7XilzriLU2IRwpluqm1IScMEBj7tfFqEIJN0Gn+l3qN/e6rxuLx+9WfYcavLlFw=='
const scheme = { name: 'ECDSA', namedCurve: 'P-256' }
const algorithm = { name: 'ECDSA', hash: 'SHA-256' }
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const message = ({ player, revision, removed }) =>
  new TextEncoder().encode(JSON.stringify(['Kirkereisen topplister v1', player, revision, removed]))

export async function request(url, opts = {}) {
  const ctrl = new AbortController()
  const timeout = setTimeout(() => ctrl.abort(), 11000)
  try {
    const response = await fetch(url, { ...opts, signal: ctrl.signal, cache: 'no-store' })
    if (!response.ok) throw Error(String(response.status))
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

export function moderation(publicKey = owner, send = request) {
  let verifier
  const key = () => (verifier ??= crypto.subtle.importKey('spki', bytes(publicKey), scheme, false, ['verify']))
  async function unlock(pem) {
    const raw = pem.trim().match(/^-----BEGIN PRIVATE KEY-----([a-zA-Z0-9+/=\s]+)-----END PRIVATE KEY-----$/)
    if (!raw) throw Error('Ugyldig nøkkelfil')
    const signer = await crypto.subtle.importKey('pkcs8', bytes(raw[1]), scheme, false, ['sign'])
    const challenge = crypto.getRandomValues(new Uint8Array(32))
    const sig = await crypto.subtle.sign(algorithm, signer, challenge)
    if (!await crypto.subtle.verify(algorithm, await key(), sig, challenge))
      throw Error('Feil nøkkelfil')
    return signer
  }
  async function verify(d) {
    if (typeof d?.player !== 'string' || d.player.length !== 88 ||
        typeof d.removed !== 'boolean' || !Number.isSafeInteger(d.revision) ||
        d.revision < 1 || d.revision > 1000000 ||
        typeof d.proof !== 'string' || d.proof.length !== 88) return false
    try {
      return await crypto.subtle.verify(algorithm, await key(), bytes(d.proof), message(d))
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
  async function change(signer, player, previous) {
    const latest = await read()
    const before = latest.get(player)
    if (before?.revision !== previous?.revision) throw Error('Endret')
    const d = { player, revision: (before?.revision ?? 0) + 1, removed: !before?.removed }
    const proof = await crypto.subtle.sign(algorithm, signer, message(d))
    d.proof = btoa(String.fromCharCode(...new Uint8Array(proof)))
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
  return { unlock, read, change }
}
export const boardOwner = moderation()

