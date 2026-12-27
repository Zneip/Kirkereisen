import test from 'node:test'
import assert from 'node:assert/strict'
import { catchSharing } from '../src/fish-share.js'

const trout = { name: 'Sjøørret', length: 44, weight: '917 g', place: 'Trondheimsfjorden', record: true }
const cod = { name: 'Torsk', length: 131, weight: '22,48 kg', place: 'Eidsbotn', record: false }
const png = new Blob(['test'], { type: 'image/png' })

function setup(t, canShare = true) {
  const frame = { width: 844, height: 390 }
  const label = {}, button = { toggleAttribute(key, on) { this[key] = on } }
  const photos = [], downloads = [], shared = []
  const api = { canShare: () => canShare, share: async data => { shared.push(data) } }
  const doc = {
    body: { append() {} },
    createElement(tag) {
      if (tag === 'a') return { click() { downloads.push(this.download) }, remove() {} }
      const texts = []
      const ctx = {
        drawImage(source, ...box) { this.source = source; this.box = box },
        createLinearGradient() { return { addColorStop() {} } },
        fillRect() {}, fillText(text) { texts.push(text) }, translate() {},
        beginPath() {}, arc() {}, fill() {}, stroke() {},
      }
      return {
        getContext: () => ctx,
        toBlob(complete, type) { photos.push({ texts, ctx, complete, type, width: this.width, height: this.height }) },
      }
    },
  }
  for (const [key, value] of Object.entries({ document: doc, Path2D: class {}, navigator: api })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  t.mock.method(globalThis, 'setTimeout', callback => callback())
  const sharing = catchSharing(button, label)
  sharing.show(trout)
  sharing.capture(frame)
  return { sharing, frame, button, label, photos, api, downloads, shared }
}

test('Én PNG per fangst med ferdig figur, fangstmål, sted og eventuell rekord', async t => {
  const { sharing, frame, button, label, photos, shared } = setup(t)
  sharing.capture(frame)
  assert.equal(photos.length, 1)
  const photo = photos[0]
  assert.equal(photo.ctx.source, frame)
  assert.deepEqual([photo.width, photo.height, photo.type], [1440, 810, 'image/png'])
  assert.deepEqual(photo.texts, ['Kirkereisen', 'Sjøørret', '44 cm · 917 g', 'Trondheimsfjorden', 'Ny personlig rekord!', 'reise.kirkepass.no'])
  assert.equal(button.disabled, true)
  photo.complete(png)
  assert.equal(label.textContent, 'Del fangst')
  assert.equal(shared.length, 0)
  const action = button.onclick()
  assert.equal(shared.length, 1)
  assert.equal(shared[0].url, 'https://reise.kirkepass.no/')
  assert.equal(shared[0].title, 'Sjøørret fra Trondheimsfjorden')
  const file = shared[0].files[0]
  assert.deepEqual([file.name, file.type, file.size], ['Kirkereisen-Sjøørret-44cm.png', 'image/png', png.size])
  await button.onclick()
  await action
  assert.equal(shared.length, 1)
})

test('Et nytt kast forkaster en forsinket PNG, også etter avsluttet fiske', async t => {
  const { sharing, button, photos, shared } = setup(t)
  sharing.reset()
  sharing.show(cod)
  sharing.capture({ width: 1024, height: 768 })
  photos[0].complete(png)
  assert.equal(button.disabled, true)
  assert.deepEqual(photos[1].ctx.box, [0, 0, 1024, 768, 0, 0, 1440, 1080])
  assert.deepEqual(photos[1].texts, ['Kirkereisen', 'Torsk', '131 cm · 22,48 kg', 'Eidsbotn', 'reise.kirkepass.no'])
  photos[1].complete(png)
  await button.onclick()
  assert.equal(shared[0].files[0].name, 'Kirkereisen-Torsk-131cm.png')
  sharing.reset()
  assert.equal(button.hidden, true)
  await button.onclick()
  assert.equal(shared.length, 1)
})

test('Deling kan sende spilladressen som tekst eller bare bildet når lenker avvises', async t => {
  const { api, photos, button, sharing, frame, shared } = setup(t)
  api.canShare = data => !data.url
  photos[0].complete(png)
  await button.onclick()
  assert.equal(shared[0].text, 'https://reise.kirkepass.no/')
  assert.equal(shared[0].url, undefined)
  assert.equal(shared[0].files[0].name, 'Kirkereisen-Sjøørret-44cm.png')
  api.canShare = data => {
    if (data.url || data.text) throw new TypeError()
    return true
  }
  sharing.show(cod)
  sharing.capture(frame)
  photos[1].complete(png)
  await button.onclick()
  assert.deepEqual(Object.keys(shared[1]), ['files'])
  assert.equal(shared[1].files[0].name, 'Kirkereisen-Torsk-131cm.png')
})

test('Avbryt beholder deling. En blokkert deling gir manuelt lagringsvalg', async t => {
  const { api, button, photos, label, downloads } = setup(t)
  photos[0].complete(png)
  api.share = async () => { throw new DOMException('', 'AbortError') }
  await button.onclick()
  assert.equal(label.textContent, 'Del fangst')
  api.share = async () => { throw new DOMException('', 'NotAllowedError') }
  await button.onclick()
  assert.equal(label.textContent, 'Lagre bilde')
  assert.deepEqual(downloads, [])
  await button.onclick()
  assert.deepEqual(downloads, ['Kirkereisen-Sjøørret-44cm.png'])
})

test('Spilleren kan prøve igjen ved bildefeil og lagre uten fildeling', async t => {
  const { button, photos, sharing, frame, label, downloads, shared } = setup(t, false)
  photos[0].complete(null)
  assert.equal(label.textContent, 'Prøv igjen')
  await button.onclick()
  sharing.capture(frame)
  photos[1].complete(png)
  assert.equal(label.textContent, 'Lagre bilde')
  await button.onclick()
  assert.deepEqual(downloads, ['Kirkereisen-Sjøørret-44cm.png'])
  assert.equal(shared.length, 0)
})
