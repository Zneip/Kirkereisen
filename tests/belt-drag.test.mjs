import { test } from 'node:test'
import assert from 'node:assert/strict'
import { workshop } from '../src/workshop.js'
import { mechanism } from '../src/drive-state.js'
import { beltReach, solutions, runDrive } from '../src/drivetrain.js'

class Control extends EventTarget {
  style = {}
  setAttribute(k,v) { this[k] = String(v) }
  showModal() { this.open = true }
  close() { this.open = false }
  setPointerCapture() {}
}

function bench(id='selmar', round=0) {
  const ui = new Map(), events = []
  const $ = key => {
    if (!ui.has(key)) ui.set(key, new Control())
    return ui.get(key)
  }
  const row = {}, panel = $('repair'), m = mechanism(id,round)
  const answer = solutions(m,1)[0]
  // Deliberate vertical padding and non-unit scale on a small phone.
  $('workbench').getBoundingClientRect = () => ({ left: 10, top: 45, width: 400, height: 170 })
  $('parts').getBoundingClientRect = () => ({ top: 250, bottom: 300 })
  const open = workshop({ $, cue: name => events.push(name) })
  open({id},row,()=>events.push('saved'),()=>{},round ? {level:round-1} : null)
  const gears = answer.filter(p=>p.length===2)
  row.drive.layout = [...gears]
  const point = ([x,y]) => ({ clientX: 10+x/2, clientY: 55+y/2, pointerId:1 })
  const start = (dataset, at=[300,440]) => panel.onpointerdown({
    ...point(at), button:0, target:{ closest:()=>({dataset}) }, preventDefault(){},
  })
  const move = a => panel.onpointermove(point(Array.isArray(a) ? a : m.points[a]))
  const drop = a => panel.onpointerup(point(m.points[a]))
  const belts = answer.filter(p=>p.length===3)
  return { $, panel, start, move, drop, belts, gears, m, events, row }
}

test('Reima venter på en pause og stopper ved samme grense som trykkmontering', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const { $, start, move, drop, belts, m, events, row, gears } = bench()
  const [part,a,b] = belts[0]
  start({part})
  move(1)
  t.mock.timers.tick(120)
  move(a)
  t.mock.timers.tick(90)
  assert.deepEqual(events, [])
  const [x,y] = m.points[a]
  move([x+3,y+2])
  t.mock.timers.tick(100)
  assert.deepEqual(events, ['gearFit'])
  move([x+140,y])
  assert.equal($('beltGuide')['data-state'], 'pull')
  assert.equal(+$('beltTip').cx, 140)
  move(1)
  assert.equal($('beltGuide')['data-state'], 'short')
  assert.equal(+$('beltTip').cx, beltReach(m,part))
  assert.match($('mechanicHint').textContent, /for kort/)
  assert.deepEqual(row.drive.layout, gears)
  move(b)
  assert.equal($('beltGuide')['data-state'], 'ready')
  drop(b)
  assert.deepEqual(events, ['gearFit','beltFit','saved'])
  assert.deepEqual(row.drive.layout, [...gears,belts[0]])
  $('driveUndo').onclick()
  assert.deepEqual(row.drive.layout, gears)
})

test('For kort reim, opptatt hjul, tom aksling, avbrudd og lukking gir ingen feilmontering', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const { $, panel, start, move, drop, belts, row, events, gears } = bench()
  const [part,a,b] = belts[0]
  start({part})
  move(3)
  t.mock.timers.tick(300)
  assert.deepEqual(events, [])
  move(a)
  panel.onpointercancel({pointerId:1})
  t.mock.timers.tick(300)
  assert.deepEqual(events, [])
  start({part})
  move(a)
  t.mock.timers.tick(200)
  drop(1)
  assert.deepEqual(row.drive.layout, gears)
  assert.match($('mechanicHint').textContent, /for kort/)
  start({pin:a}, [108,120])
  move(b)
  assert.equal($('beltGuide')['data-state'], 'ready')
  panel.onlostpointercapture({pointerId:1})
  assert.equal($('beltGuide').visibility, 'hidden')
  assert.deepEqual(row.drive.layout, gears)
  start({pin:b}, [531,231])
  drop(b)
  assert.deepEqual(row.drive.layout, [...gears,belts[0]])
  start({belt:part}, [432,205])
  move(1)
  assert.equal($('beltGuide')['data-state'], 'short')
  drop(1)
  assert.deepEqual(row.drive.layout, [...gears,belts[0]])
  assert.equal(events.filter(e=>e==='saved').length,1)
  const second = bench('kaare', 5)
  const [first,next] = second.belts
  second.row.drive.layout.push(first)
  second.start({part:next[0]})
  second.move(first[1])
  t.mock.timers.tick(300)
  assert.deepEqual(second.events,[])
  second.move(next[1])
  second.$('repairClose').onclick()
  t.mock.timers.tick(300)
  assert.deepEqual(second.events,[])
})

test('Sammenhengende drag fra skuffen til begge hjul på alle 82 brett', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  for (const id of ['selmar','kaare']) for (let round=0; round<41; round++) {
    const { $, start, move, drop, belts, m, row } = bench(id,round)
    for (const [part,a,b] of belts) {
      start({part})
      move(a)
      t.mock.timers.tick(200)
      move(b)
      assert.equal($('beltGuide')['data-state'], 'ready')
      drop(b)
    }
    assert.equal(runDrive(m,row.drive.layout).status, 'ok')
  }
})
