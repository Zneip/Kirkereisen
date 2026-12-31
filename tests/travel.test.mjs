import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../cloud/worker.mjs'
import {
  gameUrl,
  endpoint,
  makeCode,
  shortCode,
  resolveCode,
  prettyCode,
  normalizeCode,
  qrLink,
  takeCode,
  vault,
} from '../src/travel-code.js'
import { read, keys, waypoint, resume, unbox, summary, install, traveler } from '../src/checkpoint.js'
import { travelStore } from '../src/travel-store.js'
import { inventory, totalCoins } from '../src/collection.js'
import { alreadyPaid, recordFlight } from '../src/flight/log.js'
import { courses } from '../src/flight/courses.js'
import { mergeJourneys } from '../src/merge-journey.js'
import { kayakTarget } from '../src/kayak/log.js'
import { regattaTarget } from '../src/regatta/log.js'
import { harbors, portTarget } from '../src/regatta/harbors.js'
import { newPlayer } from '../src/rankings.js'
import { shops } from '../src/market.js'
import { start, landing, destinations } from '../src/world.js'
import { hike } from '../src/journey.js'
import { peaks, summitTarget } from '../src/landmarks.js'
import { lines, startTarget } from '../src/runs.js'
import { churchTrees, openPresent } from '../src/christmas.js'

const origin = new URL(gameUrl).origin

test('Oppdagede brygger slås sammen uten duplikater og gamle reiser starter med tom liste', () => {
  const a = trip(), b = trip()
  delete a.bag.harbors
  assert.deepEqual(unbox(a).bag.harbors, [])
  a.bag.harbors = ['tautra','east','east',null,'ytteroy']
  b.bag.harbors = ['east','levanger','ukjent']
  assert.deepEqual(mergeJourneys(a, b).bag.harbors, ['east','levanger','tautra'])
  assert.deepEqual(mergeJourneys(b, a).bag.harbors, ['east','levanger','tautra'])
  assert.deepEqual(inventory({ harbors: 'east' }).harbors, [])
  const goal = portTarget(harbors.find(p => p.id === 'levanger'))
  assert.deepEqual(resume(waypoint(start, view, 0, goal), () => true).focus, goal)
})

test('Reisen tar vare på raskeste regatta rundt Ytterøy uten å kreve ny lagring', () => {
  const a = trip(), b = trip()
  delete a.bag.regatta
  delete a.bag.regattaManual
  assert.equal(unbox(a).bag.regattaManual, 0)
  assert.equal(unbox(a).bag.regatta, 0)
  b.bag.regatta = 14352
  assert.equal(unbox(b).bag.regattaManual, 0)
  assert.equal(mergeJourneys(a, b).bag.regatta, 14352)
  a.bag.regatta = 13654
  a.bag.regattaManual = 16140
  b.bag.regattaManual = 14900
  assert.equal(mergeJourneys(a, b).bag.regattaManual, 14900)
  assert.equal(mergeJourneys(b, a).bag.regattaManual, 14900)
  assert.equal(mergeJourneys(a, b).bag.regatta, 13654)
  assert.equal(mergeJourneys(b, a).bag.regatta, 13654)
  const point = waypoint(start, view, 0, regattaTarget)
  assert.equal(resume(point, () => true).focus, regattaTarget)
  for (const regatta of [1, -10, 1.5, Infinity, '13750']) {
    assert.equal(inventory({ regatta }).regatta, 0)
    assert.equal(inventory({ regattaManual: regatta }).regattaManual, 0)
  }
})

