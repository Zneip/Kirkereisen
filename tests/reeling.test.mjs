import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hookFish, reelStep } from '../src/reeling.js'

test('Å holde inne hele veien ryker snøret etter et synlig varsel', () => {
  for (const weight of [14, 1000, 23000]) {
    const fight = hookFish({ weight })
    let warned, result
    while (!result && fight.elapsed < 10) {
      result = reelStep(fight, true, 1 / 30)
      if (fight.warning) warned ??= fight.elapsed
    }
    assert.equal(result, 'broken')
    assert.ok(fight.elapsed - warned > 0.65)
  }
})

test('Rolige pauser virker ved ulike bildefrekvenser. Stor fisk tar lengre tid', () => {
  for (const fps of [10, 30, 60, 120]) {
    function land(weight) {
      const fight = hookFish({ weight })
      let result
      for (let i = 0; i < 15 * fps && !result; i++) {
        // Allow a player a third of a second to notice and react to each prompt.
        const held = !fight.warning
        for (let j = 0; j < fps / 3 && !result; j++) result = reelStep(fight, held, 1 / fps)
      }
      assert.equal(result, 'landed')
      return fight.elapsed
    }
    assert.ok(land(10000) > land(50) + 1)
  }
})
