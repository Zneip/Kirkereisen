// Keep the original 100-bit journey secret for both new and existing saves.
// Only the eight-character handle goes in new QR links (as a fragment).
import { gameUrl } from './game-origins.js'
export { gameUrl }
export const endpoint = 'https://kirkereisen-reiser.zneipen.workers.dev/v1'
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export function makeCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), (n) => alphabet[n & 31]).join('')
}
export function normalizeCode(raw) {
  const code = String(raw).trim().toUpperCase().replace(/[\s-]/g, '')
  return (code.length === 8 || code.length === 20) && Array.from(code).every((c) => alphabet.includes(c))
    ? code
    : null
}
export const prettyCode = (code) => code.match(/.{4}/g).join('-')
export const qrLink = (code) => gameUrl + '#reise=' + prettyCode(code)
export function takeCode(loc, history) {
  if (!loc?.hash?.startsWith('#reise=')) return null
  const raw = loc.hash.slice(7)
  try {
    history.replaceState(null, '', loc.pathname + loc.search)
  } catch {
    return ''
  }
  return normalizeCode(raw) || ''
}
const bytes = (s) => new TextEncoder().encode(s)
function base64(buf) {
  let data = ''
  for (let i = 0; i < buf.length; i += 8192) data += String.fromCharCode(...buf.subarray(i, i + 8192))
  return btoa(data)
}
// Use independent keys for server lookup and authenticated encryption.
async function channel(material, send, domain) {
  const subtle = crypto.subtle
  const source = await subtle.importKey('raw', material, 'HKDF', false, ['deriveBits', 'deriveKey'])
  const params = (label) => ({
    name: 'HKDF',
    hash: 'SHA-256',
    salt: bytes(domain),
    info: bytes(label),
  })
  const token = Array.from(new Uint8Array(await subtle.deriveBits(params('access'), source, 256)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
  const key = await subtle.deriveKey(params('save'), source, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ])
  async function call(op, fields = {}, leaving = false) {
    const body = JSON.stringify({ op, token, ...fields })
    if (body.length > 196900) throw Error('size')
    const cancel = new AbortController()
    const timer = setTimeout(() => cancel.abort(), 12500)
    try {
      const r = await send(endpoint, {
        method: 'POST',
        body,
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
        signal: cancel.signal,
        keepalive: leaving && body.length < 62000,
        cache: 'no-store',
        redirect: 'error',
      })
      if (!r.ok) throw Error(String(r.status))
      return await r.json()
    } finally {
      clearTimeout(timer)
    }
  }
  async function seal(plain) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
    const data = new Uint8Array(12 + encrypted.byteLength)
    data.set(iv)
    data.set(new Uint8Array(encrypted), 12)
    return base64(data)
  }
  async function open(data) {
    const buf = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const plain = await subtle.decrypt(
      { name: 'AES-GCM', iv: buf.subarray(0, 12) },
      key,
      buf.subarray(12),
    )
    return new TextDecoder().decode(plain)
  }
  return { call, seal, open }
}

// One 40-bit candidate per attempt. The same secret always checks the same
// candidates in order. An occupied code must never be reassigned or overwritten.
async function candidates(secret) {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', bytes('Kirkereisen public code v1 ' + secret)),
  )
  return Array.from({ length: 4 }, (_, i) =>
    Array.from(digest.subarray(8 * i, 8 * i + 8), (x) => alphabet[x & 31]).join(''),
  )
}
async function exchange(short, send) {
  // This slower step is only for showing a code for the first time or
  // entering one on a new device. Normal autosaves use the original vault.
  const source = await crypto.subtle.importKey('raw', bytes(short), 'PBKDF2', false, ['deriveBits'])
  const material = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: bytes('Kirkereisen reisekode v1'),
      iterations: 600000,
      hash: 'SHA-256',
    },
    source,
    256,
  )
  return channel(material, send, 'Kirkereisen transfer v1')
}
export async function shortCode(secret, send = fetch) {
  if (secret?.length !== 20 || normalizeCode(secret) !== secret) throw Error('code')
  for (const candidate of await candidates(secret)) {
    const { call, seal, open } = await exchange(candidate, send)
    const data = await seal(bytes(secret))
    const saved = await call('register', { data })
    if ((await open(saved.data)) === secret) return candidate
  }
  throw Error('busy')
}
export async function resolveCode(input, send = fetch) {
  const code = normalizeCode(input)
  if (!code) throw Error('code')
  if (code.length === 20) return code
  const { call, open } = await exchange(code, send)
  const record = await call('resolve')
  const secret = await open(record.data)
  if (
    secret.length !== 20 ||
    normalizeCode(secret) !== secret ||
    !(await candidates(secret)).includes(code)
  )
    throw Error('invalid')
  return secret
}

export async function vault(input, send = fetch) {
  const code = normalizeCode(input)
  if (code?.length !== 20) throw Error('code')
  const { call, seal, open } = await channel(bytes(code), send, 'Kirkereisen v1')
  return {
    async save(value, base, leaving = false) {
      return call('save', { data: await seal(bytes(JSON.stringify(value))), base }, leaving)
    },
    async load() {
      const { history } = await call('load')
      if (!Array.isArray(history) || !history.length || history.length > 4) throw Error('invalid')
      return Promise.all(
        history.map(async ({ data, rev, at }) => {
          if (
            typeof data !== 'string' ||
            data.length > 196608 ||
            !Number.isSafeInteger(at) ||
            typeof rev !== 'string'
          )
            throw Error('invalid')
          return { rev, at, value: JSON.parse(await open(data)) }
        }),
      )
    },
  }
}
