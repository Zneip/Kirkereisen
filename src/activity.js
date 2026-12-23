import { completedTasks, validActivityId } from './activity-data.js'
import { serviceUrl, isGameOrigin } from './game-origins.js'
import { keys, read } from './checkpoint.js'
import { normalizeCode } from './travel-code.js'

const hex = data => Array.from(data, n => n.toString(16).padStart(2, '0')).join('')
const randomId = () => hex(crypto.getRandomValues(new Uint8Array(32)))

// The opaque ID belongs to the journey, independently of its display name or
// whether the player shares scores. A travel code carries it inside the backup.
export async function activityId() {
  if (!isGameOrigin(globalThis.location?.origin) || !globalThis.crypto?.getRandomValues) return
  const id = read(keys.activity)
  if (validActivityId(id)) return id
  try {
    // Two devices may each upgrade a pre-statistics copy of the same profile.
    // Its existing public identity stays stable even when the nickname changes.
    const legacy = read(keys.profile)?.player
    const link = normalizeCode(read(keys.link)?.code)
    let next = randomId()
    if (typeof legacy === 'string' && legacy.length === 88) {
      const input = new TextEncoder().encode('Kirkereisen · statistikk v1 · ' + legacy)
      const hash = await crypto.subtle.digest('SHA-256', input)
      next = hex(new Uint8Array(hash))
    } else if (link?.length === 20) {
      // Old, unnamed cloud saves also need the same ID on both devices before
      // the next sync. Derive it independently of the access and save keys.
      const bytes = s => new TextEncoder().encode(s)
      const source = await crypto.subtle.importKey('raw', bytes(link), 'HKDF', false, ['deriveBits'])
      const bits = await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256',
        salt: bytes('Kirkereisen v1'), info: bytes('activity v1') }, source, 256)
      next = hex(new Uint8Array(bits))
    }
    localStorage.setItem(keys.activity, JSON.stringify(next))
    return next
  } catch {
    // Do not count a fresh identity on every load if persistence is blocked.
  }
}

export function activityTracker(id, snapshot, send = fetch, session = randomId()) {
  let seconds = 0, idle = 60, sent, pending, last = -Infinity, started = false
  function flush(leaving = false) {
    if (!started || (pending && !leaving)) return
    const { named, churches, bag } = snapshot()
    const body = JSON.stringify({ id, session, seconds: Math.floor(seconds), named, churches, tasks: completedTasks(bag) })
    if (body === sent || body === pending) return
    last = seconds
    pending = body
    send(serviceUrl + '/activity', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body, keepalive: true,
    }).then(r => {
      if (r.ok && pending === body) sent = body
    }).catch(() => {
      // Play continues offline. The next report includes time since the last one.
    }).finally(() => {
      if (pending === body) pending = null
    })
  }
  function tick(dt, active) {
    if (active) {
      idle = 0
      started = true
    }
    if (!started || idle >= 60 || dt < 0 || dt > 2) return
    seconds += Math.min(dt, 60 - idle)
    idle += dt
    if (seconds >= 86400) {
      flush(true)
      session = randomId()
      seconds = 0
      sent = pending = null
      last = -Infinity
    }
    if (seconds - last >= 60 || idle >= 60) flush()
  }
  return { tick, flush }
}
