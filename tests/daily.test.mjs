import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inventory, totalCoins } from '../src/collection.js'
import { available, changeRound, complete, dailyIds, gameDay, putTask, repeatCoins, takeMower } from '../src/daily.js'
import { spots } from '../src/daily-places.js'
import { veraLocked } from '../src/errand-sites.js'
import { jobs } from '../src/jobs.js'
import { mergeJourneys } from '../src/merge-journey.js'
import { waypoint } from '../src/checkpoint.js'
import { start } from '../src/world.js'
import { openDrive } from '../src/drive-state.js'
import { solutions } from '../src/drivetrain.js'

const t = Date.parse('2026-01-01T12:00Z'), day = 86400000
const reload = s => inventory(JSON.parse(JSON.stringify(s)))
const legacy = () => inventory({ per: 'paid', bear: 'fed',
  jobs: Object.fromEntries(jobs.map(j => [j.id, { stage: 'paid' }])) })
const trip = bag => ({ version: 1, visits: [], bag, profile: null,
  point: waypoint(start, { yaw: 0, tilt: 0.3, distance: 4.75 }, 0) })
const merge = (a, b) => mergeJourneys(trip(a), trip(b)).bag

test('Pilegrimer følger reisekoden én gang, også når begge enheter har møtt samme person', () => {
  const a = inventory({ pilgrims: { safe: [2, 2, '1', 9, -1, null], following: [2,0,1,6,6] } })
  assert.deepEqual(a.pilgrims, { safe: [2], following: [0,1,6] })
  assert.equal(totalCoins(a), 25)
  const b = inventory({ pilgrims: { safe: [0,2], following: [3,1] } })
  const joined = merge(a,b)
  assert.deepEqual(joined.pilgrims, { safe: [2,0], following: [1,6,3] })
  assert.equal(totalCoins(merge(joined,b)), 55)
  assert.equal(totalCoins(merge(b,joined)), 55)
  assert.deepEqual(reload(joined).pilgrims, joined.pilgrims)
  assert.deepEqual(joined.daily, {})
  assert.deepEqual(joined.jobs, {})
  assert.equal(totalCoins(merge(joined, inventory())), 55)
})

test('Maskinbrett følger fullførte runder, pause, reisekode og døgnskifte', () => {
  let s = legacy()
  for (let i=1; i<=7; i++) {
    const when = t + i*day
    assert.ok(changeRound(s, 'selmar', 'start', when))
    const m = openDrive('selmar', s.jobs.selmar, s.daily.selmar.run)
    assert.equal(m.level, Math.min(i+1, 6))
    assert.equal(m.round, i)
    const p = solutions(m)[0].find(p => p.length === 2)
    const other = reload(s)
    Object.assign(s.jobs.selmar.drive, { layout: [p], stamp: when+2 })
    other.jobs.selmar.drive.stamp = when+1
    assert.deepEqual(merge(s,other).jobs.selmar.drive.layout, [p])
    assert.deepEqual(merge(other,s).jobs.selmar.drive.layout, [p])
    assert.ok(changeRound(s, 'selmar', 'pause', when+3))
    s = reload(s)
    assert.ok(changeRound(s, 'selmar', 'resume', when+4))
    assert.deepEqual(s.jobs.selmar.drive.layout, [p])
    assert.ok(complete(s,'selmar',when+5))
    assert.equal(totalCoins(s), 300 + 20*i)
    assert.equal(totalCoins(merge(s,other)), 300 + 20*i)
    s = reload(s)
  }
})

test('Døgnet følger norsk midnatt gjennom sommertid og vintertid', () => {
  for (const date of ['2026-01-01T23:00Z', '2026-06-01T22:00Z', '2026-10-25T23:00Z']) {
    const now = Date.parse(date)
    assert.equal(gameDay(now), gameDay(now - 1) + 1)
    assert.equal(gameDay(now), gameDay(now + 3600000))
  }
})

test('16 dagsoppdrag gir 360 mynter med begge klipperne og bevarer førsterundene', () => {
  let s = legacy()
  assert.equal(dailyIds.length, 16)
  assert.equal(totalCoins(s), 300)
  for (let i = 0; i < 9; i++) {
    const time = t + i * day
    for (const id of dailyIds) {
      const n = totalCoins(s)
      assert.ok(changeRound(s, id, 'start', time))
      assert.ok(!changeRound(s, id, 'start', time))
      s = reload(s)
      assert.equal(totalCoins(s), n)
      assert.ok(changeRound(s, id, 'pause', time + 1))
      assert.ok(!complete(s, id, time + 2))
      s = reload(s)
      assert.ok(changeRound(s, id, 'resume', time + 3))
      const mowing = id === 'per' || id === 'bjorn'
      if (mowing) {
        assert.ok(takeMower(s, id, time + 3))
        assert.equal(totalCoins(s), n + 20)
        putTask(s, id, { stage: 'finished' })
      }
      assert.ok(complete(s, id, time + 4))
      assert.ok(!complete(s, id, time + 5))
      s = reload(s)
      assert.equal(totalCoins(s), n + (mowing ? 40 : 20))
      assert.ok(!changeRound(s, id, 'start', time + 6))
      assert.equal(veraLocked(s, { id: 'vera' }), false)
    }
    assert.equal(repeatCoins(s), 360 * (i + 1))
  }
})

