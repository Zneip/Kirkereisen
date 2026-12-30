import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, PerspectiveCamera } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { changeRound, complete, dayKey, takeMower } from '../src/daily.js'
import { spots } from '../src/daily-places.js'
import { inventory, totalCoins } from '../src/collection.js'
import { localJobs } from '../src/local-jobs.js'
import { companion } from '../src/ricky.js'
import { surface } from '../src/world.js'
import { grown, sellTimber, harvest, seeds, sow, wood } from '../src/timber.js'
import { buyer, jobById, secondMower, readJobs } from '../src/jobs.js'
import { mowerAt, motorSignal } from '../src/errand-sites.js'
import { mechanism } from '../src/drive-state.js'
import { solutions } from '../src/drivetrain.js'
import { carDirt, stonePath } from '../src/wash.js'

const model = async (file) =>
  (
    await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('blender/' + file + '.glb')).buffer,
      '',
    )
  ).scene
const models = await model('lokale'),
  machine = (await model('oppdrag')).getObjectByName('Mower')

models.add(await model('traktor'))

class Control extends EventTarget {
  style = {}
  open = false
  setAttribute(k, v) {
    this[k] = v
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
  setPointerCapture() {}
}
function game() {
  const ui = new Map()
  const $ = (id) => {
    if (!ui.has(id)) ui.set(id, new Control())
    return ui.get(id)
  }
  const pos = [],
    s = inventory()
  const pack = {
    s,
    save() {},
    pickupMower(id) { takeMower(s, id) },
    round(id, action) { return changeRound(s, id, action) },
    tradeWood(n) {
      return sellTimber(s, n)
    },
    payJob(id) {
      assert.notEqual(s.jobs[id].stage, 'paid')
      assert.ok(complete(s, id))
    },
  }
  const camera = new PerspectiveCamera(),
    hero = { root: { rotation: { y: 0 } }, push() {} }
  const local = localJobs(
    new Scene(),
    models,
    machine,
    pack,
    { $, release() {}, cue() {}, note() {} },
    pos,
  )
  const visit = (p, t = 0) => {
    ;[pos[0], pos[1]] = p
    local.update(t, 1 / 60, camera, true, hero)
    return local.prompt
  }
  const talk = (j) => {
    visit(j.at).run()
    if ($('errand').open) $('questYes').onclick()
  }
  function reload() {
    Object.assign(s, inventory(JSON.parse(JSON.stringify(s))))
    local.reset()
  }
  return { local, visit, talk, s, $, reload }
}

test('Traktor med berøring, tapt peker, pause og betaling etter siste felt', () => {
  const { local, visit, $, s, reload } = game()
  const j = jobById.gulrot
  const near = [j.at[0], j.at[1]+2.65]
  const start = visit(near)
  assert.equal(start.text, 'Kjør traktor')
  start.run()
  $('questYes').onclick()
  const { farm } = local
  const pad = $('farmPad')
  let captured = true
  pad.hasPointerCapture = () => captured
  const frame = () => farm.frame(1/30,844,390,{ render() {} })
  const event = { pointerId: 4, button: 0, clientX: 33, clientY: 80, preventDefault() {} }
  assert.ok(farm.open)
  pad.onpointerdown(event)
  pad.onpointermove({ ...event, clientX: 99 })
  for (let i = 0; i < 45; i++) frame()
  assert.ok(s.jobs.gulrot.worked.length > 0)
  captured = false
  for (let i = 0; i < 30; i++) frame()
  assert.ok($('farmStick').hidden)
  const pose = [...s.jobs.gulrot.pose]
  frame()
  assert.deepEqual(s.jobs.gulrot.pose,pose)
  $('farmClose').onclick()
  assert.ok(!farm.open && !s.daily.gulrot)
  reload()
  visit(near).run()
  assert.ok(farm.open)
  frame()
  assert.deepEqual(s.jobs.gulrot.pose,pose)
  $('farmClose').onclick()
  s.jobs.gulrot.worked = Array.from({ length: j.total - 1 }, (_, i) => i + 1)
  delete s.jobs.gulrot.pose
  visit(near).run()
  $('farm').onkeydown({ key:'d', preventDefault() {} })
  for (let i = 0; i < 60 && farm.open; i++) frame()
  assert.ok(!farm.open)
  assert.equal($('errandTitle').textContent,'Godt kjørt!')
  assert.equal(totalCoins(s),20)
  assert.equal(s.jobs.gulrot.stage,'paid')
  assert.ok(!visit(near))
  s.gameDay++
  visit(near).run()
  $('questYes').onclick()
  assert.ok(farm.open)
  assert.deepEqual(s.jobs.gulrot.worked,[])
  $('farmClose').onclick()
})

test('Sabine og Gudlaug deler ti pakker, siste pil og én lønn ved Nesvatnet', () => {
  const { local, visit, talk, s, $, reload } = game()
  const j = jobById.birthday
  const [x, z] = j.at
  assert.ok(local.blocks(x - .78, z) && local.blocks(x + .78, z))
  assert.equal(visit(j.items[0]), null)
  visit([x - .78, z + 1]).run()
  assert.match($('errandFrom').textContent, /Nesvatnet · Sabine og Gudlaug/)
  assert.match($('errandText').textContent, /Sabine.*prest.*Gudlaug.*organist.*samme dag.*ti gaver/)
  $('questYes').onclick()
  assert.equal(j.items.length, 10)
  for (const [i,p] of j.items.entries()) {
    const a = visit(p)
    assert.equal(a.text, 'Hent bursdagsgave')
    assert.equal(a.model, j.models[i])
    a.run()
    a.run()
    assert.equal(visit(p), null)
    assert.equal(s.jobs.birthday.found.length, i+1)
    if (i === 4) {
      reload()
      talk(j)
      assert.equal(totalCoins(s), 0)
      assert.equal(s.jobs.birthday.found.length, 5)
    }
    if (i === 8) {
      assert.equal(local.guide().label, 'Siste bursdagsgave')
      assert.deepEqual(local.guide().point, j.items[9])
    }
  }
  assert.deepEqual(local.guide().point, j.at)
  const pay = visit([x + .78, z + 1])
  assert.equal(pay.icon, 'pay')
  pay.run()
  assert.equal(totalCoins(s), 20)
  $('questYes').onclick()
  reload()
  assert.equal(visit(j.at), null)
  assert.equal(totalCoins(s), 20)
})

test('Oles robotklippere, Gudruns salmebøker og Bobs fem ulike verktøy', () => {
  const { local, visit, talk, s, reload } = game()
  assert.equal(new Set(jobById.bob.models).size, 5)
  for (const id of ['ole', 'gudrun', 'bob']) {
    const j = jobById[id]
    talk(j)
    for (const [i, p] of j.items.entries()) {
      const pickup = visit(p)
      assert.equal(pickup.model, j.models[i])
      if (id === 'ole') assert.equal(local.robot.i, i)
      pickup.run()
      pickup.run()
      reload()
      assert.equal(s.jobs[id].found.length, i + 1)
    }
    assert.deepEqual(local.guide().point, j.at)
    talk(j)
    assert.equal(visit(j.at), null)
  }
  assert.equal(totalCoins(s), 60)
})

test('Stian tar fem fisk fra kurven ved bekreftelse og beholder alle rekorder', () => {
  const { talk, s, reload, $, visit } = game(),
    j = jobById.stian
  s.basket.Sei = { count: 4, grams: 4000 }
  s.fish.Sei = { count: 4, length: 64, weight: 2411 }
  talk(j)
  assert.equal(s.jobs.stian.stage, 'active')
  assert.equal(s.basket.Sei.count, 4)
  s.basket.Torsk = { count: 3, grams: 9000 }
  s.fish.Torsk = { count: 3, length: 79, weight: 4444 }
  visit(j.at).run()
  assert.equal(s.basket.Torsk.count, 3)
  $('questYes').onclick()
  reload()
  assert.equal(totalCoins(s), 20)
  assert.deepEqual(s.basket, { Torsk: { count: 2, grams: 6000 } })
  assert.equal(s.fish.Sei.weight, 2411)
  assert.equal(s.fish.Torsk.count, 3)
})

test('Pers motor høres fra begge sider ved 40 enheter og slår seg av etter levering', () => {
  const signal = (d) => motorSignal([0, 0], 0, { per: 'search' }, [d, 0])
  assert.ok(signal(40).volume > 0.34 && signal(10).volume > signal(40).volume)
  assert.equal(signal(40).pan, -signal(-40).pan)
  assert.equal(signal(54), null)
  assert.equal(motorSignal([0, 0], 0, { per: 'paid' }, [3, 0]), null)
})

test('Bjørn betaler for funnet med én gang. Kjør rett på plenen og klipp ferdig etter omlasting', () => {
  const { visit, talk, s, reload, local } = game(),
    j = jobById.bjorn
  talk(j)
  visit(mowerAt(0, [], secondMower)).run()
  assert.equal(s.jobs.bjorn.stage, 'found')
  assert.equal(totalCoins(s), 20)
  assert.deepEqual(local.guide().point, [215, 65])
  reload()
  let t = 0
  for (let x = 211; x <= 219; x++) {
    for (let z = 56.5; z <= 70.5; z += 0.23) visit([x, z], (t += 0.1))
    if (x === 213) {
      assert.ok(local.cutting)
      const n = s.jobs.bjorn.lawn.length
      assert.ok(n > 520)
      reload()
      assert.equal(s.jobs.bjorn.lawn.length, n)
    }
  }
  assert.equal(s.jobs.bjorn.stage, 'finished')
  assert.equal(totalCoins(s), 20)
  talk(j)
  assert.equal(s.jobs.bjorn.stage, 'paid')
  reload()
  assert.equal(totalCoins(s), 40)
  assert.equal(s.per, 'idle')
  assert.equal(s.lawn.length, 0)
})

test('Dra deler med én finger, avbryt trygt og legg tilbake i skuffen', () => {
  const { s, talk, $ } = game()
  talk(jobById.selmar)
  const panel = $('repair'), m = mechanism('selmar')
  const layout = () => s.jobs.selmar.drive.layout
  $('workbench').getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 300 })
  $('parts').getBoundingClientRect = () => ({ top: 325, bottom: 380 })
  const event = ([clientX, clientY], dataset) => ({ clientX, clientY, button: 0, pointerId: 2,
    preventDefault() {}, target: { closest: () => ({ dataset }) } })
  const tray = [250,350]
  const [gear,belt] = solutions(m)[0]
  const a = m.points[gear[1]], start = event(tray,{ part: gear[0] })
  panel.onpointerdown(start)
  panel.onpointermove(event(a))
  panel.onpointerup({ ...event(a), pointerId: 3 })
  assert.equal($('driveGhost').hidden, false)
  panel.onlostpointercapture(event(a))
  assert.equal($('driveGhost').hidden, true)
  assert.deepEqual(layout(), [])
  panel.onpointerdown(start)
  panel.onpointermove(event(a))
  panel.onpointerup(event(a))
  assert.deepEqual(layout(), [gear])
  panel.onpointerdown(event(tray,{ part: belt[0] }))
  panel.onpointerup(event(tray))
  panel.onpointerdown(event(m.points[0],{ pin: 0 }))
  panel.onpointermove(event(a))
  panel.onpointerup(event(a))
  assert.deepEqual(layout(), [gear,belt])
  for (const end of [[a[0]+12,a[1]], tray]) {
    panel.onpointerdown(event(a,{ pin: gear[1] }))
    panel.onpointermove(event(end))
    panel.onpointerup(event(end))
    assert.deepEqual(layout(), end === tray ? [] : [gear,belt])
  }
  $('driveUndo').onclick()
  assert.deepEqual(layout(), [gear,belt])
})

