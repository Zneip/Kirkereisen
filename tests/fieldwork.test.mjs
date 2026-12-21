import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inventory, totalCoins, giftsReady, goldValue, goldCoins } from '../src/collection.js'
import { goldChance } from '../src/gold.js'
import { cells, cutting, mowerSpeed, mownPercent } from '../src/lawn.js'
import { motorSignal } from '../src/errand-sites.js'

import { figures } from '../src/errand-figures.js'
import { explorer } from '../src/explorer.js'

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
async function lib(name) {
  return (
    await new GLTFLoader().parseAsync(
      Uint8Array.from(await readFile('blender/' + name + '.glb')).buffer,
      '',
    )
  ).scene
}

import * as w from '../src/world.js'

test('Høyden øker gullforekomsten. 25 er det sjeldneste av 21 mulige beløp', () => {
  assert.ok(goldChance(0) > 0 && goldChance(0) < 0.02)
  assert.ok(goldChance(0) < goldChance(15) && goldChance(15) < goldChance(35))
  const counts = Array(26).fill(0)
  for (let i = 0; i < 231; i++) counts[goldValue(() => i / 231 + 1e-8)]++
  assert.deepEqual(counts.slice(0, 5), [0, 0, 0, 0, 0])
  for (let amount = 5; amount <= 25; amount++) assert.equal(counts[amount], 26 - amount)
  const s = inventory({
    per: 'paid',
    borge: true,
    gold: { '33,-22': 5, '43,1': 25, x: 15, '-3,2': 26, '5,0': 1 },
  })
  assert.equal(goldCoins(s), 30)
  assert.equal(totalCoins(s), 70)
  assert.equal(giftsReady(s), 1)
  const saved = inventory({ ...s, gifts: [{ recipient: 0, amount: 50 }] })
  assert.equal(giftsReady(saved), 0)
  assert.equal(saved.goldIntro, true)
  assert.equal(totalCoins(saved), 70)
})

test('Kun nytt gress teller. Lagret deljobb kan klippes ferdig på rundt ett minutt totalt', () => {
  const s = inventory({ per: 'mowing', lawn: [-1, 0, 0, cells] })
  assert.deepEqual(s.lawn, [0])
  let plot = cutting(s.lawn),
    seconds = 0
  for (let i = 0; i < 9; i++) {
    const a = [269 + i, i % 2 ? -144 : -131],
      b = [269 + i, i % 2 ? -131 : -144]
    const done = plot.sweep(a, b)
    seconds += (13 + Number(i > 0)) / mowerSpeed
    assert.equal(done, i === 8)
    const n = s.lawn.length
    plot.sweep(b, a)
    assert.equal(n, s.lawn.length)
    if (i === 4) {
      assert.ok(mownPercent(n) > 45 && mownPercent(n) < 60)
      Object.assign(s, inventory(JSON.parse(JSON.stringify(s))))
      plot = cutting(s.lawn)
      assert.ok(plot.nearest(b)[0] > 273)
    }
  }
  assert.equal(mownPercent(s.lawn.length), 100)
  assert.ok(seconds > 58 && seconds < 61)
})

test('Begge håndflatene holder i styret under gange og i svinger', async () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const actors = figures(scene, await lib('oppdrag'), inventory({ per: 'mowing' }))
  const hero = explorer(scene, await lib('vandrer'))
  const pos = [270, -137]
  hero.root.position.set(pos[0], w.surface(...pos) + 0.025, pos[1])

  for (const angle of [0.75, 1.57, 3, -2.17]) {
    hero.root.rotation.y = angle
    actors.update(1, 0.03, pos, camera, angle)
    hero.update(1, 0.03, true)
    hero.push(actors.machine)
    assert.ok(motorSignal(pos, angle, { per: 'mowing' }, actors.location))
    for (const side of ['R', 'L']) {
      const hand = hero.root.getObjectByName('Forearm' + side)
      const center = hand.localToWorld(new T.Vector3(0, -0.26, 0.014))
      const contact = actors.machine.worldToLocal(center)
      assert.ok(contact.distanceTo(new T.Vector3(side === 'R' ? -0.446 : 0.446, 1.441, -1.65)) < 0.025)
    }
  }
})
