import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import worker from '../cloud/worker.mjs'
import { serviceUrl } from '../src/game-origins.js'
import { message } from '../src/moderation-protocol.js'
import { moderation } from '../src/score-store.js'
import { profiles, rankAdmin } from '../src/rank-admin.js'
import { visibleResults, standings, newPlayer, signedScore, verified } from '../src/rankings.js'
import { fishIds } from '../src/species.js'

function ownerPair() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  return {
    publicKey: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
    privateKey,
  }
}
function collection() {
  const { publicKey, privateKey } = ownerPair(), legacy = ownerPair()
  const allow = { limit: async () => ({ success: true }) }
  let state, version
  const env = {
    ADMIN_PIN: '246813',
    ADMIN_SIGNING_KEY: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
    REQUESTS: allow, ADMIN_ATTEMPTS: allow,
    SAVES: {
      async get(path) {
        assert.equal(path, 'admin/access-v1')
        const data = state
        return data && { httpEtag: version, json: async () => JSON.parse(data) }
      },
      async put(path, data, { onlyIf }) {
        assert.equal(path, 'admin/access-v1')
        if (state ? onlyIf.get('If-Match') !== version : onlyIf.get('If-None-Match') !== '*') return null
        version = crypto.randomUUID()
        state = data
        return {}
      },
    },
  }
  const records = []
  const send = async (url, opts) => {
    if (url === serviceUrl + '/admin') {
      const res = await worker.fetch(new Request(url, {
        ...opts, headers: { ...opts.headers, Origin: 'https://reise.kirkepass.no' },
      }), env)
      assert.equal(res.headers.get('Cache-Control'), 'no-store')
      if (!res.ok) throw Object.assign(Error(String(res.status)), { status: res.status })
      return res.json()
    }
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
  const client = () => moderation([publicKey, legacy.publicKey], send)
  return { owner: client(), reader: client(), env, legacy, records, state: () => state }
}

test('Admin krever riktig opphav, gyldig økt og begrenser kodeforsøk på tvers av enheter', async () => {
  const { owner, env, records, state } = collection()
  const { player } = await newPlayer()
  const res = await worker.fetch(new Request(serviceUrl + '/admin', {
    method: 'POST', headers: { Origin: 'https://example.org' },
    body: JSON.stringify({ op: 'login', pin: env.ADMIN_PIN }),
  }), env)
  assert.equal(res.status, 403)
  await assert.rejects(owner.unlock('1234'), { status: 400 })
  await assert.rejects(owner.change(crypto.randomUUID(), player), { status: 401 })
  const access = await owner.unlock(env.ADMIN_PIN)
  assert.ok(!state().includes(access) && !state().includes(env.ADMIN_PIN))
  await assert.rejects(owner.change(access, 'ingen spiller'), { status: 400 })
  for (let i = 0; i < 12; i++) await assert.rejects(owner.unlock('111111'), { status: 401 })
  await assert.rejects(owner.unlock(env.ADMIN_PIN), { status: 429 })
  assert.equal(records.length, 0)
  const get = env.SAVES.get
  env.SAVES.get = async path => ({ ...await get(path), json: async () => ({
    sessions: JSON.parse(state()).sessions.map(s => ({ ...s, until: 0 })), failures: [],
  }) })
  await assert.rejects(owner.change(access, player), { status: 401 })
})

test('Tidligere fjerninger gjelder fortsatt og kan angres med den nye administrasjonen', async () => {
  const { owner, reader, env, legacy, records } = collection()
  const { player } = await newPlayer()
  const data = { player, removed: true, revision: 2 }
  data.proof = sign('sha256', message(data), { key: legacy.privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64')
  records.push({ data })
  const previous = (await owner.read()).get(player)
  assert.ok(previous.removed)
  await owner.change(await owner.unlock(env.ADMIN_PIN), player, previous)
  assert.equal((await reader.read()).get(player).removed, false)
})

test('Samtidige innlogginger kan ikke overskrive hverandres forsøk. En IP-grense stopper nye forsøk.', async () => {
  const { owner, env, state } = collection()
  const attempts = await Promise.allSettled([owner.unlock('333333'), owner.unlock('444444')])
  assert.deepEqual(attempts.map(a => a.reason.status).sort(), [401, 429])
  assert.equal(JSON.parse(state()).failures.length, 1)
  env.ADMIN_ATTEMPTS = { limit: async () => ({ success: false }) }
  await assert.rejects(owner.unlock(env.ADMIN_PIN), { status: 429 })
  assert.equal(JSON.parse(state()).sessions.length, 0)
})

test('Eier kan fjerne og gjenopprette én spiller fra alle kategorier på tvers av sider og nye resultater', async () => {
  const { owner, reader, env, records } = collection()
  const signer = await owner.unlock(env.ADMIN_PIN)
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
    const shown = standings(visibleResults(rows, await reader.read()), category)
    assert.deepEqual(shown.map(r => r.player), [b.player])
  }
  await assert.rejects(owner.change(signer, a.player), /Endret/)
  await owner.change(signer, a.player, change.get(a.player))
  records.unshift(first)
  assert.deepEqual(visibleResults(rows, await owner.read()), rows)
})

test('Admin kan søke, avbryte, fjerne og angre uten fil. Lukking låser menyen.', async (t) => {
  const { owner, env, records } = collection()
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
  await ui.start()
  assert.ok($('adminList').hidden)
  const access = await owner.unlock(env.ADMIN_PIN)
  const pending = ui.start(access)
  ui.reset()
  await pending
  assert.ok($('adminList').hidden)
  assert.equal($('adminList').children.length, 0)
  await ui.start(access)
  assert.equal(nodes.has('ownerFile'), false)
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
