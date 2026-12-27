import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detach, mountError, runDrive, solutions } from '../src/drivetrain.js'
import { mechanism, openDrive, readDrive } from '../src/drive-state.js'

for (const id of ['selmar', 'kaare']) {
  test(id + ' har én mekanisk løsning på hvert brett, med ubrukte deler og akslinger', () => {
    const diagnostics = new Set(), seen = new Set()
    for (let i = 0; i < 41; i++) {
      const m = mechanism(id, i)
      assert.equal(m.points.length, [5,7,8,10,11,12][m.level - 1])
      assert.equal(m.parts.length, m.points.length - 1)
      const answers = solutions(m, 2, diagnostics)
      assert.equal(answers.length, 1, 'Brett ' + i)
      seen.add(JSON.stringify(m.points))
      const layout = []
      for (const p of answers[0].sort((a,b) => a.length - b.length)) {
        assert.equal(mountError(m, layout, p), null)
        layout.push(p)
      }
      assert.ok(layout.length < m.parts.length)
      assert.ok(layout.filter(p => p.length === 2).length + m.fixed.length < m.points.length)
      assert.equal(runDrive(m, layout).status, 'ok')
      for (const p of layout) assert.notEqual(runDrive(m, detach(layout, p[0])).status, 'ok')
      const state = readDrive(id, { round:i, layout:[...layout].reverse() })
      assert.equal(runDrive(m, state.layout).status, 'ok')
    }
    assert.equal(seen.size, 41)
    assert.deepEqual(mechanism(id, 41).points, mechanism(id, 5).points)
    for (const status of ['reverse','fast','slow','cross','lock']) assert.ok(diagnostics.has(status))
  })
  test(id + ' overfører gammel montering én gang og forkaster umulige fester', () => {
    const row = { fixed: Array.from({ length: id === 'kaare' ? 7 : 5 }, (_,i) => i) }
    const m = openDrive(id, row)
    assert.equal(runDrive(m, row.drive.layout).status, 'ok')
    assert.ok(!('fixed' in row))
    row.drive.layout = []
    openDrive(id, row)
    assert.deepEqual(row.drive.layout, [])
    const bad = [[0,99], [500,1], [1,0], [1,3,4.2]]
    assert.deepEqual(readDrive(id, {round:0,layout:bad}).layout, [])
  })
}

test('Drivverket reagerer på rotasjon, utveksling, sluring, kollisjon og låsing', () => {
  const m = { points:[[0,0],[200,0],[80,0]], fixed:[50,40], parts:[30,-150,42,-120,-70,-80], targets:[-5/3], governor:true }
  const wheel = [[0,2]], right = [...wheel,[3,2,1]]
  assert.equal(runDrive(m, wheel).status, 'gap')
  assert.equal(runDrive(m, [[2,2]]).status, 'jam')
  assert.equal(mountError(m, wheel, [4,2,1]), 'short')
  assert.equal(mountError(m, wheel, [1,2,1]), null)
  assert.equal(runDrive(m, [...wheel,[1,2,1]]).status, 'slip')
  assert.equal(runDrive(m, [...wheel,[5,0,2]]).status, 'lock')
  assert.equal(runDrive(m, right).status, 'ok')
  assert.deepEqual(runDrive(m, right).speed, [1,-5/3,-5/3])
  assert.equal(runDrive({...m,targets:[1]},right).status, 'reverse')
  assert.equal(runDrive({...m,targets:[-1]},right).status, 'fast')
  assert.equal(runDrive({...m,targets:[-2]},right).status, 'slow')
  assert.equal(mountError(m, right, [5,0,2]), 'pulley')
  assert.deepEqual(detach(right,0), [])
  assert.deepEqual(detach(right,3), wheel)
})