function mount($, [part, ...pins]) {
  const tap = dataset => $('repair').onclick({ detail: 0, target: { closest: () => ({ dataset }) } })
  tap({ part: String(part) })
  for (const pin of pins) tap({ pin: String(pin) })
}
for (const id of ['kaare', 'selmar']) {
  test(id + ' husker monteringen, tilbyr hint og betaler én gang etter motortest', () => {
    const { talk, s, $, reload, local } = game()
    const j = jobById[id]
    const answer = solutions(mechanism(id))[0].sort((a,b) => a.length - b.length)
    talk(j)
    assert.ok($('repair').open)
    assert.ok($('driveHint').hidden)
    for (let i = 0; i < 3; i++) {
      $('driveTest').onclick()
      assert.ok(local.driveSpeed > 0)
      $('mechanicFinish').onclick()
      assert.equal(totalCoins(s), 0)
      assert.equal($('driveHint').hidden, i < 2)
      $('driveTest').onclick()
    }
    $('driveHint').onclick()
    assert.match($('mechanicHint').textContent, /lysende/)
    $('repairClose').onclick()
    reload()
    talk(j)
    assert.ok(!$('driveHint').hidden)
    mount($, answer[0])
    $('driveClear').onclick()
    assert.deepEqual(s.jobs[id].drive.layout, [])
    $('driveUndo').onclick()
    $('repairClose').onclick()
    reload()
    talk(j)
    assert.deepEqual(s.jobs[id].drive.layout, [answer[0]])
    for (const p of answer.slice(1)) mount($, p)
    assert.ok($('mechanicFinish').hidden)
    $('driveTest').onclick()
    assert.ok(!$('mechanicFinish').hidden)
    $('mechanicFinish').onclick()
    $('mechanicFinish').onclick()
    assert.equal(local.driveSpeed, 0)
    reload()
    assert.equal(s.jobs[id].stage, 'paid')
    assert.equal(totalCoins(s), 20)
  })

  test(id + ' kan prøves og fullføres i Admin på alle brett uten spor i reisen', () => {
    const { s, $, local, talk } = game()
    talk(jobById[id])
    mount($, solutions(mechanism(id))[0][0])
    $('repairClose').onclick()
    const original = JSON.stringify(s)
    for (let round=0; round<41; round++) {
      local.testDrive(id, round)
      assert.equal($('repairLevel').textContent, 'Brett ' + (round + 1))
      const m = mechanism(id, round)
      for (const p of solutions(m)[0].sort((a,b) => a.length-b.length)) mount($, p)
      $('driveTest').onclick()
      assert.equal($('mechanicFinish').hidden, false, 'Brett ' + round)
      assert.match($('workbench').innerHTML, /animateTransform/)
      $('mechanicFinish').onclick()
      assert.ok(!$('repair').open)
      assert.equal(JSON.stringify(s), original)
    }
  })
}

