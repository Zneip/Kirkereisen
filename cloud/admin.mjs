import { algorithm, bytes, message, scheme, validDecision } from '../src/moderation-protocol.js'
import { driveBoard } from './drives.mjs'
import { activityReport } from './activity.mjs'

// One bounded object, separate from travel saves. R2 conditional writes enforce
// the failed-login limit across locations and prevent parallel attempts racing it.
const path = 'admin/access-v1'
const ttl = 15 * 60 * 1000
const hash = async token => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
}

export async function admin(body, env, ip, reply) {
  if (!/^\d{6}$/.test(env.ADMIN_PIN) || !env.ADMIN_SIGNING_KEY) return reply(503)
  const login = body?.op === 'login'
  if (login) {
    if (!(await env.ADMIN_ATTEMPTS.limit({ key: ip })).success) return reply(429)
    if (typeof body.pin !== 'string' || !/^\d{6}$/.test(body.pin)) return reply(400)
  } else if (!['moderate', 'statistics', 'saveDrive'].includes(body?.op) || typeof body.token !== 'string' ||
             body.token.length !== 36 || (body.op === 'moderate' && !validDecision(body.decision))) return reply(400)

  const old = await env.SAVES.get(path)
  const record = old ? await old.json() : { sessions: [], failures: [] }
  const now = Date.now()
  const sessions = record.sessions.filter(s => s.until > now)
  if (login) {
    const failures = record.failures.filter(t => t > now - 600000)
    if (failures.length >= 12) return reply(429)
    const token = crypto.randomUUID()
    const ok = body.pin === env.ADMIN_PIN
    if (ok) sessions.push({ id: await hash(token), until: now + ttl })
    else failures.push(now)
    const onlyIf = new Headers(old ? { 'If-Match': old.httpEtag } : { 'If-None-Match': '*' })
    const next = JSON.stringify({ sessions: sessions.slice(-8), failures })
    if (!await env.SAVES.put(path, next, { onlyIf })) return reply(429)
    return ok ? reply(200, { token }) : reply(401)
  }

  const id = await hash(body.token)
  if (!sessions.some(s => s.id === id)) return reply(401)
  if (body.op === 'saveDrive') return driveBoard(body, env, reply, true)
  if (body.op === 'statistics') return activityReport(env, reply)
  // Only sign the fixed leaderboard message. The browser checks the result
  // before submitting it to the existing public moderation collection.
  const key = await crypto.subtle.importKey('pkcs8', bytes(env.ADMIN_SIGNING_KEY), scheme, false, ['sign'])
  const proof = await crypto.subtle.sign(algorithm, key, message(body.decision))
  return reply(200, { proof: btoa(String.fromCharCode(...new Uint8Array(proof))) })
}
