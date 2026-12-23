import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera } from 'three'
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
  let paid = 0
  const pack = {s:{presents:[]}, rewardAtDialog: n=>{ paid+=n }}
  const holiday = churchChristmas(scene, nursery()[christmas], pack, pos)
  holiday.update(camera)
  assert.equal(scene.getObjectByName('Julegave levanger').visible, true)
  const first = holiday.prompt
  first.run()
  first.run()
  now += 1000
  holiday.update(camera)
  assert.equal(paid, 10)
  assert.equal(holiday.prompt, null)
  assert.equal(scene.getObjectByName('Julegave levanger').visible, false)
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
  assert.equal(paid, 10)
  assert.equal(scene.children.length, 0)
  assert.equal(christmasOpen(Date.parse('2027-12-24T14:00:00Z')), false)
})