for (const id of ['henning', 'anne'])
  test(id + ' kan spyles fra start til slutt i mobilformat med pause', () => {
    const { local, talk, s, reload, $ } = game()
    const wash = local.wash,
      j = jobById[id],
      car = id === 'henning'
    const marks = car ? carDirt() : stonePath().marks
    const area = $('washArea'),
      event = { pointerId: 1, clientX: 0, clientY: 0, preventDefault() {} }
    const seconds = 1 / 30
    let camera, view
    const tick = () =>
      wash.frame(seconds, 844, 390, {
        render(scene, cam) {
          camera = cam
          view = scene.children.find((o) => o.name === 'Doblo' || o.isGroup)
        },
      })
    talk(j)
    area.onpointerdown(event)
    for (let i = 0; i < 80; i++) tick()
    assert.equal(s.jobs[id].cleaned.length, 0)
    area.onpointerup(event)
    let elapsed = 0,
      paused = false
    for (let side = 0; side < (car ? 4 : 2); side++) {
      if (car) $('washSide' + side).onclick()
      for (let n = 0; n < 30; n++) tick()
      area.onpointerdown(event)
      while (wash.open && elapsed < 65) {
        const cleaned = new Set(s.jobs[id].cleaned)
        const mark = marks.find((o, i) => o.side === side && !cleaned.has(i))
        if (!mark) break
        const p = mark.p.clone().applyMatrix4(view.matrixWorld).project(camera)
        event.clientX = (1 + p.x) * 422
        event.clientY = (1 - p.y) * 195
        area.onpointermove(event)
        tick()
        elapsed += seconds
        if (!paused && elapsed > 4) {
          paused = true
          const before = $('washBar').value
          assert.ok(before > 0)
          $('washClose').onclick()
          reload()
          talk(j)
          assert.equal($('washBar').value, before)
          if (car) $('washSide' + side).onclick()
          for (let n = 0; n < 30; n++) tick()
          area.onpointerdown(event)
        }
      }
      area.onpointerup(event)
    }
    assert.equal($('washBar').value, 100)
    assert.ok(elapsed > 45 && elapsed < 49)
    assert.equal(totalCoins(s), 20)
    assert.ok(!wash.open)
  })