test('Reisen beholder den beste kajakktida ved synk og tåler lagringer uten kajakk', () => {
  const a = trip(), b = trip()
  delete a.bag.kayak
  b.bag.kayak = 7900
  assert.equal(unbox(a).bag.kayak, 0)
  assert.equal(mergeJourneys(a, b).bag.kayak, 7900)
  a.bag.kayak = 6789
  assert.equal(mergeJourneys(a, b).bag.kayak, 6789)
  assert.equal(mergeJourneys(b, a).bag.kayak, 6789)
  for (const kayak of ['14', -20, 3.4, Infinity]) assert.equal(inventory({ kayak }).kayak, 0)
  assert.equal(mergeJourneys(a, b).bag.kayakPerfect, 0)
  a.bag.kayakPerfect = 9100
  b.bag.kayakPerfect = 8200
  for (const merged of [mergeJourneys(a, b), mergeJourneys(b, a)]) {
    assert.equal(merged.bag.kayak, 6789)
    assert.equal(merged.bag.kayakPerfect, 8200)
  }
  for (const kayakPerfect of [null, -1, 1, 3000.5, '6315', 8640001])
    assert.equal(inventory({ kayakPerfect }).kayakPerfect, 0)
  const point = waypoint(start, view, 0, kayakTarget)
  assert.equal(resume(point, () => true).focus, kayakTarget)
})
const view = { yaw: 2, tilt: 0.3, distance: 4.75, overhead: true }
function trip() {
  return {
    version: 1,
    visits: ['levanger'],
    point: waypoint(start, view, 2, shops[3]),
    bag: inventory({ coins: [7], sheep: [4], bear: 'carrying', per: 'mowing', lawn: [4, 6] }),
    profile: null,
  }
}
test('Eldre flymynter og rekorder fra 0.60.0 følger reisen én gang på tvers av enheter', () => {
  const a = trip()
  const base = totalCoins(a.bag)
  a.bag.flight = { silver: { ['b'.repeat(24)]: 50 }, records: {} }
  a.bag.flight.records.haar = 31.2
  a.bag.gifts = [{recipient: 1, amount: 50}]
  const b = unbox(JSON.parse(JSON.stringify(a)))
  assert.equal(totalCoins(b.bag), base + 50)
  assert.deepEqual(b.bag.gifts, a.bag.gifts)
  a.bag.flight.silver['b'.repeat(24)] += 5
  b.bag.flight.silver['a'.repeat(24)] = 15
  b.bag.flight.records = { haar: 29, 'havren-v2': 32.1 }
  const result = mergeJourneys(a,b)
  for (const copy of [result, mergeJourneys(b,a), mergeJourneys(a,result), mergeJourneys(result,result)]) {
    assert.equal(totalCoins(copy.bag), base + 70)
    assert.deepEqual(copy.bag.flight.records, b.bag.flight.records)
    assert.deepEqual(copy.bag.coins, a.bag.coins)
  }
})

test('Én utbetaling per topp og spilldag, også ved to frakoblede målganger og gjentatt synk', () => {
  const [haar, haervola, havren] = courses
  const a = trip(), b = trip()
  const finish = (s, course, hits, elapsed) => recordFlight(s, course, { status: 'finish', hits, elapsed })
  const base = totalCoins(a.bag)
  assert.deepEqual(finish(a.bag, haar, 6, 31), { best: true, rankBest: true, perfectBest: false, coins: 8 })
  assert.deepEqual(finish(a.bag, haar, 8, 30), { best: true, rankBest: true, perfectBest: true, coins: 0 })
  assert.equal(totalCoins(a.bag), base + 8)
  finish(b.bag, haar, 7, 34)
  finish(b.bag, haervola, 8, 33)
  a.bag.gameDay++
  assert.ok(!alreadyPaid(a.bag, haar))
  finish(a.bag, haar, 8, 31)
  const merged = mergeJourneys(a, b)
  for (const copy of [merged, mergeJourneys(b, a), mergeJourneys(merged, b), unbox(JSON.parse(JSON.stringify(merged)))]) {
    const s = copy.bag
    assert.equal(s.gameDay, 2)
    assert.equal(s.flight.records.haar, 30)
    assert.deepEqual(s.flight.perfect, { [haar.scoreField]: 3000, [haervola.scoreField]: 3300 })
    assert.equal(totalCoins(s), base + 9 + 12 + 10)
    assert.ok(alreadyPaid(s, haar))
    assert.ok(!alreadyPaid(s, haervola))
    assert.ok(!alreadyPaid(s, havren))
  }
})

test('Beste sluttid og feilfri flytid tåler synk i begge retninger uten ekstra straff', () => {
  const a = trip(), b = trip()
  a.bag.flight = { records: { haar: 26 }, perfect: { flyhaar: 3400 } }
  recordFlight(b.bag, courses[0], { status: 'finish', practice: true, elapsed: 27.55, hits: 7 })
  for (const merged of [mergeJourneys(a,b), mergeJourneys(b,a)]) {
    const { flight } = unbox(merged).bag
    assert.equal(flight.ranked.flyhaar, 3055)
    assert.equal(flight.perfect.flyhaar, 3400)
    assert.equal(flight.records.haar, 26)
  }
  for (const flyhaar of [1, -1, 3200.5, '3100', 4601])
    assert.deepEqual(inventory({ flight: { ranked: { flyhaar } } }).flight.ranked, {})
})

