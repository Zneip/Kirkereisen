import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera, Matrix4 } from 'three'
import { churchTrees, christmasOpen } from '../src/christmas.js'
import { churchChristmas } from '../src/church-christmas.js'
import { nursery } from '../src/art.js'
import { christmas } from '../src/timber.js'

test('Åpning, gjenbesøk, midnatt norsk tid og en ny desember i den samme spilløkten', t => {
  const end = Date.parse('2026-12-31T23:00:00Z')
  let now = end-5000
  t.mock.method(Date,'now',()=>now)
  const scene = new Scene(), camera = new PerspectiveCamera()
  const pos = [...churchTrees[0].gift]
  let paid = 0, offered = 0
  const pack = {s:{presents:[]}, rewardPresent() { paid++; return () => offered++ }}
  const holiday = churchChristmas(scene, nursery()[christmas], pack, pos)
  holiday.update(camera)
  assert.equal(scene.getObjectByName('Julegave levanger').visible, true)
  const first = holiday.prompt
  assert.doesNotMatch(first.text + first.detail, /\d|mynt/i)
  assert.equal(scene.getObjectByName('Gaveglitter'), undefined)
  first.run()
  first.run()
  now += 330
  holiday.update(camera)
  const shower = scene.getObjectByName('Gaveglitter')
  assert.deepEqual(shower.position, scene.getObjectByName('Julegave levanger').position)
  for (const mesh of shower.children) {
    const m = new Matrix4()
    mesh.getMatrixAt(0, m)
    assert.ok(m.determinant() > 0 && m.elements[13] > 1)
  }
  assert.equal(paid, 1)
  assert.equal(offered, 0)
  now += 670
  holiday.update(camera)
  assert.equal(holiday.prompt, null)
  assert.equal(scene.getObjectByName('Julegave levanger').visible, false)
  assert.ok(shower.parent)
  now += 300
  holiday.update(camera)
  holiday.update(camera)
  assert.equal(offered, 1)
  assert.equal(shower.parent, null)
  assert.ok(scene.getObjectByName('Kirketre levanger').visible)
  pos.splice(0,2,...churchTrees.at(-1).gift)
  holiday.update(camera)
  assert.equal(scene.getObjectByName('Kirketre levanger'), undefined)
  const late = holiday.prompt
  assert.equal(late.text, 'Åpne julegave')
  now = end
  late.run()
  holiday.update(camera)
  assert.equal(holiday.prompt, null)
  assert.equal(paid, 1)
  assert.equal(scene.children.length, 0)
  assert.equal(christmasOpen(Date.parse('2027-12-24T14:00:00Z')), false)
})