test('Peter husker nøklene uansett rekkefølge. Klirring og nærbilde forsvinner etter funnet', () => {
  const { local, visit, talk, s, $, reload } = game()
  const j = jobById.peter
  const lengths = j.models.map((name) => {
    const g = models.getObjectByName(name).geometry
    g.computeBoundingBox()
    return g.boundingBox.max.y - g.boundingBox.min.y
  })
  assert.ok(lengths[2] > 1.5 * Math.max(...lengths.slice(0, 2)))
  assert.equal(visit(j.items[2]), null)
  assert.equal(local.keySignal, null)
  talk(j)
  for (const i of [2, 0, 1]) {
    const p = j.items[i],
      act = visit(p)
    assert.equal(local.keySignal.i, i)
    assert.equal(act.model, j.models[i])
    act.run()
    if (i === 2) {
      assert.ok($('errand').open)
      assert.equal($('jobPortrait')['data-key'], 'true')
      $('questYes').onclick()
    }
    reload()
    assert.equal(visit(p), null)
    assert.equal(local.keySignal, null)
  }
  assert.deepEqual(local.guide().point, j.at)
  talk(j)
  reload()
  assert.equal(visit(j.at), null)
  assert.equal(totalCoins(s), 20)
})

function dogWalk(pos, dogStep, fps = 60) {
  const scene = new Scene(),
    calls = []
  const sunniva = { stage: 'active', found: [] }
  const pet = companion(scene, models, { jobs: { sunniva } }, pos, {
    dogStep,
    cue: (name) => calls.push(name),
  })
  const dog = scene.getObjectByName('Ricky')
  let time = 0
  function tick(vx = 0, vz = 0, camera) {
    pos[0] += vx / fps
    pos[1] += vz / fps
    time += 1 / fps
    pet.update(time, 1 / fps, Math.atan2(vx, vz), camera)
    return [dog.position.x - pos[0], dog.position.z - pos[1]]
  }
  return { dog, tick, sunniva, calls }
}

