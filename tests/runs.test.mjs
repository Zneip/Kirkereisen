import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Vector3 } from 'three'
import { cameraFade } from '../src/occlusion.js'
import { races } from '../src/race.js'
import { surface } from '../src/world.js'
import { courses, crossing, stopwatch, bestRuns, runTime } from '../src/runs.js'

const side = (e, d, w = 0) => [e.point[0] - d*e.v + w*e.u, e.point[1] + d*e.u + w*e.v]

test('Alle ti porter tilbyr riktig mål og slipper kameraet forbi startskiltet', t => {
  globalThis.document = { createElement: () => ({ getContext: () => null }) }
  t.after(() => { delete globalThis.document })
  const scene = new Scene(), fade = cameraFade(scene), pos = [0, 0]
  const race = races(scene, { fade, $: () => ({}) }, {}, pos, () => true)
  function move(end, distance) {
    [pos[0], pos[1]] = side(end, distance)
    race.update(0, 0, true)
  }
  for (const { ends } of courses) for (const end of ends) {
    const finish = ends.find(other => other !== end)
    move(end, 4)
    assert.equal(race.prompt.detail, 'Til ' + finish.name + ' · E')
    const floor = surface(...pos)
    const [x, z] = side(end, -.18)
    const y = surface(...end.point) + 2.84 - .16
    fade.update({ position: new Vector3(x, y, z) }, pos, floor, .1)
    assert.ok(scene.getObjectByName('Kameragjennomsiktighet'), end.name)
    fade.clear()
    move(end, 5)
    assert.equal(race.prompt, null)
  }
})

test('Hver løype har én resultatkolonne med to mulige retninger', () => {
  const schema = JSON.parse(readFileSync('src/site-data.json')).collections.scores.fields
  assert.equal(new Set(courses.flatMap(c => c.ends.map(e => e.name))).size, 10)
  assert.equal(new Set(courses.map(c => c.id)).size, 5)
  for (const c of courses) {
    assert.equal(schema[c.id].type, 'integer')
    assert.ok(!schema[c.id].required)
    for (const [start, finish] of [c.ends, c.ends.toReversed()]) {
      const run = stopwatch(start, side(start,-1), 100)
      assert.equal(run.target, start)
      assert.equal(run.advance(side(start,-1), 10000, 0).time, 0)
      run.advance(side(start,1), 10100, 2)
      assert.equal(run.target, finish)
      const approach = Math.sign((start.point[1]-finish.point[1])*finish.u - (start.point[0]-finish.point[0])*finish.v)
      assert.equal(run.advance(side(finish,approach), 310000, 3000).done, false)
      const result = run.advance(side(finish,-approach), 310100, 2)
      assert.deepEqual(result, { done: true, cancelled: false, time: 30000 })
      assert.equal(runTime(result.time), '5:00,00')
      assert.equal(crossing(start, side(start,-1,2.2), side(start,1,2.2)), null)
      const jump = stopwatch(start, start.point, 100)
      assert.equal(jump.advance(finish.point, 301000, 1).cancelled, true)
    }
  }
})

test('Bare mulige, hele hundredeler tas med i reisen', () => {
  assert.deepEqual(bestRuns(null, { runskog: -1, runtautra: 3, runstokkvola: 34234.1, runalstadhaug: 8640001, unknown: 3210 }), {})
  assert.equal(runTime(6105), '1:01,05')
})
