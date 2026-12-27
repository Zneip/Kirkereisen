// One private save object per journey plus one immutable encrypted code mapping. No list endpoint, public bucket, or
// master key in the game. Never put the bearer or ciphertext in URLs or logs.
import { isGameOrigin } from '../src/game-origins.js'
import { driveBoard } from './drives.mjs'
import { admin } from './admin.mjs'
import { recordActivity } from './activity.mjs'

const headers = {
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Origin',
}
const reply = (status, body = {}) => Response.json(body, { status, headers })

async function readBody(request) {
  const reader = request.body?.getReader()
  if (!reader) return
  const decoder = new TextDecoder()
  let size = 0,
    value = ''
  for (;;) {
    const { done, value: bytes } = await reader.read()
    if (done) break
    size += bytes.length
    if (size > 197000) {
      await reader.cancel()
      return
    }
    value += decoder.decode(bytes, { stream: true })
  }
  try {
    return JSON.parse(value + decoder.decode())
  } catch {
    return
  }
}

// Registrations and lookups must share limits because either can reveal a match.
// CODE_KEY is a Worker secret. Separate halves index and wrap the already
// client-encrypted payload so a bucket copy alone cannot be used to try codes.
async function exchange(body, env, ip) {
  if (
    !(await env.CODES.limit({ key: ip })).success ||
    !(await env.CODE_TRAFFIC.limit({ key: 'all' })).success
  )
    return reply(429)
  const registering = body.op === 'register'
  if (registering && (typeof body.data !== 'string' || !/^[a-zA-Z0-9+/]{64}$/.test(body.data)))
    return reply(400)
  if (!/^[0-9a-f]{128}$/.test(env.CODE_KEY)) return reply(503)
  const keys = Uint8Array.from(env.CODE_KEY.match(/../g), (s) => parseInt(s, 16))
  const enc = new TextEncoder()
  const index = await crypto.subtle.importKey(
    'raw',
    keys.slice(0, 32),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const hash = await crypto.subtle.sign('HMAC', index, enc.encode(body.token))
  const path =
    'codes/v1/' + Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join('')
  const key = await crypto.subtle.importKey('raw', keys.slice(32), 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ])
  const params = { name: 'AES-GCM', additionalData: enc.encode(path) }
  let existing = await env.SAVES.get(path)
  if (!existing && registering) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = await crypto.subtle.encrypt({ ...params, iv }, key, enc.encode(body.data))
    const content = JSON.stringify({
      iv: btoa(String.fromCharCode(...iv)),
      cipher: btoa(String.fromCharCode(...new Uint8Array(cipher))),
    })
    const onlyIf = new Headers({ 'If-None-Match': '*' })
    if (await env.SAVES.put(path, content, { onlyIf })) return reply(200, { data: body.data })
    // Another client claimed this candidate between get and put.
    existing = await env.SAVES.get(path)
    if (!existing) return reply(503)
  }
  if (!existing) return reply(404)
  const stored = await existing.json()
  const decode = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0))
  const plain = await crypto.subtle.decrypt(
    { ...params, iv: decode(stored.iv) },
    key,
    decode(stored.cipher),
  )
  return reply(200, { data: new TextDecoder().decode(plain) })
}

async function handle(request, env, pathName) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return reply(405)
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  if (pathName === '/activity') {
    if (!(await env.ACTIVITY.limit({ key: ip })).success) return reply(429)
    return recordActivity(await readBody(request), env, reply)
  }
  if (!(await env.REQUESTS.limit({ key: ip })).success) return reply(429)
  const body = await readBody(request)
  if (pathName === '/drives') return driveBoard(body, env, reply)
  if (pathName === '/admin') return admin(body, env, ip, reply)
  if (!body || typeof body.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token)) return reply(400)
  if (body.op === 'register' || body.op === 'resolve') return exchange(body, env, ip)
  const save = body.op === 'save'
  if (!save && body.op !== 'load') return reply(400)
  if (
    save &&
    (typeof body.data !== 'string' ||
      body.data.length > 196608 ||
      body.data.length < 48 ||
      !/^[a-zA-Z0-9+/]+={0,2}$/.test(body.data) ||
      (body.base !== null && (typeof body.base !== 'string' || !/^[0-9a-f-]{36}$/.test(body.base))))
  )
    return reply(400)
  if (save && body.base === null && !(await env.CREATES.limit({ key: ip })).success) return reply(429)
  // Hash again so a storage key alone cannot authorize access.
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.token))
  const path = 'v1/' + Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join('')
  const old = await env.SAVES.get(path)
  const history = old ? await old.json() : []
  if (!save) return old ? reply(200, { history }) : reply(404)
  if ((history[0]?.rev ?? null) !== body.base) return reply(409)
  const next = { rev: crypto.randomUUID(), at: Date.now(), data: body.data }
  // A second device could have written between the read and this put.
  const onlyIf = new Headers(old ? { 'If-Match': old.httpEtag } : { 'If-None-Match': '*' })
  const result = await env.SAVES.put(path, JSON.stringify([next, ...history.slice(0, 3)]), { onlyIf })
  return result ? reply(200, { rev: next.rev, at: next.at }) : reply(409)
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const pathName = new URL(request.url).pathname
    if (!['/v1', '/admin', '/activity', '/drives'].includes(pathName) || !isGameOrigin(origin)) return reply(403)
    let response
    try {
      response = await handle(request, env, pathName)
    } catch {
      response = reply(503)
    }
    response.headers.set('Access-Control-Allow-Origin', origin)
    return response
  },
}