test('Ricky traver jevnt på siden, holder avstand i svinger og setter potene ned ved stopp', () => {
  for (const fps of [30, 60, 120]) {
    const { dog, tick } = dogWalk([-137, 160], () => true, fps)
    const front = dog.getObjectByName('FrontL'),
      back = dog.getObjectByName('BackR')
    tick()
    for (const [vx, vz] of [
      [0, 6.9],
      [6.9, 0],
      [-6.9, 0],
      [0, -6.9],
    ]) {
      let swing = 0
      for (let i = 0; i < 2 * fps; i++) {
        const prev = dog.position.clone()
        const [x, z] = tick(vx, vz)
        assert.ok(Math.hypot(x, z) >= 1.8)
        assert.equal(front.rotation.x, back.rotation.x)
        if (i < fps) continue
        const speed = Math.hypot(dog.position.x - prev.x, dog.position.z - prev.z) * fps
        assert.ok(Math.abs(speed - 6.9) < 0.12)
        assert.ok((x * vx + z * vz) / 6.9 > 0.9)
        assert.ok(Math.abs(x * vz - z * vx) / 6.9 > 1.95)
        swing = Math.max(swing, Math.abs(front.rotation.x))
      }
      assert.ok(swing > 0.4)
    }
    for (let i = 0; i < 2 * fps; i++) tick()
    const still = dog.position.clone()
    tick()
    assert.ok(still.distanceTo(dog.position) < 1e-6)
    assert.ok(Math.abs(front.rotation.x) < 1e-5)
  }
})

