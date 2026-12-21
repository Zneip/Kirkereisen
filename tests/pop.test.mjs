import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickupPop, churchSite } from '../src/pop.js'
import { destinations } from '../src/world.js'

test('Kirkemerket inkluderer begge kapellene og Logtun', () => {
  const sites = destinations.filter(churchSite)
  assert.equal(sites.length, 15)
  assert.deepEqual(
    sites.filter((s) => s.poi).map((s) => s.id),
    ['logtun'],
  )
  assert.ok(sites.some((s) => s.name === 'Verdalsøra kapell'))
  assert.ok(sites.some((s) => s.name === 'Levanger kapell'))
})

test('Merke, valør og tekst hører sammen. Gjenbesøk gir ingen ny telleanimasjon', (t) => {
  const old = globalThis.document
  globalThis.document = {
    createElement() {
      return {
        setAttribute(k, v) {
          this[k] = v
        },
      }
    },
  }
  t.after(() => {
    if (old) globalThis.document = old
    else delete globalThis.document
  })
  const pulses = []
  let badge
  const pop = pickupPop((id) => ({
    animate() {
      pulses.push(id)
    },
    append(b) {
      badge = b
    },
  }))
  pop('poiCount', 'Logtun kirke', 1, null, 'mainCount')
  assert.equal(badge['aria-label'], 'Du har funnet Logtun kirke')
  assert.match(badge.innerHTML, /found-mainCount/)
  pop('mainCount', 'Levanger kirke', 0)
  assert.equal(badge['aria-label'], 'Velkommen tilbake til Levanger kirke')
  assert.ok('data-church' in badge)
  assert.deepEqual(pulses, ['poiCount'])
  for (const site of destinations.filter((s) => s.poi)) {
    const symbol = churchSite(site) ? 'mainCount' : 'poiCount'
    const before = pulses.length
    pop('poiCount', site.name, 1, null, symbol)
    assert.equal(badge['aria-label'], 'Du har funnet ' + site.name)
    assert.ok(badge.innerHTML.includes('<small>Du har funnet</small><strong>' + site.name + '</strong>'))
    assert.ok(badge.innerHTML.includes('#found-' + symbol))
    assert.equal('data-church' in badge, churchSite(site))
    assert.doesNotMatch(badge.innerHTML, /\+1/)
    pop('poiCount', site.name, 0, null, symbol)
    assert.equal(badge['aria-label'], 'Velkommen tilbake til ' + site.name)
    assert.deepEqual(pulses.slice(before), ['poiCount'])
  }
  const colors = new Set()
  for (const name of ['Gullsau', 'Sølvsau', 'Bronsesau', 'Diamantsau']) {
    pop('wool', name)
    assert.equal(badge['aria-label'], 'Du har funnet en ' + name + '!')
    assert.match(badge.innerHTML, /lamb-medal/)
    assert.ok(badge.innerHTML.includes('<strong>' + name + '!</strong>'))
    colors.add(badge.innerHTML.match(/--metal:(#\w+)/)[1])
  }
  assert.equal(colors.size, 4)
  const beforeFruit = pulses.length
  for (const [type, name] of [
    ['apple', 'Eple'],
    ['berry', 'Bringebær'],
  ]) {
    pop(type, name, 10)
    assert.equal(badge.className, 'pickup fruit')
    assert.equal(badge['aria-label'], name + ' +10 sek')
    assert.ok(badge.innerHTML.includes('#ripe-' + type))
    assert.match(badge.innerHTML, /\+10 sek<\/span>/)
    pop(type, name, 4)
    assert.match(badge.innerHTML, /\+4 sek<\/span>/)
    pop(type, name, 0)
    assert.match(badge.innerHTML, /Maks<\/span>/)
  }
  assert.equal(pulses.length, beforeFruit)
  pop('purse', 'Kollektpenger')
  assert.equal(badge.className, 'pickup')
  assert.match(badge.innerHTML, /found-purse.*\+1/)
})