for (const id of ['per', 'bjorn']) {
  test(id + ' gir 20 + 20 uten dobbeltbetaling etter pause, ny start, døgnskifte og sammenslåing', () => {
    let s = inventory()
    assert.ok(takeMower(s, id, t))
    assert.ok(!takeMower(s, id, t))
    s = reload(s)
    assert.equal(totalCoins(s), 20)
    putTask(s, id, { stage: 'finished' })
    assert.ok(complete(s, id, t))
    s = reload(s)
    assert.equal(totalCoins(s), 40)
    assert.ok(!available(s, id, gameDay(t)))
    const next = t + day
    assert.ok(changeRound(s, id, 'start', next))
    const other = reload(s)
    assert.ok(takeMower(s, id, next))
    assert.ok(takeMower(other, id, next))
    s = merge(s, other)
    assert.equal(totalCoins(s), 60)
    assert.ok(changeRound(s, id, 'pause', next + 1))
    s = reload(s)
    assert.equal(totalCoins(s), 60)
    assert.ok(changeRound(s, id, 'abandon', next + 2))
    assert.ok(changeRound(s, id, 'start', next + 3))
    assert.ok(!takeMower(s, id, next + 4))
    assert.equal(id === 'per' ? s.per : s.jobs.bjorn.stage, 'found')
    assert.ok(changeRound(s, id, 'pause', next + 5))
    s = reload(s)
    assert.ok(changeRound(s, id, 'resume', next + day))
    assert.equal(totalCoins(s), 60)
    putTask(s, id, { stage: 'finished' })
    assert.ok(complete(s, id, next + day))
    assert.equal(totalCoins(merge(s, other)), 80)
    assert.equal(repeatCoins(s), 40)
    assert.ok(!available(s, id, gameDay(next + day)))
  })
}

test('Første dag, utsettelse over midnatt, avbrudd, ny start og utbetaling på leveringsdagen', () => {
  let s = inventory({ jobs: { gudrun: { stage: 'active' } } })
  assert.equal(changeRound(s, 'gudrun', 'abandon', t), false)
  assert.equal(changeRound(s, 'gudrun', 'start', t), false)
  assert.ok(complete(s, 'gudrun', t))
  assert.equal(available(s, 'gudrun', gameDay(t)), false)
  assert.ok(changeRound(s, 'gudrun', 'start', t + day))
  const first = spots(s, 'gudrun')
  s.jobs.gudrun.found.push(2, 4)
  assert.ok(changeRound(s, 'gudrun', 'pause', t + day + 10))
  s = reload(s)
  assert.equal(spots(s, 'gudrun'), undefined)
  assert.ok(changeRound(s, 'gudrun', 'resume', t + day * 2))
  assert.deepEqual(s.jobs.gudrun.found, [2, 4])
  assert.deepEqual(spots(s, 'gudrun'), first)
  assert.ok(complete(s, 'gudrun', t + day * 2 + 1))
  assert.equal(totalCoins(s), 40)
  assert.equal(available(s, 'gudrun', gameDay(t + day * 2)), false)
  assert.ok(changeRound(s, 'gudrun', 'start', t + day * 3))
  assert.notDeepEqual(spots(s, 'gudrun'), first)
  s.jobs.gudrun.found.push(8)
  assert.ok(changeRound(s, 'gudrun', 'abandon', t + day * 3 + 1))
  assert.ok(changeRound(s, 'gudrun', 'start', t + day * 3 + 2))
  assert.deepEqual(s.jobs.gudrun.found, [])
  assert.equal(totalCoins(s), 40)
})

test('Samme oppdrag på to enheter gir bare én lønn og gamle lagringer gjenåpner ikke oppdrag', () => {
  const a = legacy(), b = legacy()
  for (const bag of [a,b]) {
    changeRound(bag, 'ole', 'start', t)
    complete(bag, 'ole', t+10)
    changeRound(bag, 'ole', 'start', t+day)
  }
  a.jobs.ole.found = [1]
  b.jobs.ole.found = [2]
  const both = merge(a,b)
  assert.deepEqual(both.jobs.ole.found, [1,2])
  assert.equal(totalCoins(both), 320)
  changeRound(both, 'ole', 'pause', t+day+10)
  const paused = merge(a, both)
  assert.deepEqual(paused.daily.ole.run.held.found, [1,2])
  changeRound(both, 'ole', 'abandon', t+day+11)
  assert.equal(merge(both, paused).daily.ole.run, undefined)
  complete(b, 'ole', t+day+12)
  complete(a, 'ole', t+day+14)
  const merged = merge(merge(b, both),merge(a, paused))
  assert.equal(totalCoins(merged), 340)
  assert.equal(totalCoins(merge(merged, merged)), 340)
  assert.equal(merged.daily.ole.run, undefined)
})

test('Utsatte deloppgaver bevarer klipping, vask, øsing, reparasjon og blåbær', () => {
  let s = legacy()
  for (const id of ['per','bjorn','henning','selmar','dagpetter','bear']) changeRound(s,id,'start',t)
  s.per = 'mowing'
  s.lawn = [12,34]
  s.bear = 'carrying'
  s.jobs.bjorn = { stage: 'mowing', lawn: [244] }
  s.jobs.henning.cleaned = [5,6]
  s.jobs.selmar.fixed = [0,1]
  s.jobs.dagpetter.emptied = 4
  const before = reload(s)
  assert.equal(repeatCoins(before), 40, 'Pågående klippere fra gamle lagringer')
  for (const id of dailyIds) if (s.daily[id].run) changeRound(s,id,'pause',t+1)
  s = reload(s)
  for (const id of dailyIds) if (s.daily[id].run) changeRound(s,id,'resume',t+day)
  assert.deepEqual(s.jobs, before.jobs)
  assert.equal(s.per, 'mowing')
  assert.equal(repeatCoins(s), 40, 'Begge funn består gjennom pause og døgnskifte')
  assert.deepEqual(s.lawn, [12,34])
  assert.equal(s.bear, 'carrying')
  assert.ok(!veraLocked(s, {id:'vera'}))
})