test('Ricky blir i bildet i en sidesving, og venter når bare kameraet snur', () => {
  const pos = [-119, 141]
  const { dog, tick } = dogWalk(pos, () => true)
  const camera = new PerspectiveCamera(54, 956 / 440, 0.05, 168)
  for (let i = 0; i < 120; i++) {
    const floor = surface(...pos)
    camera.position.set(pos[0], floor + 4.7, pos[1] - 4)
    camera.lookAt(pos[0], floor + 1.62, pos[1])
    camera.updateMatrixWorld()
    tick(i < 60 ? 0 : 6.9, i < 60 ? 6.9 : 0, camera)
    const paws = dog.position.clone().project(camera)
    assert.ok(Math.abs(paws.x) < 0.9 && Math.abs(paws.y) < 0.9)
  }
  for (let i = 0; i < 90; i++) tick(0, 0, camera)
  const still = dog.position.clone()
  camera.position.z = pos[1] + 4
  for (let i = 0; i < 60; i++) tick(0, 0, camera)
  assert.ok(still.distanceTo(dog.position) < 1e-5)
})

test('Ricky går foran på smal sti og kommer rundt et tre uten å hoppe', () => {
  const clear = (x, z) =>
    (z > 150 || Math.abs(x + 118) < 0.7) && Math.hypot(x + 115.95, z - 156) > 1
  const { dog, tick } = dogWalk([-118, 140], clear)
  tick()
  for (let i = 0; i < 210; i++) {
    const prev = dog.position.clone()
    const [x, z] = tick(0, 6.9)
    assert.ok(clear(dog.position.x, dog.position.z))
    assert.ok(Math.hypot(dog.position.x - prev.x, dog.position.z - prev.z) <= 12.51 / 60)
    if (i < 60) assert.ok(Math.abs(x) < 0.7 && z > 1.8)
    if (i > 190) assert.ok(Math.abs(x) > 1.9 && z > 0.9)
  }
})

test('Ricky bjeffer ved ny fert, peker med snuten og overser kjeks som er hentet', () => {
  const [x, z] = jobById.sunniva.items[0]
  const pos = [x - 12.1, z]
  const { dog, tick, calls, sunniva } = dogWalk(pos, () => true)
  tick()
  assert.deepEqual(calls, [])
  for (let i = 0; i < 10; i++) {
    tick(12, 0)
    tick(-12, 0)
  }
  for (let i = 0; i < 2 * 60; i++) tick(0.5, 0)
  for (let i = 0; i < 120; i++) tick()
  assert.deepEqual(calls, ['bark'])
  const yaw = Math.atan2(x - dog.position.x, z - dog.position.z)
  assert.ok(Math.cos(yaw - dog.rotation.y - dog.getObjectByName('RickyHead').rotation.y) > 0.999)
  pos[0] = x - 15
  tick()
  pos[0] = x - 10
  tick()
  assert.deepEqual(calls, ['bark', 'bark'])
  sunniva.found.push(0)
  pos[0] = x
  tick()
  assert.equal(calls.length, 2)
  ;[pos[0], pos[1]] = jobById.sunniva.items[1]
  tick()
  assert.equal(calls.length, 3)
  sunniva.stage = 'paid'
  tick()
  assert.equal(calls.length, 3)
})

