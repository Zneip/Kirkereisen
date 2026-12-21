import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync } from 'node:crypto'
import { moderation } from '../src/score-store.js'
import { profiles, rankAdmin } from '../src/rank-admin.js'
import { visibleResults, standings, newPlayer, signedScore, verified } from '../src/rankings.js'
import { fishIds } from '../src/species.js'

function ownerPair() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  return {
    publicKey: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
    file: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  }
}
function collection() {
  const { publicKey, file } = ownerPair()
  const records = []
  const send = async (url, opts) => {
    assert.ok(url.startsWith('./.herenow/data/moderation'))
    if (!opts) {
      const page = Number(new URL(url, 'https://example.org/').searchParams.get('cursor'))
      return { records: records.slice(page, page + 1), nextCursor: page + 1 < records.length ? String(page + 1) : null }
    }
    assert.equal(opts.method, 'POST')
    const data = JSON.parse(opts.body)
    assert.deepEqual(Object.keys(data).sort(), ['player', 'proof', 'removed', 'revision'])
    const record = { id: String(records.length + 1), data }
    records.unshift(record)
    return { record }
  }
  return { owner: moderation(publicKey, send), file, records }
}

test('Eier kan fjerne og gjenopprette én spiller fra alle kategorier på tvers av sider og nye resultater', async () => {
  const { owner, file, records } = collection()
  await assert.rejects(owner.unlock('5859'))
  await assert.rejects(owner.unlock(ownerPair().file))
  const signer = await owner.unlock(file)
  const a = { ...(await newPlayer()), nick: 'Test' }, b = { ...(await newPlayer()), nick: 'Test' }
  const stats = { ...Object.fromEntries(fishIds.map(id => [id.toLowerCase(), 0])),
    coins: 400, gifts: 300, sheep: 56, laks: 10200 }
  const rows = [await signedScore(a, stats), await signedScore(b, stats),
    await signedScore({ ...a, nick: 'Før' }, { ...stats, coins: 500, sheep: 50 })]
  assert.ok(await verified(rows[0]))
  assert.equal(profiles(rows).length, 2)
  assert.equal(profiles(rows)[0].coins, 500)
  assert.equal(profiles(rows)[0].nick, 'Test')
  const change = await owner.change(signer, a.player)
  assert.equal(records.length, 1)
  const first = records[0]
  for (const patch of [{ player: b.player }, { removed: false }, { revision: 900 }, { proof: 'x'.repeat(88) }])
    records.unshift({ data: { ...first.data, ...patch } })
  rows.unshift(await signedScore({ ...a, nick: 'Nytt' }, { ...stats, coins: 800 }))
  for (const category of ['coins', 'gifts', 'sheep', 'laks']) {
    const shown = standings(visibleResults(rows, await owner.read()), category)
    assert.deepEqual(shown.map(r => r.player), [b.player])
  }
  await assert.rejects(owner.change(signer, a.player), /Endret/)
  await owner.change(signer, a.player, change.get(a.player))
  records.unshift(first)
  assert.deepEqual(visibleResults(rows, await owner.read()), rows)
})

test('Administrasjon i prøvemenyen krever fil og bekreftelse, kan angres og låses ved lukking', async (t) => {
  const { owner, file, records } = collection()
  const nodes = new Map()
  const element = () => ({
    children: [], setAttribute() {}, focus() {},
    append(...items) { this.children.push(...items) },
    replaceChildren(...items) { this.children = items },
  })
  const $ = (id) => {
    if (!nodes.has(id)) nodes.set(id, element())
    return nodes.get(id)
  }
  for (const [k, v] of Object.entries({ location: { origin: 'https://reise.kirkepass.no' }, document: { createElement: element } })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { value: v, configurable: true })
    t.after(() => old ? Object.defineProperty(globalThis, k, old) : delete globalThis[k])
  }
  const { player } = await newPlayer()
  const rows = [{ player, nick: 'Prøve', coins: 43, sheep: 12, gifts: 0 }]
  const ui = rankAdmin($, owner, async () => rows)
  ui.start()
  const choose = async (value) => {
    $('ownerFile').files = [{ size: value.length, text: async () => value }]
    await $('ownerFile').onchange()
  }
  await choose('feil')
  assert.ok($('adminList').hidden)
  await choose(file)
  const select = () => $('adminList').children[0].children[1].onclick()
  $('adminSearch').value = 'Annen'
  $('adminSearch').oninput()
  assert.equal($('adminList').children.length, 0)
  $('adminSearch').value = 'prø'
  $('adminSearch').oninput()
  select()
  $('adminCancel').onclick()
  assert.equal(records.length, 0)
  select()
  await Promise.all([$('adminApply').onclick(), $('adminApply').onclick()])
  assert.equal(records.length, 1)
  assert.equal($('adminList').children.length, 0)
  $('adminRemoved').onclick()
  select()
  await $('adminApply').onclick()
  assert.equal(records.length, 2)
  assert.equal(records[0].data.removed, false)
  $('adminActive').onclick()
  select()
  ui.reset()
  await $('adminApply').onclick()
  assert.equal(records.length, 2)
  assert.ok($('adminList').hidden)
  assert.equal($('adminList').children.length, 0)
})
