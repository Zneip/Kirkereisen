import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inventory, totalCoins, record, give } from '../src/collection.js'
import { shops, shopAt, quote, sellCatch, sellGold, oreTotal } from '../src/market.js'
import { fishIds } from '../src/species.js'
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
test('Navn, artsgrenser, signering og topplister for ulike spillere med samme navn', async () => {
  const cfg = JSON.parse(readFileSync('src/site-data.json')).collections.scores
  assert.deepEqual(
    Object.keys(stats).map((f) => cfg.fields[f].maximum),
    limits,
  )
  assert.equal(nickname('  Røye  4 '), 'Røye 4')
  for (const bad of ['', '<b>', 'Knut@nr.no', 'A12345678', '90-8', 'for langt navn på 18'])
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
test('Kun aktiv deling på den ordinære reisen sender resultater. Pause og tomt navn respekteres.', async (t) => {
  const saved = new Map(),
    nodes = new Map(),
    writes = []
  const element = () => ({
    append() {},
    replaceChildren() {},
    setAttribute() {},
    showModal() {
      this.open = true
    },
  })
  let trial = false,
    score = { ...stats }
  const $ = (id) => {
    if (!nodes.has(id)) nodes.set(id, element())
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
  const list = rankings(
    { $, release() {}, note() {} },
    () => score,
    () => trial,
  )
  list.prepareName()
  assert.ok(list.acceptName())
  list.changed()
  await $('rankReload').onclick()
  assert.equal(writes.length, 0)
  $('coinNick').value = 'Turvenn'
  assert.ok(list.acceptName())
  for (let i = 0; i < 100 && !writes.length; i++) await new Promise((r) => setTimeout(r, 10))
  assert.equal(writes.length, 1)
  assert.ok(await verified(writes[0]))
  trial = true
  list.prepareName()
  assert.equal($('coinName').hidden, true)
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
