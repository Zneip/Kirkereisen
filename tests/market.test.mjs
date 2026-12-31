import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { recordFlight } from '../src/flight/log.js'
import { inventory, leaderboardScores, silverCoins, totalCoins, record, give } from '../src/collection.js'
import { shops, shopAt, quote, sellCatch, sellGold, oreTotal } from '../src/market.js'
import { courses as flights, defaults } from '../src/flight/courses.js'
import { kayakField, kayakTarget } from '../src/kayak/log.js'
import { manualRegattaField, regattaField, regattaTarget } from '../src/regatta/log.js'
import { fishIds, species } from '../src/species.js'
import {
  nickname,
  newPlayer,
  verified,
  signedScore,
  standings,
  readResults,
  limits,
  rankings,
} from '../src/rankings.js'

test('Fisk har samme pris i tre kommuner og restvekten overlever lagring og flere salg', () => {
  const s = inventory({ fish: { Torsk: { count: 1, length: 93, weight: 8200 } } })
  assert.equal(sellCatch(s), null)
  record(s, { species: 'Torsk', weight: 5400, length: 79 })
  record(s, { species: 'Abbor', weight: 355, length: 29 })
  assert.equal(quote(s).grams, 5755)
  const sold = inventory(JSON.parse(JSON.stringify(s)))
  assert.equal(sellCatch(sold).coins, 5)
  assert.equal(sellCatch(sold), null)
  assert.equal(sold.fish.Torsk.weight, 8200)
  const later = inventory(sold)
  record(later, { species: 'Abbor', weight: 240, length: 25 })
  assert.equal(sellCatch(later).coins, 0)
  record(later, { species: 'Abbor', weight: 210, length: 24 })
  assert.deepEqual(sellCatch(later), { grams: 210, count: 1, credit: 995, coins: 1, left: 205 })
  assert.equal(totalCoins(later), 6)
  assert.equal(later.fish.Abbor.count, 3)
  for (const shop of shops) assert.equal(shopAt([shop.x, shop.z]), shop)
  assert.equal(new Set(shops.map((s) => s.name)).size, 6)
})
test('Antall usolgte gullklumper tilsvarer myntene hos gullsmeden på tvers av flere steiner', () => {
  const bag = inventory({
    gold: { '1,2': 5, '3,4': 17, '5,6': 25 },
    ore: ['1,2', '5,6'],
  })
  assert.equal(totalCoins(bag), 17)
  assert.equal(oreTotal(bag), 30)
  assert.equal(sellGold(bag), 30)
  assert.equal(oreTotal(bag), 0)
  assert.equal(totalCoins(inventory(bag)), 47)
})

test('Tidligere gull er utbetalt og nye funn gir mynter og kollekt først ved salg', () => {
  const s = inventory({
    gold: { '3,1': 25, '5,3': 25, '1,4': 20, '2,4': 25 },
    ore: ['2,4', '2,4', 'x'],
    gifts: [{ recipient: 1, amount: 50 }],
  })
  assert.equal(totalCoins(s), 70)
  assert.equal(sellGold(s), 25)
  assert.equal(sellGold(inventory(s)), 0)
  assert.equal(give(s, 1), false)
  record(s, { species: 'Torsk', weight: 5100, length: 78 })
  sellCatch(s)
  assert.equal(give(s, 2), true)
  assert.equal(totalCoins(inventory(s)), 100)
  assert.equal(inventory(s).gifts.length, 2)
})
const stats = {
  coins: 58,
  gifts: 50,
  sheep: 9,
  ...Object.fromEntries(fishIds.map((id) => [id.toLowerCase(), 0])),
  torsk: 8200,
}
test('Delt myntvisning, medalje og større gaver bevarer rangeringen fra eldre reiser', async () => {
  const coins = n => Array.from({length:n}, (_,i) => i)
  const a = inventory({ coins: coins(400), borge: true, gold: { '1,2': 25 }, soldGrams: 58300 })
  const b = inventory({ coins: coins(500), masterSeen: true })
  assert.equal(silverCoins(a), 103)
  assert.equal(silverCoins(b), 0)
  assert.ok(give(a, 2, 500))
  const old = [503, 500]
  const rows = await Promise.all([a, b].map(async (bag, i) => {
    assert.equal(totalCoins(inventory(bag)), old[i])
    return signedScore({ ...(await newPlayer()), nick: i ? 'Mia' : 'Ole' }, {
      ...stats, coins: totalCoins(bag), gifts: i ? 0 : 500,
    })
  }))
  assert.deepEqual(standings(rows.reverse(), 'coins').map(r => r.value), old)
  assert.deepEqual(standings(rows, 'gifts').map(r => r.value), [500])
})