test('Gamle flytider med ukjent treffantall overføres bare som personlige rekorder', () => {
  const a = trip(), b = trip()
  const c = courses[0]
  a.bag.flight = { records: { haar: 28 }, paid: { haar: { 1: 10 } } }
  const prior = unbox(a)
  assert.deepEqual(prior.bag.flight.perfect, {})
  assert.deepEqual(prior.bag.flight.ranked, {})
  const finish = (s, elapsed) => recordFlight(s, c, { status: 'finish', practice: true, hits: 8, elapsed })
  a.bag = prior.bag
  finish(a.bag, 33.22)
  finish(b.bag, 31.54)
  for (const copy of [mergeJourneys(a,b), mergeJourneys(b,a)]) {
    assert.equal(copy.bag.flight.records.haar, 28)
    assert.deepEqual(copy.bag.flight.perfect, { flyhaar: 3154 })
    assert.deepEqual(copy.bag.flight.ranked, { flyhaar: 3154 })
    assert.equal(totalCoins(copy.bag), totalCoins(prior.bag))
  }
})

test('To halve samlinger gir én medalje og bevarer en stor gave uten dobbelttelling', () => {
  const a = trip(), b = trip()
  a.bag = inventory({ coins: Array.from({ length: 250 }, (_, i) => i), gifts: [{recipient: 1, amount: 200}] })
  b.bag = inventory({ coins: Array.from({ length: 250 }, (_, i) => i + 250) })
  const joined = mergeJourneys(a, b)
  assert.equal(joined.bag.masterSeen, false)
  assert.equal(totalCoins(joined.bag), 500)
  joined.bag.masterSeen = true
  for (const prior of [a, b]) {
    const { bag } = mergeJourneys(prior, joined)
    assert.ok(bag.masterSeen)
    assert.deepEqual(bag.gifts, a.bag.gifts)
    assert.equal(totalCoins(bag), 500)
  }
})

function storage() {
  const data = new Map()
  const api = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: api })
  return data
}
function mock() {
  const objects = new Map(),
    requests = []
  const limit = async () => ({ success: true })
  const env = {
    CODE_KEY: 'ac'.repeat(64),
    CODES: { limit },
    CODE_TRAFFIC: { limit },
    REQUESTS: { limit },
    CREATES: { limit },
    SAVES: {
      async get(k) {
        const row = objects.get(k)
        return row && { httpEtag: row.etag, json: async () => JSON.parse(row.body) }
      },
      async put(k, body, { onlyIf }) {
        const old = objects.get(k)
        if (onlyIf.get('If-None-Match') === '*' ? !!old : old?.etag !== onlyIf.get('If-Match'))
          return null
        objects.set(k, { body, etag: '"' + crypto.randomUUID() + '"' })
        return {}
      },
    },
  }
  function send(url, options) {
    assert.equal(url, endpoint)
    assert.equal(options.referrerPolicy, 'no-referrer')
    requests.push(options.body)
    return worker.fetch(new Request(url, { ...options, headers: { origin } }), env)
  }
  return { objects, env, requests, send, connect: (code) => vault(code, send) }
}

test('Begge spilladressene kan dele en reise, og nye QR-koder åpner Kirkepass', async () => {
  const { env, connect } = mock()
  const legacy = 'https://cosmic-pillar-k3dq.here.now'
  assert.equal(qrLink('ABCDEFGH'), 'https://reise.kirkepass.no/#reise=ABCD-EFGH')
  for (const from of [origin, legacy, origin + '.example.org', 'http://reise.kirkepass.no', 'null']) {
    const allowed = from === origin || from === legacy
    const res = await worker.fetch(new Request(endpoint, { method: 'OPTIONS', headers: { origin: from } }), env)
    assert.equal(res.status, allowed ? 204 : 403)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), allowed ? from : null)
    assert.equal(res.headers.get('Vary'), 'Origin')
  }
  const code = makeCode()
  const oldGame = await vault(code, async (url, options) => {
    const res = await worker.fetch(new Request(url, { ...options, headers: { origin: legacy } }), env)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), legacy)
    return res
  })
  const state = trip()
  await oldGame.save(state, null)
  const newGame = await connect(code)
  const [saved] = await newGame.load()
  assert.deepEqual(saved.value, state)
  const updated = await newGame.save(state, saved.rev)
  assert.equal((await oldGame.load())[0].rev, updated.rev)
})


test('Reisen husker valgt start og tar den raskeste tiden i hver løype fra to enheter', () => {
  const a = trip(), b = trip()
  const goal = startTarget(lines[3])
  assert.deepEqual(resume(waypoint(start, view, 0, goal), () => true).focus, goal)
  a.bag.runs = { runstiklestad: 3460, runtautra: 48532, runskog: -1 }
  b.bag.runs = { runstiklestad: 5520, runalstadhaug: 12457, invalid: 500 }
  const best = { runstiklestad: 3460, runtautra: 48532, runalstadhaug: 12457 }
  assert.deepEqual(mergeJourneys(a,b).bag.runs, best)
  assert.deepEqual(mergeJourneys(b,a).bag.runs, best)
})

