import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../cloud/worker.mjs'
import { activityReport, recordActivity } from '../cloud/activity.mjs'
import { activityId, activityTracker } from '../src/activity.js'
import { keys } from '../src/checkpoint.js'
import { makeCode } from '../src/travel-code.js'
import { activities, completedTasks } from '../src/activity-data.js'
import { dailyIds } from '../src/daily.js'
import { gameUrl, serviceUrl } from '../src/game-origins.js'

const id = 'a'.repeat(64), session = 'b'.repeat(64)
const sample = { id, session, named: false, churches: false, tasks: 0, seconds: 0 }
const ok = (status, result) => { assert.equal(status, 200); return result }
function storage() {
  const files = new Map()
  const allow = { limit: () => ({ success: true }) }
  const env = {
    ADMIN_PIN: '123456', ADMIN_SIGNING_KEY: 'not used',
    REQUESTS: allow, ACTIVITY: allow, ADMIN_ATTEMPTS: allow,
    SAVES: {
      async get(path) {
        const entry = files.get(path)
        return entry && { httpEtag: entry.revision, json: async () => JSON.parse(entry.data) }
      },
      async put(path, data, { onlyIf }) {
        const current = files.get(path)
        if (current ? onlyIf.get('If-Match') !== current.revision : onlyIf.get('If-None-Match') !== '*') return null
        files.set(path, { data, revision: crypto.randomUUID() })
        return true
      },
    },
  }
  const post = (route, body, origin = new URL(gameUrl).origin) => worker.fetch(
    new Request(serviceUrl + route, { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) }), env)
  return { files, env, post }
}

test('Gamle og nye reiser beholder én identitet ved navn, ny enhet og endret deling', async t => {
  const db = new Map()
  for (const [key, value] of Object.entries({
    location: new URL(gameUrl),
    localStorage: { getItem: k => db.get(k), setItem: (k, v) => db.set(k, v) },
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key])
  }
  const code = makeCode(), player = 'p'.repeat(88)
  db.set(keys.link, JSON.stringify({ code }))
  const first = await activityId()
  assert.match(first, /^[0-9a-f]{64}$/)
  db.delete(keys.activity)
  assert.equal(await activityId(), first)
  db.set(keys.profile, JSON.stringify({ nick: 'Liv', player }))
  assert.equal(await activityId(), first)
  db.clear()
  db.set(keys.profile, JSON.stringify({ nick: 'Liv', player }))
  const legacy = await activityId()
  assert.notEqual(legacy, first)
  db.clear()
  db.set(keys.profile, JSON.stringify({ nick: 'Lise', player, paused: true }))
  assert.equal(await activityId(), legacy)
  db.clear()
  const fresh = await activityId()
  assert.notEqual(fresh, first)
  db.set(keys.profile, JSON.stringify({ nick: 'Liv', player }))
  assert.equal(await activityId(), fresh)
})

test('Statistikk er bare tilgjengelig med Admin-økt og inneholder bare summer', async () => {
  const { files, post } = storage()
  const report = token => post('/admin', { op: 'statistics', token })
  assert.equal((await report(crypto.randomUUID())).status, 401)
  assert.equal((await post('/activity', sample, 'https://other.example')).status, 403)
  for (const invalid of [{ id: 'test' }, { session: 1 }, { named: 'Astrid' }, { seconds: -1 }, { tasks: -1 }])
    assert.equal((await post('/activity', { ...sample, ...invalid })).status, 400)
  const { token } = await (await post('/admin', { op: 'login', pin: '123456' })).json()
  assert.equal((await (await report(token)).json()).total, 0)
  const body = { ...sample, nick: 'Astrid', code: 'utenfor' }
  assert.equal((await post('/activity', body)).status, 200)
  const before = await (await report(token)).json()
  assert.equal(before.total, 1)
  assert.equal(before.named, 0)
  await Promise.all([true, false, true].map(named => post('/activity', { ...body, named })))
  const after = await (await report(token)).json()
  assert.equal(after.total, 1)
  assert.equal(after.named, 1)
  for (const text of [JSON.stringify(after), JSON.stringify([...files])])
    for (const value of [id, 'Astrid', 'utenfor']) assert.ok(!text.includes(value))
  assert.ok(!JSON.stringify(after).includes(session))
})

test('Pålogget senere, to faner og gjentatte meldinger gir én spiller og én tidsperiode', async () => {
  const { env } = storage()
  const start = Date.now(), day = 86400000
  const record = (extra, offset) => recordActivity({ ...sample, ...extra }, env, ok, start + offset)
  await record({}, 0)
  await record({ seconds: 60, named: true, tasks: 1 }, 60000)
  await record({ seconds: 60, session: 'c'.repeat(64) }, 60000)
  await record({ seconds: 60 }, 60000)
  await record({ seconds: 10 }, 60001)
  await record({ seconds: 90, named: true, tasks: 3, churches: true }, 90000)
  const first = await activityReport(env, ok, start + 100000)
  assert.deepEqual([first.total,first.named,first.average,first.churches], [1,1,90,1])
  assert.deepEqual(first.tasks.slice(0,2), [1,1])
  await record({ id: 'd'.repeat(64), seconds: 10, tasks: 1 }, 2 * day)
  const next = await activityReport(env, ok, start + 2 * day)
  assert.deepEqual([next.total,next.named,next.average,next.day,next.week], [2,1,50,1,2])
  assert.deepEqual(next.tasks.slice(0,2), [2,1])
  assert.equal((await activityReport(env,ok,start + 8 * day)).week, 1)
  assert.equal((await activityReport(env,ok,start + 10 * day)).week, 0)
})

test('Bare faktisk spill starter målingen. Inaktivitet stopper og nettretry bruker samme økt.', async () => {
  const sent = []
  let named = false
  const tracker = activityTracker(id, () => ({ named, churches: false, bag: {} }), async (url, opts) => {
    assert.equal(url, serviceUrl + '/activity')
    sent.push(JSON.parse(opts.body))
    return { ok: sent.length > 1 }
  }, session)
  tracker.tick(1, false)
  tracker.flush(true)
  assert.deepEqual(sent, [])
  tracker.tick(1, true)
  await new Promise(r => setImmediate(r))
  named = true
  for (let i = 0; i < 200; i++) tracker.tick(1, false)
  assert.equal(sent.length, 2)
  assert.deepEqual(sent[1], { ...sample, seconds: 60, named: true })
  tracker.tick(1, true)
  tracker.flush(true)
  assert.equal(sent.at(-1).seconds, 61)
})

test('Alle dagsoppdrag teller én gang per spiller, også etter omspill', () => {
  for (const id of dailyIds) {
    const i = activities.findIndex(a => a[0] === id)
    assert.ok(i >= 0, id)
    assert.equal(completedTasks({ daily: { [id]: { days: [1,2,3] } } }), 1 << i)
  }
})