test('Navn, artsgrenser, signering og topplister for ulike spillere med samme navn', async () => {
  const cfg = JSON.parse(readFileSync('src/site-data.json')).collections.scores
  assert.deepEqual(
    Object.keys(stats).map((f) => cfg.fields[f].maximum),
    limits,
  )
  assert.equal(nickname('  Røye  4 '), 'Røye 4')
  assert.equal(nickname(' Åse '), 'Åse')
  for (const bad of ['', 'A', ' Jo ', 'A B', ' A   ', '<b>', 'Knut@nr.no', 'A12345678', '90-8', 'for langt navn på 18'])
    assert.equal(nickname(bad), '')
  const a = { ...(await newPlayer()), nick: 'Fisker' }
  const b = { ...(await newPlayer()), nick: 'Fisker' }
  const p = await signedScore(a, stats)
  const q = await signedScore(a, { ...stats, sheep: 10 })
  const r = await signedScore(b, { ...stats, coins: 105, gifts: 100, torsk: 2500 })
  assert.ok(await verified(p))
  assert.equal('key' in p, false)
  for (const patch of [
    { coins: 999 },
    { proof: '' },
    { player: r.player },
    { nick: 'Hallais' },
    { torsk: 36731 },
  ]) {
    assert.equal(await verified({ ...p, ...patch }), false)
  }
  await assert.rejects(signedScore(a, { ...stats, gifts: 100 }))
  const rows = await readResults(async (url) =>
    url.includes('cursor=to')
      ? { records: [{ data: p }, { data: { ...p, coins: 900 } }] }
      : { records: [{ data: q }, { data: r }], nextCursor: 'to' },
  )
  assert.equal(rows.length, 3)
  for (const [field, winner] of [
    ['coins', r],
    ['gifts', r],
    ['sheep', q],
    ['torsk', p],
  ]) {
    const ranked = standings(rows, field)
    assert.equal(ranked.length, 2)
    assert.equal(ranked[0].player, winner.player)
  }
  assert.deepEqual(standings(rows, 'hyse'), [])
})
function mockBoard(t) {
  const saved = new Map(),
    nodes = new Map(),
    writes = []
  const element = (tag) => ({
    tag,
    focus() {},
    close() { this.open = false },
    children: [],
    prepend(...items) { this.children.unshift(...items) },
    append(...items) { this.children.push(...items) },
    replaceChildren(...items) { this.children = items },
    setAttribute(key, value) { this[key] = value },
    showModal() {
      this.open = true
    },
  })
  const $ = (id) => {
    if (!nodes.has(id)) nodes.set(id, { ...element(), id })
    return nodes.get(id)
  }
  for (const [name, value] of Object.entries({
    location: { protocol: 'https:' },
    document: { addEventListener() {}, createElement: element },
    addEventListener() {},
    localStorage: { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) },
    fetch: async (url, options) => {
      if (options.method === 'POST') {
        writes.push(JSON.parse(options.body))
        return { ok: true, json: async () => ({ record: { id: 'abc' } }) }
      }
      return { ok: true, json: async () => ({ records: writes.map((data) => ({ data })) }) }
    },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
  }
  return { $, saved, writes }
}
test('Et gammelt kort navn må oppdateres. Identiteten og privat deling bevares', async t => {
  const { $, saved, writes } = mockBoard(t)
  const key = 'kirkereisen.toppliste.v1'
  const old = { ...(await newPlayer()), nick: 'Bo', paused: true }
  saved.set(key, JSON.stringify(old))
  const board = rankings({ $, release() {} }, () => stats, () => false)
  assert.ok(board.waiting)
  board.welcome()
  assert.equal($('welcomeNick').value, old.nick)
  assert.equal($('welcomeShare').checked, false)
  for (const nick of ['', 'Å', 'A B', 'Bob']) {
    $('welcomeNick').value = nick
    await $('welcomeForm').onsubmit({ preventDefault() {} })
    assert.equal(board.waiting, nick !== 'Bob')
  }
  assert.deepEqual(JSON.parse(saved.get(key)), { ...old, nick: 'Bob' })
  assert.deepEqual(writes, [])
  assert.ok(!rankings({ $ }, () => stats, () => false).waiting)
})

test('Løp viser fem uavhengige lister med raskeste tid, delt plass og start i begge ender', async t => {
  const { $, writes } = mockBoard(t)
  const anna = { ...(await newPlayer()), nick: 'Anna' }
  const old = await signedScore(anna, stats)
  const best = await signedScore(anna, { ...stats, sheep: 57, runstiklestad: 3250 })
  assert.ok(await verified(old) && await verified(best))
  assert.ok(!await verified({ ...old, runstiklestad: 3250 }))
  assert.ok(!await verified({ ...best, runstiklestad: 3100 }))
  assert.ok(!await verified({ ...best, runstiklestad: undefined }))
  await assert.rejects(signedScore(anna, { ...stats, runstiklestad: 15 }))
  writes.push(old, best, await signedScore(anna, { ...stats, runstiklestad: 3456 }))
  for (let i = 0; i < 11; i++)
    writes.push(await signedScore({ ...(await newPlayer()), nick: 'Birk ' + i }, { ...stats, runstiklestad: 3250 + 100*i }))
  const goals = []
  $('ranks').close = () => {}
  rankings({ $, navigate: end => goals.push(end) }, () => ({ ...stats, runtautra: 32345 }), () => false)
  $('rankTab4').onclick()
  const groups = $('runRanks').children
  assert.equal(groups.length, 5)
  const text = el => el.children.map(c => c.textContent)
  assert.deepEqual(text(groups[1].children[0]), ['Tautra – Vera', 'Din tid', '5:23,45'])
  groups[0].open = true
  await $('rankReload').onclick()
  assert.deepEqual(text(groups[0].children[0]), ['Stiklestad – Okkenhaug', 'Delt førsteplass', '0:32,50'])
  const entries = groups[0].children[1].children[0].children
  assert.equal(entries.length, 10)
  assert.deepEqual(entries.slice(0,3).map(text), [
    ['1.', 'Anna', '0:32,50'], ['1.', 'Birk 0', '0:32,50'], ['3.', 'Birk 1', '0:33,50'],
  ])
  assert.ok(groups[0].open && !groups[1].open)
  for (const button of groups[2].children.at(-1).children) button.onclick()
  assert.deepEqual(goals.map(g => g.startLine), ['Stokkvola', 'Hermannssnasa'])
  assert.deepEqual(standings([old, best], 'sheep').map(r => r.value), [57])
})

test('Hangglider bruker fire valgfrie tidsfelt som kan kombineres med løp og eldre resultater', async () => {
  const schema = JSON.parse(readFileSync('src/site-data.json')).collections.scores.fields
  const pilot = { ...(await newPlayer()), nick: 'Ingrid' }
  const old = await signedScore(pilot, { ...stats, runstiklestad: 2900 })
  const times = {}
  for (const c of flights) {
    const field = c.scoreField
    const max = (c.seconds + c.rings * defaults.bonus) * 100
    assert.deepEqual(schema[field], { type: 'integer', minimum: 1, maximum: max })
    assert.ok(!await verified({ ...old, [field]: max }))
    for (const invalid of [1, -2, 31.25, max+1])
      await assert.rejects(signedScore(pilot, { ...stats, [field]: invalid }))
    times[field] = max
  }
  const full = await signedScore(pilot, { ...stats, ...times, runstiklestad: 2900 })
  assert.ok(await verified(old) && await verified(full))
  for (const f of Object.keys(times)) {
    assert.ok(!await verified({ ...full, [f]: times[f] - 1 }))
    assert.ok(!await verified({ ...full, [f]: undefined }))
  }
})

test('Sluttid med tillegg slår en langsommere feilfri runde i begge topplistene', async () => {
  const me = { ...(await newPlayer()), nick: 'Ine' }
  const course = flights[0]
  const bag = inventory({ flight: { perfect: { flyhaar: 3400 } }, kayakPerfect: 8100 })
  const before = await signedScore(me, leaderboardScores(bag))
  const attempt = (elapsed, hits) => recordFlight(bag, course, { status: 'finish', practice: true, elapsed, hits })
  assert.equal(before.flyhaar, 3400)
  assert.equal(before[kayakField], 8100)
  assert.ok(!attempt(29, 6).rankBest) // 29 + 6 = 35
  assert.ok(attempt(30.21, 7).rankBest) // 30,21 + 3 = 33,21
  assert.ok(!attempt(33.50, 8).rankBest)
  bag.kayak = 7932
  const after = await signedScore(me, leaderboardScores(inventory(bag)))
  assert.ok(await verified(before) && await verified(after))
  for (const rows of [[before, after], [after, before]]) {
    assert.deepEqual(standings(rows, 'flyhaar').map(row => row.value), [3321])
    assert.deepEqual(standings(rows, kayakField).map(row => row.value), [7932])
  }
})

test('Hangglider viser topp ti per løype, delt plass, egen tid og vei til rampen', async t => {
  const { $, writes } = mockBoard(t)
  const a = { ...(await newPlayer()), nick: 'Anna' }
  const b = { ...(await newPlayer()), nick: 'Birk' }
  writes.push(await signedScore(a, { ...stats, flyhaar: 3117, flyhaervolav2: 3001 }))
  writes.push(await signedScore(a, { ...stats, flyhaar: 3244 }))
  writes.push(await signedScore(b, { ...stats, flyhaar: 3117, flyhaervolav2: 2850 }))
  for (let i = 0; i < 10; i++)
    writes.push(await signedScore({ ...(await newPlayer()), nick: 'Else ' + i }, { ...stats, flyhaar: 3200 + i }))
  const targets = []
  rankings({ $, navigate: end => targets.push(end) }, () => ({ ...stats, flyhaar: 3654 }), () => false)
  $('rankTab5').onclick()
  const groups = $('flightRanks').children
  assert.equal(groups.length, 4)
  assert.equal($('rankTab5')['aria-pressed'], 'true')
  assert.ok($('rankTable').hidden && $('runRanks').hidden && !$('flightRanks').hidden)
  const text = node => node.children.map(child => child.textContent)
  assert.deepEqual(text(groups[0].children[0]), ['Hårskallen', 'Din tid', '36,54 s'])
  groups[0].open = true
  await $('rankReload').onclick()
  assert.ok(groups[0].open)
  assert.deepEqual(text(groups[0].children[0]), ['Hårskallen', 'Delt førsteplass', '31,17 s'])
  const entries = groups[0].children[1].children[0].children
  assert.equal(entries.length, 10)
  assert.deepEqual(entries.slice(0,3).map(text), [
    ['1.', 'Anna', '31,17 s'], ['1.', 'Birk', '31,17 s'], ['3.', 'Else 0', '32,00 s'],
  ])
  assert.deepEqual(text(groups[1].children[0]), ['Hærvola', 'Birk', '28,50 s'])
  assert.deepEqual(text(groups[2].children[0]), ['Storhavren','Ingen tider ennå'])
  assert.match(groups[0].children[2].textContent, /36,54 s/)
  for (const group of groups) group.children.at(-1).children[0].onclick()
  assert.deepEqual(targets.map(s => s.peak), flights.map(c => c.peak.id))
  $('rankTab4').onclick()
  assert.ok($('flightRanks').hidden && !$('runRanks').hidden)
})

test('Kajakktid er valgfri for gamle signerte rader og kan deles sammen med løp og hangglider', async () => {
  const fields = JSON.parse(readFileSync('src/site-data.json')).collections.scores.fields
  assert.deepEqual(fields[kayakField], { type: 'integer', minimum: 3000, maximum: 8640000 })
  const pilot = { ...(await newPlayer()), nick: 'Elvevenn' }
  const other = { ...stats, runstiklestad: 4415, flyhaar: 3117 }
  const old = await signedScore(pilot, other)
  const complete = await signedScore(pilot, { ...other, [kayakField]: 7021 })
  assert.ok(await verified(old) && await verified(complete))
  assert.ok(!await verified({ ...old, [kayakField]: 7021 }))
  assert.ok(!await verified({ ...complete, [kayakField]: undefined }))
  assert.ok(!await verified({ ...complete, [kayakField]: 7019 }))
  for (const bad of [0, 2999, 7000.5, '7021', 8640001])
    await assert.rejects(signedScore(pilot, { ...stats, [kayakField]: bad }))
})

test('Kajakk viser topp ti, én tid per spiller, delt plass, egen tid og veien til brua', async t => {
  const { $, saved, writes } = mockBoard(t)
  const me = { ...(await newPlayer()), nick: 'Ada', paused: true }
  saved.set('kirkereisen.toppliste.v1', JSON.stringify(me))
  const goals = []
  let racing = false
  const board = rankings({ $, release() {}, racing: () => racing, navigate: p => goals.push(p) },
    () => ({ ...stats, [kayakField]: 8045 }), () => false)
  $('rankTab6').onclick()
  await $('rankReload').onclick()
  assert.equal($('rankTab6')['aria-pressed'], 'true')
  assert.ok(!$('rankEmpty').hidden && !$('kayakRanks').hidden && $('flightRanks').hidden)
  assert.match($('kayakBest').textContent, /1:20,45/)
  writes.push(await signedScore(me, { ...stats, [kayakField]: 8045 }))
  writes.push(await signedScore({ ...me, nick: 'Gammelt' }, { ...stats, [kayakField]: 9999 }))
  for (let i = 0; i < 11; i++)
    writes.push(await signedScore({ ...(await newPlayer()), nick: 'Bente ' + i },
      { ...stats, [kayakField]: 8045 + i }))
  await $('rankReload').onclick()
  assert.ok($('rankEmpty').hidden && !$('rankTable').hidden)
  const entries = $('rankRows').children
  assert.equal(entries.length, 10)
  assert.deepEqual(entries.slice(0, 3).map(row => row.children.map(td => td.textContent)), [
    ['1.', 'Ada (du)', '1:20,45'], ['1.', 'Bente 0', '1:20,45'], ['3.', 'Bente 1', '1:20,46'],
  ])
  $('kayakRoute').onclick()
  assert.deepEqual(goals, [kayakTarget])
  racing = true
  $('rankTab6').onclick()
  assert.ok($('kayakRoute').hidden)
  $('kayakRoute').onclick()
  assert.equal(goals.length, 1)
  $('rankTab5').onclick()
  assert.ok($('kayakRanks').hidden && !$('flightRanks').hidden)
  await board.openKayak()
  assert.ok($('ranks').open && !$('kayakRanks').hidden && $('kayakRoute').hidden)
  assert.equal(writes.length, 13)
})

test('Regatta kan deles sammen med eldre løp, fly- og kajakktider uten å endre gamle resultater', async () => {
  const fields = JSON.parse(readFileSync('src/site-data.json')).collections.scores.fields
  assert.deepEqual(fields[regattaField], { type: 'integer', minimum: 5000, maximum: 8640000 })
  assert.deepEqual(fields[manualRegattaField], fields[regattaField])
  const player = { ...(await newPlayer()), nick: 'Vind' }
  const previous = { ...stats, runstiklestad: 4415, flyhaar: 3117, [kayakField]: 7052 }
  const old = await signedScore(player, previous)
  const current = await signedScore(player, { ...previous, [regattaField]: 13312 })
  assert.ok(await verified(old) && await verified(current))
  assert.ok(!await verified({ ...old, [regattaField]: 13312 }))
  assert.ok(!await verified({ ...current, [regattaField]: 13311 }))
  assert.ok(!await verified({ ...current, [regattaField]: undefined }))
  assert.ok(!(regattaField in leaderboardScores(inventory())))
  assert.ok(!(manualRegattaField in leaderboardScores(inventory({ regatta: 13312 }))))
  const manual = await signedScore(player, { ...previous, [manualRegattaField]: 13312 })
  assert.ok(await verified(manual))
  assert.ok(!await verified({ ...manual, proof: current.proof }))
  assert.ok(!await verified({ ...manual, [manualRegattaField]: 13311 }))
  assert.ok(!await verified({ ...current, [manualRegattaField]: 13312 }))
  for (const bad of [0, 4999, 7300.5, '12300', 8640001]) {
    await assert.rejects(signedScore(player, { ...stats, [regattaField]: bad }))
    await assert.rejects(signedScore(player, { ...stats, [manualRegattaField]: bad }))
  }
})

test('Regatta viser ti spillere, delt plass og vei til båten. Prøvespill deler ingen tider', async (t) => {
  const { $, saved, writes } = mockBoard(t)
  const me = { ...(await newPlayer()), nick: 'Ada', paused: false }
  saved.set('kirkereisen.toppliste.v1', JSON.stringify(me))
  const bag = inventory({ regatta: 12564, regattaManual: 14903 })
  let trial = true, racing = false
  const goals = []
  const board = rankings({ $, release() {}, racing: () => racing, navigate: target => goals.push(target) },
    () => leaderboardScores(bag), () => trial)
  await board.openRegatta()
  assert.ok(!$('regattaRanks').hidden && $('kayakRanks').hidden && $('regattaRoute').hidden)
  assert.equal($('rankTitle').textContent, 'Ytterøy rundt')
  assert.ok(!$('rankEmpty').hidden && !writes.length)
  $('rankClose').onclick()
  trial = false
  await board.openRegatta()
  assert.equal(writes.length, 1)
  assert.equal(writes[0][regattaField], 12564)
  assert.equal(writes[0][manualRegattaField], 14903)
  assert.equal($('rankTab7')['aria-pressed'], 'true')
  assert.equal($('regattaManual')['aria-pressed'], 'true')
  assert.match($('regattaRule').textContent, /fra startsignal til mål/)
  assert.match($('regattaBest').textContent, /2:29,03/)
  $('regattaAuto').onclick()
  assert.match($('regattaRule').textContent, /hele eller deler av regattaen/)
  assert.equal($('regattaManual')['aria-pressed'], 'false')
  assert.match($('regattaBest').textContent, /2:05,64/)
  writes.push(await signedScore({ ...me, nick: 'Før' }, { ...stats, [regattaField]: 13321, [manualRegattaField]: 15100 }))
  writes.push(await signedScore({ ...(await newPlayer()), nick: 'Fokk' }, { ...stats, [manualRegattaField]: 12501 }))
  for (let i = 0; i < 11; i++)
    writes.push(await signedScore({ ...(await newPlayer()), nick: 'Bris ' + i },
      { ...stats, [regattaField]: 12564 + i }))
  await $('rankReload').onclick()
  const rows = $('rankRows').children
  assert.equal(rows.length, 10)
  assert.deepEqual(rows.slice(0, 3).map(row => row.children.map(td => td.textContent)), [
    ['1.', 'Ada (du)', '2:05,64'], ['1.', 'Bris 0', '2:05,64'], ['3.', 'Bris 1', '2:05,65'],
  ])
  assert.ok(!$('rankTable').hidden && $('rankEmpty').hidden)
  $('regattaManual').onclick()
  assert.deepEqual($('rankRows').children.map(row => row.children.map(td => td.textContent)), [
    ['1.', 'Fokk', '2:05,01'], ['2.', 'Ada (du)', '2:29,03'],
  ])
  $('rankClose').onclick()
  await board.openRegatta(true)
  assert.equal($('regattaAuto')['aria-pressed'], 'true')
  assert.equal($('rankRows').children.length, 10)
  $('rankClose').onclick()
  await board.openKayak()
  assert.ok($('regattaRanks').hidden && !$('kayakRanks').hidden)
  assert.equal($('rankRows').children.length, 0)
  $('rankClose').onclick()
  // The route button is available only from the book, outside a race.
  await $('openRanks').onclick()
  racing = true
  $('rankTab7').onclick()
  assert.ok($('regattaRoute').hidden)
  $('regattaRoute').onclick()
  assert.deepEqual(goals, [])
  racing = false
  $('rankTab7').onclick()
  assert.ok(!$('regattaRoute').hidden)
  $('regattaRoute').onclick()
  assert.deepEqual(goals, [regattaTarget])
})

test('Fisketoppen viser opptil ti fiskere per art, delt plass, egen rekord og tomme lister', async (t) => {
  const { $, saved, writes } = mockBoard(t)
  const me = { ...(await newPlayer()), nick: 'Lin', paused: true }
  saved.set('kirkereisen.toppliste.v1', JSON.stringify(me))
  writes.push(await signedScore(me, { ...stats, torsk: 8000, abbor: 675 }))
  writes.push(await signedScore({ ...me, nick: 'Før' }, stats))
  for (let i = 0; i < 11; i++) {
    const other = { ...(await newPlayer()), nick: 'Venner ' + i }
    writes.push(await signedScore(other, { ...stats, torsk: 8200 - i * 100 }))
  }
  rankings({ $ }, () => stats, () => false)
  $('rankTab3').onclick()
  assert.ok($('fishRanks').hidden)
  await $('rankReload').onclick()
  assert.ok(!$('fishRanks').hidden && $('rankTable').hidden)
  const groups = $('fishRanks').children
  const text = (row) => row.children.map(c => c.textContent)
  assert.deepEqual(groups.map(d => text(d.children[0])[0]), fishIds.map(id => species[id].name))
  assert.ok(groups.every(d => d.tag === 'details' && !d.open && d.children[0].tag === 'summary'))
  const cod = groups[0], perch = groups.at(-1)
  assert.deepEqual(text(cod.children[0]), ['Torsk', 'Delt førsteplass', '8,2 kg'])
  const entries = cod.children[1].children[0].children
  assert.equal(entries.length, 10)
  assert.deepEqual(entries.slice(0, 3).map(text), [
    ['1.', 'Lin (du)', '8,2 kg'],
    ['1.', 'Venner 0', '8,2 kg'],
    ['3.', 'Venner 1', '8,1 kg'],
  ])
  assert.equal(entries[1].class, 'winner')
  assert.deepEqual(text(perch.children[0]), ['Abbor', 'Lin (du)', '675 g'])
  assert.equal(perch.children[1].children[0].children.length, 1)
  assert.match(groups[1].children[1].textContent, /Ingen/)
  cod.open = perch.open = true
  $('rankTab0').onclick()
  assert.ok($('fishRanks').hidden && !$('rankTable').hidden)
  assert.equal($('rankRows').children.length, 10)
  $('rankTab3').onclick()
  writes.unshift(await signedScore(me, { ...stats, torsk: 9200 }))
  await $('rankReload').onclick()
  assert.equal($('fishRanks').children.length, fishIds.length)
  assert.ok(cod.open && perch.open)
  assert.deepEqual(text(cod.children[0]), ['Torsk', 'Lin (du)', '9,2 kg'])
})
test('En ny spiller kan velge bort topplisten før start og beholder valget etter omlasting', async t => {
  const { $, saved, writes } = mockBoard(t)
  const create = () => rankings({ $, release() {} }, () => stats, () => false)
  const list = create()
  list.welcome()
  assert.equal($('welcomeShare').checked, true)
  $('welcomeShare').checked = false
  $('welcomeNick').value = 'Ola'
  await $('welcomeForm').onsubmit({ preventDefault() {} })
  assert.equal(JSON.parse(saved.get('kirkereisen.toppliste.v1')).paused, true)
  const again = create()
  again.welcome(true)
  assert.ok(!again.waiting && !$('welcome').open)
  await $('rankReload').onclick()
  assert.deepEqual(writes, [])
})

test('En eldre reise uten profil og en lokal spillfil får ingen automatisk deling', t => {
  const { $ } = mockBoard(t)
  const create = () => rankings({ $, release() {} }, () => stats, () => false)
  create().welcome(true)
  assert.equal($('welcomePublic').hidden, false)
  assert.equal($('welcomeShare').checked, false)
  $('welcome').close()
  globalThis.location.protocol = 'file:'
  create().welcome()
  assert.equal($('welcomePublic').hidden, true)
  assert.equal($('welcomeShare').checked, false)
})

test('Start krever tre tegn. Nye spillere deler som standard først etter bekreftet navn.', async (t) => {
  const { $, writes } = mockBoard(t)
  let trial = false,
    score = { ...stats }
  const list = rankings(
    { $, release() {}, note() {} },
    () => score,
    () => trial,
  )
  list.welcome()
  assert.ok(list.waiting)
  assert.equal($('welcomePublic').hidden, false)
  assert.equal($('welcomeShare').checked, true)
  const submit = () => $('welcomeForm').onsubmit({ preventDefault() {} })
  for (const nick of ['', ' Ab ', 'T  ']) {
    $('welcomeNick').value = nick
    await submit()
    assert.ok($('welcome').open && list.waiting)
  }
  list.changed()
  await $('rankReload').onclick()
  assert.equal(writes.length, 0)
  $('welcomeNick').value = 'Turvenn'
  await submit()
  assert.ok(!list.waiting && !$('welcome').open)
  for (let i = 0; i < 100 && !writes.length; i++) await new Promise((r) => setTimeout(r, 10))
  assert.equal(writes.length, 1)
  assert.ok(await verified(writes[0]))
  trial = true
  list.welcome()
  assert.equal($('welcome').open, false)
  score = { ...stats, coins: 425 }
  list.changed()
  await $('rankReload').onclick()
  assert.equal(writes.length, 1)
  trial = false
  score = { ...stats, coins: 72 }
  list.changed()
  await $('rankReload').onclick()
  assert.equal(writes.length, 2)
  assert.equal(writes[1].coins, 72)
  $('rankPause').onclick()
  score = { ...stats, coins: 90 }
  list.changed()
  await $('rankReload').onclick()
  assert.equal(writes.length, 2)
})
