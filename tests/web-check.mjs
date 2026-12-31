// Exercise the exact loader and compressed files assembled by npm run build.
// Simulate both a transient error and a truncated response. No real network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createHash } from 'node:crypto'
import { trials } from '../src/trials.js'
const files = JSON.parse(readFileSync('dist/nett-filer.json', 'utf8'))
const read = (name) => readFileSync('dist/nett/' + name)
const page = read('index.html').toString()
const manifest = JSON.parse(read('manifest.json'))
const inline = page.slice(page.lastIndexOf('<script>') + 8, page.lastIndexOf('</script>'))

test('Den lokale HTML-malen åpner det ferdige spillet, uten omdirigering i byggene', () => {
  const source = readFileSync('src/index.html', 'utf8')
  const launch = source.match(/<script id="local-launch">([\s\S]*?)<\/script>/)[1]
  const redirects = []
  for (const url of ['file:///C:/Kirkereisen/src/index.html', 'file:///C:/Kirkereisen/dist/Spill.html', 'https://example.org/src/index.html']) {
    const location = new URL(url)
    location.replace = path => redirects.push(new URL(path, location).href)
    runInNewContext(launch, { location })
  }
  assert.deepEqual(redirects, ['file:///C:/Kirkereisen/dist/Spill.html'])
  const game = readFileSync('dist/Spill.html', 'utf8')
  assert.ok(game.includes('/* Three.js') && !game.includes('<!--BUNDLE-->'))
  assert.ok(!game.includes('id="local-launch"') && !page.includes('id="local-launch"'))
})