test('Bøtter telles én gang og levert båt beholdes ved sammenslåing', () => {
  const a = trip(), b = trip()
  const job = (s) => s.bag.jobs.dagpetter
  a.bag.jobs.dagpetter = { stage: 'active', emptied: 3 }
  b.bag.jobs.dagpetter = { stage: 'active', emptied: 2 }
  assert.deepEqual(job(mergeJourneys(a, b)), job(a))
  assert.deepEqual(job(mergeJourneys(b, a)), job(a))
  for (const stage of ['found', 'finished', 'paid']) {
    b.bag.jobs.dagpetter = { stage }
    assert.deepEqual(job(mergeJourneys(a, b)), { stage })
    assert.deepEqual(job(mergeJourneys(b, a)), { stage })
    a.bag.jobs.dagpetter = { stage }
  }
  assert.equal(totalCoins(mergeJourneys(a, b).bag), totalCoins(a.bag))
})

test('Samme kartmynt, gullstein og engangsbetaling kan ikke gi dobbel uttelling', () => {
  const a = trip(), b = trip()
  const fish = Object.keys(a.bag.fish)[0]
  const common = {
    sheep: [2, 3], diamond: true, borge: true, per: 'paid', cut: ['a', 'b', 'c', 'd'],
    grove: { sold: 4 }, jobs: { ole: { stage: 'paid' } },
    fish: { [fish]: { count: 9, weight: 4000, length: 82 } },
    soldGrams: 22000, gifts: [{ recipient: 0, amount: 50 }],
  }
  a.bag = inventory({ ...common, coins: [2, 3, 4], gold: { '1,2': 14, '3,4': 20, '7,8': 5 }, ore: ['3,4'] })
  b.bag = inventory({ ...common, coins: [3, 4, 6], gold: { '1,2': 25, '3,4': 12, '7,8': 6, '5,6': 8 },
    ore: ['1,2', '5,6'], sheep: [3, 6], soldGrams: 17000, grove: { sold: 2 },
    fish: { [fish]: { count: 10, weight: 6000, length: 80 } },
    basket: { [fish]: { count: 1, grams: 5000 } },
  })
  const unchanged = JSON.stringify([a, b])
  const merged = mergeJourneys(a, b)
  const s = merged.bag
  assert.deepEqual(s.summits, ['hermann'])
  assert.equal(totalCoins(s), 4 + 14 + 12 + 6 + 20 + 20 + 20 + 22 + 4 + 10)
  assert.deepEqual(s.ore, ['5,6'])
  assert.deepEqual(s.coins, [2, 3, 4, 6])
  assert.deepEqual(s.sheep, [2, 3, 6])
  assert.equal(s.diamond, true)
  assert.equal(s.gifts.length, 1)
  assert.deepEqual(s.fish[fish], { count: 10, weight: 6000, length: 82 })
  assert.deepEqual(s.basket, {})
  assert.deepEqual(mergeJourneys(merged, a), merged)
  assert.deepEqual(mergeJourneys(merged, b), merged)
  assert.equal(totalCoins(mergeJourneys(b, a).bag), totalCoins(s))
  assert.equal(JSON.stringify([a, b]), unchanged)
})
test('Trimbøkene gir én medalje, ti topper og 200 mynter uansett rekkefølge', () => {
  const a = trip(), b = trip(), ids = peaks.map(p => p.id)
  a.bag = inventory({ summits: ids.slice(0, 9), summitDates: { haar: 1640000000000 } })
  b.bag = inventory({ summits: ids.slice(1), summitDates: { haar: 1780000000000 } })
  const merged = mergeJourneys(a, b)
  assert.equal(totalCoins(a.bag), 90)
  assert.equal(totalCoins(merged.bag), 200)
  assert.deepEqual(merged.bag.summits, ids)
  assert.equal(merged.bag.summitDates.haar, a.bag.summitDates.haar)
  assert.deepEqual(mergeJourneys(b, a).bag, merged.bag)
  assert.deepEqual(mergeJourneys(merged, a), merged)
  const target = summitTarget(peaks[3])
  assert.deepEqual(resume(waypoint(start, view, 0, target), () => true).focus, target)
})
test('Begge enheters besøk, oppdrag, skog og bruer overlever en ny innlasting', () => {
  const a = trip(), b = trip()
  const id = destinations.find((s) => s.id !== 'levanger').id
  b.visits.push(id)
  b.point.view = { ...view, yaw: 4 }
  a.bag = inventory({ cut: ['a', 'b', 'c', 'd'], bridges: [[0, 1, 2, 3]],
    grove: { sold: 1, harvested: 1 }, jobs: { gudrun: { stage: 'active', found: [0, 1] } } })
  b.bag = inventory({ cut: ['a', 'b', 'c', 'e', 'f', 'g'], bridges: [[2, 3, 0, 1], [2, 1, 4, 3]],
    bear: 'fed', jobs: { gudrun: { stage: 'active', found: [1, 2] }, bob: { stage: 'paid' } } })
  const next = mergeJourneys(a, b)
  assert.equal(next.visits.includes(id), true)
  assert.deepEqual(next.point, a.point)
  assert.deepEqual(next.bag.jobs.gudrun.found, [0, 1, 2])
  assert.equal(next.bag.jobs.bob.stage, 'paid')
  assert.equal(next.bag.bear, 'fed')
  assert.equal(next.bag.bridges.length, 2)
  assert.equal(next.bag.grove.sold, 1)
  assert.deepEqual(unbox(next), next)
})
async function diverge() {
  storage()
  const {connect, send} = mock()
  const here = trip()
  const list = (n) => Array.from({length:n}, (_, i) => i)
  here.bag = inventory({ coins: list(218), sheep: list(41), summits: [], soldGrams: 710000 })
  const store = travelStore({snapshot: () => here, connect})
  await store.sync({create:true})
  const handle = await store.displayCode(send)
  const remote = await connect(await resolveCode(handle,send))
  const pc = structuredClone(here)
  pc.point.rotation = 4
  await remote.save(pc, store.link.rev)
  here.bag.coins = list(268)
  here.bag.soldGrams = 806000
  await store.sync()
  assert.ok(store.conflict)
  return {store, handle, remote, here, pc}
}
for (const choice of ['local','cloud','merge']) {
  test('Konflikt med 1074 og 928 mynter beholder samme kode ved valg av ' + choice, async () => {
    const {store,handle,remote} = await diverge()
    const preview = store.compare()
    const expected = choice === 'cloud' ? 928 : 1074
    assert.equal(totalCoins(preview.merge.bag), 1074)
    assert.equal(await store.resolve(choice, preview), true)
    const [saved] = await remote.load()
    assert.equal(totalCoins(saved.value.bag), expected)
    assert.equal(totalCoins(read(keys.bag)), expected)
    assert.equal(read(keys.link).short, handle)
    assert.equal(read(keys.link).rev, saved.rev)
    assert.equal(read(keys.link).dirty, false)
    assert.equal(read(keys.point).rotation, choice === 'cloud' ? 4 : 2)
    assert.equal(totalCoins(read(keys.previous).value.bag), 1074)
  })
}
test('Ny lagring under sammenligning krever nytt valg og bevarer lokale funn', async () => {
  const {store, remote, pc} = await diverge()
  const preview = store.compare()
  pc.bag.coins.push(315)
  const other = await remote.save(pc, preview.rev)
  assert.equal(await store.resolve('merge',preview), false)
  assert.equal((await remote.load())[0].rev, other.rev)
  assert.equal(store.closed, false)
  assert.equal(store.conflict.rev, other.rev)
  const newer = store.compare()
  assert.equal(totalCoins(newer.merge.bag), 1075)
  assert.equal(await store.resolve('merge',newer), true)
  assert.equal(totalCoins(read(keys.bag)),1075)
})

