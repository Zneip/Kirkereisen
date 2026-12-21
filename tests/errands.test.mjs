import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { inventory } from '../src/collection.js'
import {
  bear,
  per,
  patches,
  mower,
  mowerAt,
  lapSeconds,
  lapRadius,
  dropoff,
  motorSignal,
  valley,
  veraLocked,
} from '../src/errand-sites.js'
import { errands } from '../src/errands.js'
import { figures } from '../src/errand-figures.js'
import { destinations, distance, surface } from '../src/world.js'

test('Møtene lagres uavhengig, og gamle Vera-besøk åpner først reisen når bjørnen er mett', () => {
  const vera = destinations.find((x) => x.id === 'vera')
  const old = inventory({ coins: [0, 1], per: 'unknown', bear: true })
  assert.equal(old.bear, 'waiting')
  assert.equal(old.per, 'idle')
  assert.ok(veraLocked(old, vera))
  for (const site of destinations.filter((x) => x.id !== 'vera')) assert.ok(!veraLocked(old, site))
  for (const state of ['search', 'carrying', 'fed']) {
    const next = inventory(JSON.parse(JSON.stringify({ ...old, bear: state, per: 'found' })))
    assert.equal(veraLocked(next, vera), state !== 'fed')
    assert.equal(next.bear, state)
    assert.equal(next.per, 'found')
    assert.deepEqual(next.coins, [0, 1])
  }
  assert.ok(valley(...bear) < 1 && patches.every((p) => valley(...p) > 1 && distance(bear, p) > 29))
})

test('Gressklipperen høres i riktig retning før den hentes og følger spilleren under klipping', () => {
  const machine = mowerAt(0)
  const [x, z] = machine
  const s = inventory({ per: 'search' })
  assert.equal(motorSignal(per, 0, s, machine), null)
  assert.equal(motorSignal([x + 53, z], 0, s, machine), null)
  const close = motorSignal([x - 2, z], 0, s, machine)
  assert.ok(close.volume > 1.25 * motorSignal([x - 17, z], 0, s, machine).volume)
  assert.ok(motorSignal([x - 13, z], 0, s, machine).volume > 0.92)
  assert.ok(motorSignal([x - 20, z], 0, s, machine).volume > 0.72)
  assert.ok(motorSignal([x - 40, z], 0, s, machine).volume > 0.3)
  assert.ok(motorSignal([x - 1.75, z], 0, { per: 'found' }, machine).volume > 0)
  assert.ok(close.pan > 0 && motorSignal([x - 2, z], Math.PI, s, machine).pan < 0)
  for (const per of ['done', 'finished', 'paid'])
    assert.equal(motorSignal(machine, 0, { per }, machine), null)
})

