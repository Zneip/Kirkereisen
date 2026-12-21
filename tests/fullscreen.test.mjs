import { test } from 'node:test'
import assert from 'node:assert/strict'
import { settings } from '../src/settings.js'

test('Fullskjerm i en fane, avslag og oppstart fra et installert appikon', async (t) => {
  const elements = { settings: { showModal() {}, close() {} } }
  const $ = (id) => (elements[id] ??= {})
  let message
  let app = false
  const doc = new EventTarget()
  const change = (element) => {
    doc.fullscreenElement = element
    doc.dispatchEvent(new Event('fullscreenchange'))
  }
  doc.fullscreenEnabled = true
  doc.documentElement = { requestFullscreen: async () => change(doc.documentElement) }
  doc.exitFullscreen = async () => change(null)
  globalThis.document = doc
  globalThis.matchMedia = (query) => ({
    matches: query === '(display-mode: fullscreen)' && (app || !!doc.fullscreenElement),
  })
  t.after(() => {
    delete globalThis.document
    delete globalThis.matchMedia
  })
  if (Object.getOwnPropertyDescriptor(globalThis, 'localStorage')?.get) {
    t.mock.getter(globalThis, 'localStorage', () => ({ getItem: () => null }))
  }
  settings({ $, release() {}, note: (text) => (message = text) }, { setSteering() {} }, () => {})
  const button = $('fullscreen')
  $('gear').onclick()
  assert.equal(button.hidden, false)
  await button.onclick()
  assert.equal(doc.fullscreenElement, doc.documentElement)
  assert.equal(button.textContent, 'Avslutt fullskjerm')
  assert.equal(button.hidden, false)
  await button.onclick()
  assert.equal(doc.fullscreenElement, null)
  assert.equal(button.textContent, 'Fullskjerm')

  t.mock.method(console, 'warn', () => {})
  doc.documentElement.requestFullscreen = async () => {
    throw new Error('not granted')
  }
  await button.onclick()
  assert.match(message, /skjermmodus/)
  assert.equal(button.textContent, 'Fullskjerm')

  app = true
  $('gear').onclick()
  assert.equal(button.hidden, true)
  app = false
  doc.fullscreenEnabled = false
  $('gear').onclick()
  assert.equal(button.hidden, true)
})