test('Avbrutt sammenslåing og valg av utdatert skyversjon endrer ikke lokal reise', async () => {
  const { store, remote, pc, here } = await diverge()
  const before = JSON.stringify(here)
  const preview = store.compare()
  const backup = read(keys.previous)
  const next = await remote.save(pc, preview.rev)
  assert.equal(await store.resolve('cloud', preview), false)
  assert.equal(store.conflict.rev, next.rev)
  assert.equal(JSON.stringify(here), before)
  assert.equal(read(keys.previous), backup)
  assert.equal(store.closed, false)
  const second = store.compare()
  here.bag.coins.push(324)
  assert.equal(await store.resolve('merge', second), false)
  assert.equal((await remote.load())[0].rev, next.rev)
  assert.equal(totalCoins(store.compare().merge.bag), 1075)
})

test('Reisekoden er privat i QR-lenken og fjernes fra adresselinjen', () => {
  const code = makeCode()
  assert.equal(code.length, 20)
  assert.equal(normalizeCode(prettyCode(code).toLowerCase().replaceAll('-', ' ')), code)
  assert.equal(normalizeCode('O'.repeat(20)), null)
  const loc = new URL(qrLink(code))
  assert.equal(loc.origin, origin)
  assert.equal(loc.search, '')
  let path
  assert.equal(
    takeCode(loc, {
      replaceState(a, b, x) {
        path = x
      },
    }),
    code,
  )
  assert.equal(path, '/')
  assert.equal(takeCode(new URL(gameUrl)), null)
  assert.equal(takeCode(new URL(gameUrl + '#reise=feil'), { replaceState() {} }), '')
})
test('Posisjon, mål, fjelltur, ferjekai og trygg plass etter kartendring', () => {
  const free = () => true
  for (const target of [...shops, ...destinations]) {
    const point = waypoint(start, view, 1, target)
    assert.equal(resume(point, free).focus, target)
  }
  const point = waypoint(start, view, 1, { x: 1, z: 4 }, null, hike(40))
  assert.equal(resume(point, free).focus.x, 1)
  assert.equal(resume(point, free).trail, 40)
  assert.deepEqual(resume(point, free).view, view)
  assert.notDeepEqual(resume(point, (x, z) => x !== start[0] || z !== start[1]).pos, start)
  assert.equal(
    resume(point, () => false),
    null,
  )
  for (const from of [0, 1])
    assert.deepEqual(waypoint(start, view, 0, null, { from }).pos, landing(from))
  for (const invalid of [
    null,
    { pos: [1, 2] },
    { ...point, pos: [99999, 1] },
    { ...point, view: { ...view, yaw: NaN } },
  ])
    assert.equal(resume(invalid, free), null)
  assert.throws(() => unbox({ ...trip(), version: 2 }))
  const journey = trip()
  assert.match(summary(journey), /1 kirke +· +21 mynter +· +1 sau$/)
  journey.bag.per = 'search'
  assert.match(summary(journey), /1 kirke +· +1 mynt +· +1 sau$/)
})
test('Kryptert overføring tar med topplisteidentiteten, bare siste og tre tidligere utgaver beholdes', async () => {
  const { objects, requests, connect } = mock()
  const code = makeCode(),
    a = await connect(code),
    b = await connect(prettyCode(code))
  const state = trip()
  state.profile = traveler({ nick: 'Testvandrer', ...(await newPlayer()), paused: true })
  state.activityId = 'ab'.repeat(32)
  await assert.rejects(b.load(), /404/)
  let rev = null
  for (let i = 1; i <= 6; i++) {
    state.bag.coins.push(10 + i)
    ;({ rev } = await a.save(state, rev))
  }
  const history = await b.load()
  assert.deepEqual(
    history.map((r) => r.value.bag.coins.length),
    [7, 6, 5, 4],
  )
  assert.deepEqual(unbox(history[0].value), state)
  const token = JSON.parse(requests[0]).token
  const [[path, obj]] = objects
  assert.ok(!path.includes(token))
  for (const secret of [code, state.profile.key, state.profile.nick, state.activityId, 'coins', 'carrying']) {
    assert.ok(!requests.join('').includes(secret) && !obj.body.includes(secret))
  }
  const data = JSON.parse(obj.body)
  data[0].data = 'AAAA' + data[0].data.slice(4)
  obj.body = JSON.stringify(data)
  await assert.rejects(b.load())
})
test('Worker avviser feil opphav, ugyldig data, for store forespørsler og overskredet grense', async () => {
  const { env, objects } = mock()
  const post = async (body, from = origin) =>
    (await worker.fetch(new Request(endpoint, { method: 'POST', headers: { origin: from }, body }), env))
      .status
  assert.equal(await post('{}', 'https://example.org'), 403)
  assert.equal(await post('{}'), 400)
  assert.equal(await post('x'.repeat(200000)), 400)
  env.CREATES.limit = async () => ({ success: false })
  assert.equal(
    await post(JSON.stringify({ token: 'a'.repeat(64), op: 'save', base: null, data: 'a'.repeat(56) })),
    429,
  )
  assert.equal(objects.size, 0)
})
test('Ingen opplasting før samtykke, nettbrudd, gjenopptak og konflikt mellom enheter', async () => {
  storage()
  const { connect, requests } = mock()
  const state = trip()
  let offline = false
  const opts = {
    snapshot: () => state,
    connect: (code) => {
      if (offline) throw Error('offline')
      return connect(code)
    },
  }
  let first = travelStore(opts)
  first.checkpoint(true)
  await first.sync({ check: true })
  assert.equal(requests.length, 0)
  await first.sync({ create: true })
  const { code, rev } = first.link
  state.bag.coins.push(4)
  offline = true
  await assert.rejects(first.sync(), /offline/)
  assert.equal(read(keys.link).dirty, true)
  offline = false
  first = travelStore(opts)
  await first.sync()
  assert.equal(first.link.dirty, false)
  const second = await connect(code)
  await assert.rejects(second.save(state, rev), /409/)
  const latest = structuredClone(state)
  latest.bag.coins.push(5)
  await second.save(latest, first.link.rev)
  state.bag.coins.push(2)
  await first.sync()
  assert.deepEqual(first.conflict.value.bag.coins, [7, 4, 5])
  const n = requests.length
  await first.sync()
  assert.equal(requests.length, n)
  const rec = first.conflict
  first.restore(rec, { code, rev: rec.rev, at: rec.at, dirty: false })
  assert.equal(first.closed, true)
  assert.deepEqual(read(keys.previous).value.bag.coins, [7, 4, 2])
  assert.deepEqual(read(keys.bag).coins, [7, 4, 5])
  const reload = travelStore({ snapshot: () => latest, connect })
  reload.detach()
  assert.equal(read(keys.link), null)
  assert.deepEqual((await second.load())[0].value, latest)
})
test('Avbrutt svar etter lagring kan gjenopptas uten å lage en ekstra kopi', async () => {
  storage()
  const state = trip(),
    api = mock()
  let dropped = false
  const store = travelStore({
    snapshot: () => state,
    connect: (code) =>
      vault(code, async (...args) => {
        const r = await api.send(...args)
        if (dropped && r.ok) {
          dropped = false
          throw Error('network')
        }
        return r
      }),
  })
  await store.sync({ create: true })
  state.bag.coins.push(42)
  dropped = true
  await assert.rejects(store.sync(), /network/)
  await store.sync()
  assert.equal(store.conflict, null)
  assert.equal(store.link.dirty, false)
  assert.equal((await store.readCloud(store.link.code)).length, 2)
})
test('Julegavene følger reisen. Samme pakke på to enheter betaler bare én gang, også etter nyttår', () => {
  const now = Date.parse('2026-12-31T22:59:59Z')
  const a = trip(), b = trip()
  const before = totalCoins(a.bag)
  assert.equal(openPresent(a.bag, 'ukjent', now), false)
  for (const trip of [a,b]) {
    assert.ok(openPresent(trip.bag, 'vera', now))
    assert.ok(!openPresent(trip.bag, 'vera', now))
    assert.equal(totalCoins(trip.bag), before + 10)
  }
  assert.ok(openPresent(a.bag, 'levanger', now))
  assert.ok(openPresent(b.bag, 'logtun', now))
  const merged = mergeJourneys(a,b)
  assert.equal(totalCoins(merged.bag), before + 30)
  assert.deepEqual(mergeJourneys(merged,a).bag.presents, merged.bag.presents)
  assert.ok(!openPresent(merged.bag, 'ekne', now+1000))
  for (const {id} of churchTrees) openPresent(merged.bag,id,now)
  const bag = inventory({ ...merged.bag, presents: [...merged.bag.presents, 'vera', 'flere'], gifts: [{recipient:0,amount:50}] })
  assert.equal(totalCoins(bag), before+150)
  assert.equal(bag.gifts.length, 1)
  assert.deepEqual(unbox({...merged,bag}).bag.presents, bag.presents)
})