test('Spillprøvene finnes i Admin i hovedappen, og nettbygget åpner den vanlige reisen', () => {
  const registered = new Set(trials.flat().map(t => t.title))
  const game = read(files.find(f => /^spill-.*\.js$/.test(f))).toString()
  assert.doesNotMatch(page, /<body[^>]*data-preview/)
  assert.match(page, /id="trialPin"/)
  for (const i of trials.keys()) assert.ok(page.includes('id="trialTab' + i + '"'))
  for (const title of ['Seil fritt', 'Seil fra Levanger']) {
    assert.ok(registered.has(title) && game.includes(title), title)
  }
  // A local shortcut to a playtest must also have an entry in the main app.
  for (const script of ['build.mjs', 'web-build.mjs']) {
    const source = readFileSync(script, 'utf8')
    for (const [, title] of source.matchAll(/data-preview="([^"']+)"/g))
      assert.ok(registered.has(title), 'Legg prøven i src/trials.js · ' + title)
  }
})

test('Startknappene følger kallenavnfeltet og valget om offentlige topplister står nederst', () => {
  const form = page.match(/<form id="welcomeForm"[\s\S]*?<\/form>/)[0]
  assert.match(form, /id="welcomeNick"[^>]*>\s*<div id="welcomeError" role="alert"><\/div>\s*<div class="routeButtons">\s*<button[^>]*id="welcomeStart"/)
  assert.match(form, /id="welcomeStart"[\s\S]*id="welcomeLoad"[\s\S]*id="welcomeShare"[^>]*role="switch"[^>]*>\s*<\/label>\s*<\/form>$/)
})

test('Nettappen starter i fullskjerm med egne ikoner for iPhone og Android', () => {
  assert.match(page, /<link rel="manifest" href="manifest\.json"/)
  assert.ok(files.includes('manifest.json'))
  assert.equal(manifest.name, 'Kirkereisen')
  assert.equal(manifest.version, JSON.parse(readFileSync('package.json')).version)
  assert.ok(page.includes('content="Kirkereisen ' + manifest.version + '"'))
  assert.ok(read(files.find(f => /^spill-.*\.js$/.test(f))).toString().includes('manifest.json?check='))
  assert.ok(!readFileSync('dist/Spill.html', 'utf8').includes('manifest.json?check='))
  assert.equal(manifest.display, 'fullscreen')
  assert.equal(manifest.scope, './')
  assert.equal(manifest.start_url, './')
  const apple = page.match(/<link rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)
  assert.ok(apple)
  const icons = [...manifest.icons, { src: apple[1], sizes: '180x180', type: 'image/png' }]
  assert.deepEqual(
    icons.map((i) => i.sizes),
    ['192x192', '512x512', '512x512', '180x180'],
  )
  assert.equal(icons[2].purpose, 'maskable')
  assert.equal(new Set(icons.map((i) => i.src)).size, 4)
  for (const icon of icons) {
    const size = parseInt(icon.sizes)
    assert.equal(icon.type, 'image/png')
    assert.ok(files.includes(icon.src))
    const png = read(icon.src)
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
  }
  assert.ok(!readFileSync('dist/Spill.html', 'utf8').includes('rel="manifest"'))
})

test('Portrettene hentes som egen bildefil på nett og følger med den lokale spillfilen', () => {
  const sheet = files.find(name => name.startsWith('portretter-') && name.endsWith('.webp'))
  const source = readFileSync('blender/lokale.webp')
  assert.deepEqual(read(sheet), source)
  assert.ok(page.includes('background-image:url(' + sheet + ')'))
  const data = 'data:image/webp;base64,' + source.toString('base64')
  assert.ok(!page.includes(data))
  assert.ok(readFileSync('dist/Spill.html', 'utf8').includes(data))
})

test('Startfilen er liten og alle versjonerte filer brukes av spillet eller manifestet', () => {
  assert.ok(read('index.html').length < 400000)
  assert.ok(!page.includes('<!--BUNDLE-->'))
  for (const name of files) {
    if (name === 'index.html' || name === 'manifest.json') continue
    if (name === '.herenow/data.json') {
      const scores = JSON.parse(read(name)).collections.scores
      assert.deepEqual(scores.access, {
        read: 'public',
        insert: 'public',
        update: 'owner',
        delete: 'owner',
      })
      continue
    }
    const bytes = read(name)
    assert.ok(bytes.length < 1000000, name)
    assert.ok(name.includes(createHash('sha256').update(bytes).digest('hex').slice(0, 16)), name)
    assert.ok(
      inline.includes(name) ||
        page.includes(`href="${name}"`) ||
        manifest.icons.some((icon) => icon.src === name),
      name,
    )
  }
})

test('Nettbygget starter med skjult måler og prøver bare avbrutte deler på nytt', () => checkLaunch('', true))
test('Mobiladressen åpner F3-måleren også etter en avbrutt nedlasting', () => checkLaunch('?fps=1', false))

async function checkLaunch(search, expectedHidden) {
  const log = new Map()
  const window = {},
    elements = {}
  const get = (id) =>
    (elements[id] ??= {
      remove() {
        this.removed = true
      },
      removeAttribute() {},
    })
  assert.match(page, /id="performance"[^>]*\bhidden\b/)
  get('performance').hidden = true
  let assets,
    attempts = 0
  const game = async (data) => {
    const qr = window.kirkereisenQR(0, 'M')
    qr.addData('Kirkereisen')
    qr.make()
    assert.match(qr.createSvgTag(), /<svg/)
    assets = data
    attempts++
  }
  const document = {
    getElementById: get,
    createElement: () => ({ remove() {} }),
    head: {
      append(script) {
        assert.ok(files.includes(script.src))
        if (script.src.startsWith('reisekode-')) runInNewContext(read(script.src).toString(), {window})
        else if (script.src.startsWith('three-')) {
          runInNewContext(read(script.src).toString(), {window, console, AbortController})
          assert.equal(typeof window.kirkereisenThree.Scene, 'function')
        }
        else window.launchKirkereisen = game
        script.onload()
      },
    },
  }
  const fetch = async (name) => {
    const n = (log.get(name) ?? 0) + 1
    log.set(name, n)
    if (name.startsWith('lyd-json-0-') && n <= 3) return { ok: false, status: 503 }
    const b = read(name)
    const short = name.startsWith('kartdata-json-1-') && n === 1
    return { ok: true, arrayBuffer: async () => Uint8Array.from(short ? b.subarray(4) : b).buffer }
  }
  let failure, resolveFailure
  const interrupted = new Promise((resolve) => {
    resolveFailure = resolve
  })
  const ctx = {
    document,
    window,
    location: { search },
    URLSearchParams,
    fetch,
    AbortController,
    clearTimeout,
    TextDecoder,
    Uint8Array,
    console: {
      error(e) {
        failure = e
        resolveFailure()
      },
    },
    setTimeout: (fn, ms) => setTimeout(fn, ms < 1000 ? 0 : ms),
    requestAnimationFrame: queueMicrotask,
  }
  runInNewContext(inline, ctx)
  await interrupted
  assert.ok(failure?.message.includes('lyd-json-0-'), String(failure))
  assert.equal(attempts, 0)
  assert.equal(get('loadRetry').hidden, false)
  await get('loadRetry').onclick()
  assert.equal(attempts, 1)
  assert.equal(get('performance').hidden, expectedHidden)
  assert.ok(get('loadScreen').removed)
  for (const name of files.filter((f) => f.endsWith('.bin'))) {
    assert.equal(
      log.get(name),
      name.startsWith('lyd-json-0-') ? 4 : name.startsWith('kartdata-json-1-') ? 2 : 1,
    )
  }
  for (const [name, value] of Object.entries(assets)) {
    if (name.endsWith('.json')) {
      assert.ok(
        JSON.stringify(value) === JSON.stringify(JSON.parse(readFileSync('src/' + name, 'utf8'))),
        name,
      )
    } else assert.ok(Buffer.from(value).equals(readFileSync('blender/' + name)), name)
  }
  assert.ok(assets['kirker.glb'] && assets['lyd.json'] && assets['kartdata.json'])
}