test('Ricky får ferten av de seks kjeksene, husker funn og gir bare én belønning', () => {
  const { local, visit, talk, s, reload } = game(),
    j = jobById.sunniva
  assert.equal(visit(j.items[0]), null)
  talk(j)
  assert.deepEqual(local.guide().point, j.items[0])
  for (const [i, p] of j.items.entries()) {
    const take = visit(p)
    assert.equal(local.guide().point, null)
    assert.match(local.guide().label, /ferten/)
    assert.equal(take.model, 'Kjeks')
    take.run()
    take.run()
    reload()
    visit(p)
    assert.equal(s.jobs.sunniva.found.length, i + 1)
  }
  assert.deepEqual(local.guide().point, j.at)
  assert.equal(totalCoins(s), 0)
  talk(j)
  reload()
  assert.equal(totalCoins(s), 20)
  assert.equal(visit(j.at), null)
  assert.equal(local.guide(), null)
})

test('Skyveknappen viser betaling og restlager før et delsalg hos Per Steinar', () => {
  const { s, $, visit, reload } = game()
  s.cut = ['a','b','c','d','e','f','g','h']
  visit(buyer.at).run()
  const slider = $('woodAmount')
  assert.equal(slider.max, '8')
  assert.equal(slider.value, '1')
  assert.equal($('woodCoins').textContent, '1 mynt')
  assert.equal($('questYes').textContent, 'Selg 1 tre')
  slider.value = '5'
  slider.oninput()
  assert.equal($('woodChoice').textContent, '5 av 8 trær')
  assert.equal($('woodLeft').textContent, '3 igjen')
  assert.equal($('woodCoins').textContent, '5 mynter')
  assert.equal($('woodSeeds').textContent, '5 trefrø')
  assert.equal($('questYes').textContent, 'Selg 5 trær')
  assert.deepEqual([wood(s), totalCoins(s), seeds(s)], [8, 0, 0])
  const sell = $('questYes').onclick
  sell()
  assert.ok($('woodTrade').hidden)
  assert.match($('errandText').textContent, /5 mynter og 5 trefrø/)
  sell()
  reload()
  assert.deepEqual([wood(s), totalCoins(s), seeds(s)], [3, 5, 5])
  visit(buyer.at).run()
  assert.equal(slider.max, '3')
  assert.equal(slider.value, '1')
  slider.value = '3'
  slider.oninput()
  s.bridges.push([1, 2, 7, 3])
  $('questYes').onclick()
  assert.deepEqual([wood(s), totalCoins(s), seeds(s)], [0, 5, 5])
})

test('Tømmerhandel, bru og frø deler lager gjennom omlasting, ny hogst og gjensalg', () => {
  const { s, $, talk, visit, reload } = game()
  talk(buyer)
  assert.equal(totalCoins(s), 0)
  assert.ok($('woodTrade').hidden)
  s.cut = ['a', 'b', 'c', 'd', 'e', 'f']
  talk(buyer)
  assert.equal(seeds(s), 1)
  assert.equal(wood(s), 5)
  s.bridges.push([1, 2, 7, 3])
  visit(buyer.at).run()
  assert.equal($('woodTrade').hidden, false)
  const slider = $('woodAmount')
  assert.equal(slider.max, '2')
  slider.value = slider.max
  slider.oninput()
  assert.equal($('woodLeft').textContent, '0 igjen')
  $('questYes').onclick()
  $('questYes').onclick()
  reload()
  assert.equal(wood(s), 0)
  assert.equal(sellTimber(s, 1), false)
  assert.equal(seeds(s), 3)
  assert.equal(totalCoins(s), 3)
  assert.ok(sow(s, 12, 34, 2340))
  assert.ok(!sow(s, 13, 34, 2340))
  reload()
  const [p] = s.grove.plots
  assert.equal(seeds(s), 2)
  assert.equal(grown(p, 2459), false)
  assert.equal(harvest(s, p, 2459), false)
  assert.ok(grown(p, 2460))
  assert.ok(harvest(s, p, 2460))
  assert.ok(!harvest(s, p, 2460))
  reload()
  assert.equal(wood(s), 1)
  assert.equal(seeds(s), 2)
  visit(buyer.at).run()
  assert.ok(slider.hidden)
  assert.equal($('questYes').textContent, 'Selg 1 tre')
  $('questYes').onclick()
  reload()
  assert.equal(wood(s), 0)
  assert.equal(totalCoins(s), 4)
  assert.equal(seeds(s), 3)
})

