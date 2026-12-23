import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchUpdates } from '../src/auto-update.js'

const settle = () => new Promise(resolve => setImmediate(resolve))
function phone(query='?fps=1') {
  const actions = [], requests = [], handlers = {}, timers = new Map()
  const event = (type, trigger) => { handlers[type] = trigger }
  const web = {
    document: { hidden: false, addEventListener: event },
    location: { href: 'https://reise.kirkepass.no/' + query, replace: url => actions.push(url) },
    navigator: { onLine: true },
    addEventListener: event,
    clearTimeout: key => timers.delete(key),
    setTimeout: (fn, ms) => { timers.set(ms, fn); return ms },
    version: '0.9.3', ready: true, saved: true,
    async fetch(url, opts) {
      requests.push([String(url), opts.cache])
      if (web.fail) throw Error('Nettfeil')
      if (String(url).startsWith('manifest.json?'))
        return Response.json({name:'Kirkereisen', version: web.version})
      if (web.startRace) web.ready = false
      return new Response('<meta content="Kirkereisen ' + (web.html ?? web.version) + '" />')
    },
  }
  const wake = watchUpdates('0.9.3', () => web.ready, () => { actions.push('lagre'); return web.saved }, web)
  return { web, actions, requests, handlers, timers, wake }
}

test('En frosset app kan få ny versjon selv uten varsel om synlig fane', async t => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const {web, requests, handlers, actions, wake} = phone()
  await settle()
  now += 6000
  await wake()
  assert.equal(requests.length, 2)
  web.version = '0.10.1'
  now += 61000
  handlers.pointerdown()
  handlers.keydown()
  await settle()
  assert.deepEqual(actions, ['lagre','https://reise.kirkepass.no/?fps=1&versjon=0.10.1'])
})

test('Hjemskjerm og tilbakeknapp sjekker ny versjon og lagrer før én oppdatering', async () => {
  const { web, handlers, actions, requests } = phone()
  await settle()
  assert.equal(requests.length, 1)
  assert.deepEqual(actions, [])
  web.document.hidden = true
  await handlers.visibilitychange()
  assert.equal(requests.length, 1)
  web.version = '0.10.0'
  web.document.hidden = false
  handlers.visibilitychange()
  handlers.focus()
  handlers.pageshow({ persisted:true })
  await settle()
  assert.deepEqual(actions, ['lagre', 'https://reise.kirkepass.no/?fps=1&versjon=0.10.0'])
  assert.deepEqual(requests.map(r=>r[1]), ['no-store','no-store','reload'])
  await handlers.focus()
  assert.equal(actions.length, 2)
})

test('Oppdatering venter på trygt tidspunkt, også ved løpsstart midt i nedlasting', async () => {
  const {web, handlers, actions, timers} = phone()
  await settle()
  web.ready = false
  web.version = '1.0.0'
  handlers.pageshow({ persisted:true })
  await settle()
  assert.deepEqual(actions, [])
  web.ready = web.startRace = true
  timers.get(1200)()
  await settle()
  assert.deepEqual(actions, [])
  web.startRace = false
  web.ready = true
  timers.get(1200)()
  await settle()
  assert.equal(actions[0], 'lagre')
  assert.equal(actions.length, 2)
})

test('Ingen omlasting ved frakobling, utdatert side, lagringsfeil eller gjentatt versjonsadresse', async () => {
  const {web, handlers, actions} = phone('?versjon=0.9.5')
  await settle()
  for (const v of ['0.9.5','0.8.99','1.0','1.0.0/feil',null]) {
    web.version = v
    await handlers.focus()
  }
  web.version = '0.9.6'
  web.navigator.onLine = false
  await handlers.focus()
  web.navigator.onLine = true
  web.fail = true
  await handlers.online()
  web.fail = false
  web.html = '0.9.3'
  await handlers.focus()
  assert.deepEqual(actions, [])
  web.html = web.version
  web.saved = false
  await handlers.focus()
  assert.deepEqual(actions, ['lagre'])
})
