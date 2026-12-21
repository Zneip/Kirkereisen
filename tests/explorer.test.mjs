import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { explorer } from '../src/explorer.js'
import { ferry } from '../src/art.js'
import { actionIcons, restTimer } from '../src/actions.js'
const bytes = readFileSync(new URL('../blender/vandrer.glb', import.meta.url))
const library = (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene

test('Vandreren beholder høyde, bevegelige ledd og separate modeller for handlinger', () => {
  const hero = explorer(new T.Scene(), library)
  const part = (n) => hero.root.getObjectByName(n)
  for (const n of [
    'Axe',
    'Bridge',
    'Rod',
    'Head',
    'Torso',
    'BootL',
    'BootR',
    'ArmL',
    'ArmR',
    'ForearmL',
    'ForearmR',
  ]) {
    const m = library.getObjectByName(n)
    assert.ok(m.isMesh && m.material.vertexColors)
  }
  assert.ok(!part('Rod') && !part('Bridge') && !part('Axe').visible)
  const bounds = new T.Box3().setFromObject(hero.root, true)
  assert.ok(bounds.max.y > 2 && bounds.max.y < 2.2)
  assert.ok(Math.abs(bounds.min.y) < 0.025)
  hero.update(0.13, 0.13, true)
  assert.ok(part('ThighR').rotation.x * part('ThighL').rotation.x < 0)
  assert.ok(part('ArmR').rotation.x * part('ThighR').rotation.x < 0)
})
test('Tre treff fra begge sider gir ett felt tre, også ved lav bildefrekvens', () => {
  for (const step of [1 / 60, 0.27])
    for (const side of [-1, 1]) {
      const hero = explorer(new T.Scene(), library)
      const axe = hero.root.getObjectByName('Axe')
      const tree = [0, 1.94]
      let hits = 0
      const blows = []
      hero.begin(
        tree,
        () => hits++,
        (side * Math.PI) / 2,
        (n) => blows.push(n),
      )
      hero.begin(tree, () => hits++, (side * Math.PI) / 2)
      for (let t = 0; t < 0.71; t += step) hero.update(t, step, false)
      assert.ok(hero.busy && axe.visible)
      assert.equal(hits, 0)
      if (step < 0.02) {
        const tip = () => axe.localToWorld(new T.Vector3(0, 0.6, 0.33))
        assert.ok(tip().y > 2 && tip().x * side < 0)
        hero.update(1.04, 0.32, false)
        const p = tip()
        assert.ok(Math.hypot(p.x - tree[0], p.z - tree[1]) < 0.12 && p.y < 0.65)
        assert.equal(hits, 0)
        assert.deepEqual(blows, [1])
        hero.update(1.8, 0.77, false)
        assert.deepEqual(blows, [1, 2])
        assert.equal(hits, 0)
      }
      for (let i = 0; i < 195; i++) hero.update(1 + i * step, step, false)
      assert.equal(hits, 1)
      assert.deepEqual(blows, [1, 2, 3])
      assert.ok(!hero.busy && !axe.visible)
      hero.begin(tree, () => hits++)
      hero.update(2, 2, false)
      hero.cancel()
      hero.update(1.35, 0.75, false)
      assert.equal(hits, 1)
    }
})
test('Stoppet må vare et øyeblikk og nullstilles ved første nye skritt', () => {
  const ready = restTimer()
  assert.equal(ready(0.18, false), false)
  assert.equal(ready(0.17, false), true)
  assert.equal(ready(0.01, true), false)
  assert.equal(ready(0.11, false), false)
})
test('Modell og tekst deler én knapp per handling over spilleren i oversiktsvisning', async () => {
  const els = {},
    $ = (id) =>
      (els[id] ??= {
        style: {},
        setAttribute(k, v) {
          this[k] = v
        },
      })
  const pressed = []
  const boat = ferry(new T.Scene())
  const assets = async (name) =>
    (
      await new GLTFLoader().parseAsync(
        Uint8Array.from(readFileSync(new URL('../blender/' + name + '.glb', import.meta.url))).buffer,
        '',
      )
    ).scene
  const actors = await assets('oppdrag')
  const icons = actionIcons(
    library,
    $,
    (key) => pressed.push(key),
    boat,
    actors,
    await assets('funn'),
    await assets('fisk'),
  )
  const head = new T.Group()
  head.position.y = 1.21
  const actions = {
    work: { text: 'Hogg tre', detail: '' },
    cast: { text: 'Verdalselva', detail: 'Kast ut snøret', hot: true },
    bridge: { text: 'Bygg bru', detail: '2 / 3 tre' },
  }
  // Simulate a flex row with different widths for the three captions.
  $('tools').offsetWidth = 446
  $('toast').hidden = true
  Object.assign($('hudHeader'), { offsetTop: 12, offsetHeight: 56 })
  $('workIcon').offsetLeft = 0
  $('bridgeIcon').offsetLeft = 136
  $('castIcon').offsetLeft = 264
  const camera = new T.OrthographicCamera(-17, 17, 10, -10, 0.1, 140)
  camera.position.set(0, 22, 29)
  camera.lookAt(0, 1.6, -1.7)
  const rotations = []
  const centers = []
  const renderer = {
    autoClear: true,
    clearDepth() {},
    render(s) {
      assert.equal(this.autoClear, false)
      rotations.push(s.getObjectByName('Axe').parent.parent.rotation.y)
      centers.push(
        ['Axe', 'Bridge', 'Rod'].map((name) => s.getObjectByName(name).parent.parent.parent.position.x),
      )
    },
  }
  for (const t of [0.1, 0.65]) icons.render(renderer, camera, head, actions, t, 660, 320)
  assert.notEqual(rotations[0], rotations[1])
  assert.equal(renderer.autoClear, true)
  const [left, top] = $('tools')
    .style.transform.match(/-?[\d.]+/g)
    .map(Number)
  const size = parseInt($('tools').style.fontSize)
  assert.equal(left + $('tools').offsetWidth / 2, 330)
  assert.ok(size >= 48 && top > 60 && top < 150)
  assert.equal($('waterName').textContent, 'Verdalselva')
  assert.equal($('bridgeDetail').textContent, '2 / 3 tre')
  assert.equal($('castDetail').textContent, 'Kast ut snøret')
  assert.equal($('tools')['data-grouped'], 'true')
  for (const key of ['work', 'bridge', 'cast']) {
    const b = $(key + 'Icon')
    assert.ok(!b.hidden)
    assert.equal(centers.at(-1)[pressed.length], left + b.offsetLeft + size / 2)
    b.onclick()
  }
  assert.deepEqual(pressed, ['work', 'bridge', 'cast'])
  icons.render(renderer, camera, head, actions, 0.8, 568, 320)
  assert.match($('tools').style.transform, /^translate\(61px,/)
  $('tools').offsetWidth = 400
  icons.render(renderer, camera, head, actions, 0.9, 420, 280)
  const [narrowLeft, narrowTop] = $('tools').style.transform.match(/-?[\d.]+/g).map(Number)
  assert.equal(narrowLeft, 10)
  assert.ok(narrowTop >= $('hudHeader').offsetTop + $('hudHeader').offsetHeight + 6)
  $('tools').offsetWidth = 288
  icons.render(renderer, camera, head, { bridge: actions.bridge, cast: actions.cast }, 1, 568, 320)
  assert.equal($('tools')['data-grouped'], 'true')
  assert.ok($('workIcon').hidden && !$('bridgeIcon').hidden && !$('castIcon').hidden)
  icons.render(renderer, camera, head, { cast: actions.cast }, 2, 568, 320)
  assert.equal($('tools')['data-grouped'], 'false')
  assert.ok($('bridgeIcon').hidden && !$('castIcon').hidden)
  $('ferryIcon').offsetLeft = 0
  $('castIcon').offsetLeft = 138
  const ride = { text: 'Ta ferja', detail: 'Til Ytterøy · E' }
  icons.render(renderer, camera, head, { ferry: ride, cast: actions.cast }, 3, 568, 320)
  assert.ok(!$('ferryIcon').hidden && !$('castIcon').hidden)
  assert.equal($('tools')['data-grouped'], 'true')
  assert.equal($('ferryDetail').textContent, ride.detail)
  $('ferryIcon').onclick()
  assert.equal(pressed.at(-1), 'ferry')
  // The two mower actions reuse the same miniature, with a different caption and rim.
  for (const [name, model, text] of [
    ['bear', 'BearHead', 'Hva vil bjørnen?'],
    ['per', 'PerHead', 'Snakk med Per'],
    ['mower', 'Mower', 'Hent gressklipperen'],
    ['mower', 'Mower', 'Vis klipperen til Per'],
    ['lawn', 'Meadow', 'Spør om plenjobben'],
    ['pay', 'Kollekt', 'Hent 20 mynter'],
  ]) {
    const button = $(name + 'Icon')
    button.offsetLeft = 0
    $('tools').offsetWidth = 209
    const angles = []
    renderer.render = (scene) => {
      const carrier = scene.getObjectByName(model).parent
      const spin = carrier.parent,
        holder = spin.parent
      assert.ok(holder.visible)
      assert.equal(holder.position.x, Math.round((568 - 209) / 2) + holder.scale.x / 2)
      angles.push(spin.rotation.y)
    }
    for (const t of [0.1, 0.65])
      icons.render(renderer, camera, head, { [name]: { text, detail: 'E' } }, t, 568, 320)
    assert.notEqual(angles[0], angles[1])
    assert.ok(!button.hidden && $('ferryIcon').hidden)
    assert.equal($(name + 'Title').textContent, text)
    button.onclick()
    assert.equal(pressed.at(-1), name)
  }
  // Empty entries in the action map are common while standing still.
  const church = { classList: { contains: (k) => k === 'named' } }
  const coin = {
    classList: { contains: () => false },
    toggleAttribute(k, v) {
      this[k] = v
    },
  }
  Object.assign($('pickups'), {
    childElementCount: 2,
    children: [church, coin],
    offsetTop: 101,
    offsetHeight: 54,
  })
  icons.render(renderer, camera, head, { cast: null, work: null }, 4, 568, 320)
  assert.ok(!coin['data-docked'])
  const talk = { per: { text: 'Snakk med Per', detail: 'Kirketjener · E', speaker: [2, 0] } }
  renderer.render = (s) => {
    const disk = s.getObjectByName('PerHead').parent.parent.parent
    centers.push([disk.position.x, disk.position.y])
  }
  for (const [w, h] of [
    [568, 320],
    [844, 390],
    [1280, 720],
  ]) {
    Object.assign($('hudHeader'), { offsetLeft: 14, offsetWidth: w - 28 })
    $('pickups').offsetTop = Math.max(101, Math.round(h * 0.29))
    icons.render(renderer, camera, head, talk, 5, w, h)
    const [x, y] = $('tools')
      .style.transform.match(/-?[\d.]+/g)
      .map(Number)
    const radius = parseInt($('tools').style.fontSize) / 2
    assert.ok(y > $('pickups').offsetTop + 27 && y + 2 * radius < h)
    assert.ok(x >= 14 && x + $('tools').offsetWidth < w / 2)
    assert.deepEqual(centers.at(-1), [x + radius, h - y - radius])
    assert.ok(!church['data-docked'] && coin['data-docked'])
  }
  icons.hide()
  talk.per.speaker = [-2, 0]
  icons.render(renderer, camera, head, talk, 5.5, 1280, 720)
  assert.ok(centers.at(-1)[0] > 640)
  $('pickups').childElementCount = 0
  icons.render(renderer, camera, head, talk, 6, 568, 320)
  assert.equal($('tools').style.transform, 'translate(180px,' + top + 'px)')
  // The notice stays between the header and the player's head. Even a
  // grouped action row must leave both the notice and the face clear.
  renderer.render = () => {}
  Object.assign($('toast'), { hidden: false, offsetHeight: 34 })
  for (const [w, h, row] of [[568, 272, 247], [667, 320, 272], [844, 390, 330], [1280, 720, 378]]) {
    Object.assign($('hudHeader'), { offsetLeft: 10, offsetWidth: w - 20 })
    $('tools').offsetWidth = row
    icons.render(renderer, camera, head, { bridge: actions.bridge, cast: actions.cast }, 7, w, h)
    const [x, y] = $('tools').style.transform.match(/-?[\d.]+/g).map(Number)
    const notice = parseInt($('toast').style.top)
    const bottom = notice + $('toast').offsetHeight
    assert.ok(notice >= $('hudHeader').offsetTop + $('hudHeader').offsetHeight)
    assert.ok(bottom < h * 0.41 && bottom < y)
    assert.ok(x + row <= w - 8 && y + parseInt($('tools').style.fontSize) < h)
    if (h <= 320) assert.ok(x > w / 2 + h * 0.06)
  }
  icons.render(renderer, camera, head, {}, 8, 568, 272)
  assert.ok($('tools').hidden && parseInt($('toast').style.top) < 100)
  $('pickups').childElementCount = 2
  icons.render(renderer, camera, head, {}, 9, 844, 390)
  const nameTop = parseInt($('pickups').style.top) - $('pickups').offsetHeight / 2
  assert.ok(nameTop > parseInt($('toast').style.top) + $('toast').offsetHeight)
  $('toast').hidden = true
  icons.render(renderer, camera, head, {}, 10, 844, 390)
  assert.equal($('pickups').style.top, '')
  icons.hide()
  assert.ok($('tools').hidden && $('workIcon').hidden && $('ferryIcon').hidden)
})

test('Skrittene følger fotbyttene ved lav og høy bildefrekvens og stopper i ro', () => {
  for (const fps of [20, 60, 120]) {
    const hero = explorer(new T.Scene(), library)
    let count = 0
    for (let k = 0; k < fps * 2; k++) {
      if (hero.update(k / fps, 1 / fps, true)) count++
    }
    assert.ok(count >= 7 && count <= 8)
    for (let k = 0; k < fps; k++) assert.equal(hero.update(2 + k / fps, 1 / fps, false), false)
  }
})