test('Fra oppdragsgiver til nye funn i terrenget, med ny lønn bare én gang', () => {
  const { s, $, visit, talk, reload } = game()
  for (const [i, id] of ['ole', 'gudrun', 'peter', 'bob', 'sunniva', 'birthday'].entries()) {
    const j = jobById[id]
    s.jobs[id] = { stage: 'paid' }
    reload()
    assert.match(visit(j.at).text, /Dagsoppdrag/)
    talk(j)
    const items = spots(s, id)
    assert.equal(s.daily[id].run.day, dayKey(s))
    assert.notDeepEqual(items, j.items)
    for (const [n,p] of items.entries()) {
      const action = visit(p)
      assert.equal(action?.model, j.models[n], id + ' ' + p)
      action.run()
      if ($('errand').open) $('questYes').onclick()
      reload()
    }
    assert.equal(visit(j.at).icon, 'pay')
    talk(j)
    reload()
    assert.equal(visit(j.at), null)
    assert.equal(totalCoins(s), 40 * (i+1))
  }
})

import { hearth, stone } from '../src/sul.js'

test('Sul lagrer bålet og grillingen, krever tre vedkubber og én fisk, og gir bare én lønn', (context) => {
  const { visit, talk, s, $, reload, local } = game()
  let now = 0, tick
  context.mock.method(performance,'now',()=>now)
  globalThis.requestAnimationFrame = cb => { tick=cb; return 1 }
  globalThis.cancelAnimationFrame = () => { tick=null }
  context.after(() => {
    delete globalThis.requestAnimationFrame
    delete globalThis.cancelAnimationFrame
  })
  visit(stone).run()
  assert.match($('errandText').textContent,/1030/)
  $('questYes').onclick()
  const j = jobById.pilgrim
  talk(j)
  visit(hearth).run()
  assert.equal(s.jobs.pilgrim.stage,'active')
  s.cut.push('a','b','c','d')
  const light = visit(hearth)
  light.run()
  light.run()
  reload()
  assert.equal(wood(s),1)
  assert.equal(s.jobs.pilgrim.stage,'found')
  visit(hearth).run()
  assert.equal($('grill').open,false)
  assert.deepEqual(local.guide().point,[863,266])
  s.basket.Sei = { count:2, grams:1600 }
  s.fish.Sei = { count:2, length:45, weight:900 }
  visit(hearth).run()
  assert.ok($('grill').open)
  $('leaveGrill').onclick()
  assert.equal(s.basket.Sei.count,2)
  visit(hearth).run()
  const flip=()=> $('turnFish').onclick()
  flip()
  assert.match($('grillStatus').textContent,/tidlig/)
  now+=4500
  tick()
  assert.equal($('turnFish').textContent,'Prøv igjen')
  flip()
  now+=3300
  flip()
  assert.equal($('grillSide').textContent,'Side 2 av 2')
  now+=3300
  flip()
  flip()
  assert.equal($('grill').open,false)
  reload()
  assert.equal(s.jobs.pilgrim.stage,'finished')
  assert.equal(s.basket.Sei.count,1)
  assert.equal(s.fish.Sei.count,2)
  assert.equal(visit(j.at).text,'Server fisken')
  talk(j)
  assert.match($('errandText').textContent,/pilegrimsmerket/)
  reload()
  assert.equal(visit(j.at),null)
  assert.equal(totalCoins(s),20)
  assert.equal(s.daily.pilgrim.first,dayKey(s))
  s.gameDay++
  talk(j)
  assert.equal(s.jobs.pilgrim.stage,'active')
  assert.ok(changeRound(s,'pilgrim','pause'))
  reload()
  assert.ok(changeRound(s,'pilgrim','resume'))
  assert.equal(s.jobs.pilgrim.stage,'active')
  assert.ok(changeRound(s,'pilgrim','abandon'))
  assert.equal(totalCoins(s),20)
})