test('Sammenslåing, gjenoppretting og ny reise bruker riktig statistikk-ID', () => {
  storage()
  const a = trip(), b = trip()
  a.activityId = '12'.repeat(32)
  assert.equal(mergeJourneys(a,b).activityId, a.activityId)
  b.activityId = '34'.repeat(32)
  install(mergeJourneys(a,b), null, null)
  assert.equal(read(keys.activity), b.activityId)
  install(trip(), null, null)
  assert.equal(read(keys.activity), null)
})

test('Hvis nettleseren går tom for plass beholdes den gamle reisen', () => {
  const db = storage()
  const state = trip()
  install(state, null, null)
  const before = new Map(db)
  const set = localStorage.setItem
  localStorage.setItem = (k, v) => {
    if (k === keys.point) throw Error()
    set(k, v)
  }
  state.visits = []
  state.bag.coins = []
  state.activityId = 'ab'.repeat(32)
  assert.throws(() => install(state, null, { at: 0 }), /storage/)
  assert.deepEqual(db, before)
})

test('Åtte faste tegn fungerer med QR, mellomrom og gamle koder på samme reise', async () => {
  const { send, connect, objects, requests } = mock()
  const secret = makeCode(),
    old = await connect(secret)
  const first = await old.save(trip(), null)
  const [a, b] = await Promise.all([shortCode(secret, send), shortCode(secret, send)])
  assert.equal(a, b)
  assert.match(a, /^[A-HJ-NP-Z2-9]{8}$/)
  assert.equal(prettyCode(a), a.slice(0, 4) + '-' + a.slice(4))
  assert.equal(objects.size, 2)
  const qr = takeCode(new URL(qrLink(a)), { replaceState() {} })
  assert.equal(qr, a)
  assert.equal(await resolveCode(qr, send), secret)
  assert.equal(await resolveCode(prettyCode(a).toLowerCase().replace('-', ' '), send), secret)
  assert.equal(await resolveCode(prettyCode(secret), send), secret)
  const reloaded = await connect(await resolveCode(a, send))
  const state = trip()
  state.bag.coins.push(9)
  await reloaded.save(state, first.rev)
  const records = await old.load()
  assert.deepEqual(
    records.map((r) => r.value.bag.coins),
    [[7, 9], [7]],
  )
  const wire = JSON.parse(requests.find((r) => JSON.parse(r).op === 'register'))
  const [[path, saved]] = [...objects].filter(([k]) => k.startsWith('codes/'))
  assert.ok(!path.includes(wire.token))
  assert.ok(!saved.body.includes(wire.data))
  for (const key of [a, secret]) {
    assert.ok(!saved.body.includes(key))
    assert.ok(!requests.join('').includes(key))
  }
  await assert.rejects(vault(a, send), /code/)
  await assert.rejects(resolveCode('abc1', send), /code/)
  await assert.rejects(resolveCode('AAAAAAAA', send), /404/)
})
test('Gamle lagringer får kortkode ved visning, og brukte koder beholdes lokalt ved automatisk lagring', async () => {
  storage()
  const { send, connect, requests } = mock()
  const value = trip(),
    store = travelStore({ snapshot: () => value, connect })
  await store.sync({ create: true })
  const old = store.link.code
  assert.equal(old.length, 20)
  const orig = store.link.rev
  const code = await store.displayCode(send)
  assert.equal(store.link.rev, orig)
  assert.equal(read(keys.link).short, code)
  assert.equal(read(keys.link).code, old)
  value.bag.sheep.push(9)
  await store.sync()
  assert.notEqual(store.link.rev, orig)
  const reload = travelStore({ snapshot: () => value, connect })
  assert.equal(
    await reload.displayCode(() => {
      throw Error('offline')
    }),
    code,
  )
  assert.deepEqual(
    requests.map((r) => JSON.parse(r).op),
    ['save', 'register', 'save'],
  )
})
test('Opptatt kandidat blir aldri overskrevet, også ved to samtidige registreringer', async () => {
  const { send, env, objects } = mock()
  const token = 'b'.repeat(64)
  async function register(data) {
    const r = await send(endpoint, {
      method: 'POST',
      body: JSON.stringify({ op: 'register', token, data }),
      referrerPolicy: 'no-referrer',
    })
    return (await r.json()).data
  }
  const one = 'a'.repeat(64),
    two = 'c'.repeat(64)
  const replies = await Promise.all([register(one), register(two)])
  assert.ok([one, two].includes(replies[0]))
  assert.equal(replies[0], replies[1])
  assert.equal(await register(two), replies[0])
  assert.equal(objects.size, 1)
  const [[path, record]] = objects
  const original = record.body
  record.body = JSON.stringify({ ...JSON.parse(original), cipher: btoa('tampered') })
  const answer = await worker.fetch(
    new Request(endpoint, {
      method: 'POST',
      headers: { origin },
      body: JSON.stringify({ token, op: 'resolve' }),
    }),
    env,
  )
  assert.equal(answer.status, 503)
  assert.equal(objects.get(path), record)
})
test('Registrering og oppslag deler begrensninger, vanlig skylagring virker fortsatt', async () => {
  const { send, env, objects, connect } = mock()
  const secret = makeCode()
  env.CODES.limit = async () => ({ success: false })
  await assert.rejects(shortCode(secret, send), /429/)
  await assert.rejects(resolveCode('AAAA-BBBB', send), /429/)
  env.CODES.limit = async () => ({ success: true })
  env.CODE_TRAFFIC.limit = async () => ({ success: false })
  await assert.rejects(resolveCode('AAAA-BBBB', send), /429/)
  assert.equal(objects.size, 0)
  const v = await connect(secret)
  await v.save(trip(), null)
  assert.deepEqual((await v.load())[0].value, trip())
})