test('Blenderfigurene plukker, spiser, løper og parkerer i riktig fase', async () => {
  const bytes = await readFile('blender/oppdrag.glb')
  const library = (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    s = inventory()
  const actors = figures(scene, library, s)
  const get = (id) => scene.getObjectByName(id)
  const animal = get('Bear'),
    fruit = get('Fruit'),
    machine = get('Mower')
  const approach = [1187, -126]
  actors.update(0, 0.1, per, camera)
  assert.ok(get('Per').visible && !animal.visible)
  assert.ok(new T.Box3().setFromObject(get('Per')).getSize(new T.Vector3()).y > 2.45)
  actors.update(0.5, 0.1, mower, camera)
  assert.ok(machine.visible)
  const chapel = destinations.find((t) => t.id === 'verdalsora')
  const fromChapel = (p) => distance([chapel.x, chapel.z], p)
  assert.ok(Math.abs(fromChapel(mower) - 3 * fromChapel([272, -149])) < 0.01)
  const left = motorSignal(mower, 0, s, mowerAt(lapSeconds / 2))
  const right = motorSignal(mower, 0, s, mowerAt(0))
  assert.ok(left.pan < 0 && right.pan > 0)
  for (let k = 0; k <= 120; k++) {
    const t = (k * lapSeconds) / 120
    actors.update(t, lapSeconds / 120, mower, camera)
    const spot = [machine.position.x, machine.position.z]
    assert.deepEqual(spot, actors.location)
    assert.ok(Math.abs(distance(mower, spot) - lapRadius) < 0.001)
    assert.ok(Math.abs(machine.position.y - surface(...spot)) < 0.01)
    assert.ok(motorSignal(spot, 0, s, actors.location).distance < 0.01)
    const next = mowerAt(t + 0.01)
    const ahead = machine.getWorldDirection(new T.Vector3())
    assert.ok(ahead.x * (next[0] - spot[0]) + ahead.z * (next[1] - spot[1]) > 0.019)
  }
  assert.ok(distance(actors.location, mowerAt(0)) < 0.001)
  s.per = 'found'
  actors.update(0.6, 0.1, mower, camera)
  assert.ok(!machine.visible)
  s.per = 'done'
  actors.update(0.7, 0.1, per, camera)
  assert.ok(machine.visible)
  assert.deepEqual([machine.position.x, machine.position.z], dropoff)
  s.bear = 'search'
  actors.update(0.8, 0.1, patches[0], camera)
  assert.ok(get('Bilberry').visible && fruit.visible)
  s.bear = 'carrying'
  actors.update(1, 0.1, approach, camera)
  assert.ok(animal.visible && !fruit.visible)
  actors.feed(approach)
  s.bear = 'fed'
  actors.update(1.4, 0.4, approach, camera)
  assert.ok(actors.eating && fruit.visible && get('BearHead').rotation.x > 0.34)
  const foot = get('ForeL').rotation.x
  actors.update(3, 1.6, approach, camera)
  const { x, y, z } = animal.position
  assert.ok(!actors.eating && animal.visible && !fruit.visible)
  assert.ok(distance(bear, [x, z]) > 4 && Math.abs(y - surface(x, z)) < 0.25)
  assert.notEqual(get('ForeL').rotation.x, foot)
  actors.update(6, 3, approach, camera)
  assert.ok(!animal.visible)
  Object.assign(s, inventory())
  actors.reset()
  actors.update(7, 0.05, approach, camera)
  assert.ok(animal.visible && animal.material.opacity === 1)
  assert.deepEqual([animal.position.x, animal.position.z], bear)
})

test('Bjørnen møter spilleren i terrenget, tar imot bær der og løper fra møtestedet', async () => {
  const bytes = await readFile('blender/oppdrag.glb')
  const library = (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    s = inventory()
  const pos = [1199.9, -200]
  const dom = {}
  const $ = (id) =>
    (dom[id] ??= {
      hidden: true,
      open: false,
      showModal() {
        this.open = true
      },
      close() {
        this.open = false
      },
    })
  const ui = { $, release() {}, note() {}, cue() {} }
  const free = (x, z) => !(x > 1202 && x < 1204 && z > -199)
  const tasks = errands(scene, library, { s, save() {} }, ui, pos, () => false, free)
  const step = (t, dt = 0.1) => tasks.update(t, dt, camera, true)
  const animal = scene.getObjectByName('Bear')
  const point = () => [animal.position.x, animal.position.z]
  step(0)
  assert.ok($('errand').open && animal.visible)
  assert.equal(s.bear, 'search')
  assert.ok(distance(point(), pos) < 5.35 && distance(point(), bear) > 60 && free(...point()))
  const at = point()
  $('questYes').onclick()
  step(0.1)
  assert.deepEqual(point(), at)
  assert.equal(tasks.prompt.icon, 'bear')
  assert.equal(tasks.prompt.text, 'Hva vil bjørnen?')
  assert.ok(tasks.blocks(1202, -200))
  assert.equal(tasks.guide().title, 'Finn blåbær')
  pos.splice(0, 2, 1181, -111)
  step(0.11)
  assert.equal(tasks.prompt, null)
  assert.equal(tasks.guide().point, null)
  for (const p of patches) {
    pos.splice(0, 2, ...p)
    step(0.15)
    assert.equal(tasks.prompt.icon, 'berries')
    assert.match(tasks.prompt.text, /Plukk blåbær/)
    assert.equal(tasks.guide().point, null)
  }
  step(0.2)
  assert.equal(tasks.prompt.icon, 'berries')
  tasks.prompt.run()
  assert.equal(s.bear, 'carrying')
  pos.splice(0, 2, 1194.2, -180.5)
  step(0.3)
  assert.ok(distance(point(), pos) < 5.35)
  assert.equal(scene.children.filter((c) => c.name === 'Bear').length, 1)
  assert.deepEqual(tasks.guide().point, point())
  assert.match(tasks.prompt.text, /Gi blåbær/)
  const start = point()
  tasks.prompt.run()
  assert.equal(s.bear, 'fed')
  step(0.5, 0.2)
  assert.ok(tasks.eating && distance(start, point()) < 0.01)
  step(2, 1.5)
  assert.ok(animal.visible && distance(point(), start) > 1 && distance(point(), start) < 9)
  assert.equal(tasks.blocks(1202, -200), false)
  step(6, 4)
  assert.ok(!animal.visible)
  Object.assign(s, inventory())
  tasks.reset()
  pos.splice(0, 2, 1187, -126)
  step(7)
  assert.deepEqual(point(), bear)
})
