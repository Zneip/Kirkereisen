// The offline HTML stays self-contained. The hosted version fetches small,
// content-addressed parts in parallel so a dropped transfer can resume per part.
import { createHash } from 'node:crypto'
import { basename } from 'node:path'
import { gzipSync } from 'node:zlib'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { build, transformSync } from 'esbuild'

// Only the unbuilt source file needs a shortcut to the playable offline copy.
export async function gameTemplate(includeRiver = true) {
  const source = await readFile('src/index.html', 'utf8')
  let html = source.replace(/^[ \t]*<script id="local-launch">[\s\S]*?<\/script>\r?\n/m, '')
  for (const name of ['borge', 'per', 'bear', 'lokale']) {
    const portrait = await readFile('blender/' + name + '.webp')
    html = html.replace(name.toUpperCase() + '_PORTRAIT', 'data:image/webp;base64,' + portrait.toString('base64'))
  }
  // Keep the flight HUD inert until a ramp is used. A shadow root isolates
  // controls with the same IDs as the normal walking HUD.
  const flight = await readFile('src/flight/preview.html', 'utf8')
  const styles = flight.match(/<style>[\s\S]*?<\/style>/)[0].replaceAll(':root', ':host')
  const controls = flight.slice(flight.indexOf('<main id="hud">'), flight.indexOf('<!--BUNDLE-->'))
  if (!includeRiver) return html.replace('</body>', () =>
    '<template id="summitUI">' + styles + controls + '</template></body>')
  const kayak = await readFile('src/kayak/index.html', 'utf8')
  const riverStyles = kayak.match(/<style>[\s\S]*?<\/style>/)[0].replaceAll(':root', ':host')
  const riverControls = kayak.slice(kayak.indexOf('<body>') + 6, kayak.indexOf('<!--BUNDLE-->'))
  return html.replace('</body>', () =>
    '<template id="summitUI">' + styles + controls + '</template>' +
    '<template id="kayakUI">' + riverStyles + riverControls + '</template></body>')
}

export async function buildWeb(template, license, flightVersion) {
  const dir = flightVersion ? 'dist/fly' : 'dist/nett'
  const version = flightVersion || JSON.parse(await readFile('package.json', 'utf8')).version
  if (!template.includes('content="Kirkereisen ' + version + '"')) throw Error('Ulik spillversjon i HTML og package.json')
  await mkdir(dir, { recursive: true })
  const parts = new Map()
  await pageParts(parts, version, template, license, flightVersion ? 'flight' : 'game')
  if (flightVersion) {
    // The walking trial uses the same content-addressed assets as the flight
    // preview. No production collections, remote saves or scores on this origin.
    const walk = (await gameTemplate())
      .replace(/content="Kirkereisen [\d.]+"/, 'content="Kirkereisen ' + version + '"')
      .replace('<body>', '<body data-preview="Hårskallen">')
    await pageParts(parts, version, walk, license, 'walk')
  } else {
    await mkdir(dir + '/.herenow', { recursive: true })
    parts.set('.herenow/data.json', await readFile('src/site-data.json'))
  }
  await Promise.all([...parts].map(([name, contents]) => writeFile(dir + '/' + name, contents)))
  // Previous hashed builds may exist locally. Only the current manifest is published.
  await writeFile(dir + '-filer.json', JSON.stringify([...parts.keys()].sort(), null, 2) + '\n')
  console.log(
    parts.size + ' nettfiler, ' + [...parts.values()].reduce((n, x) => n + x.length, 0) + ' byte',
  )
}

// Add a self-contained walking trial to the playtest host. Leave its existing
// glider pages, manifest and versioned files untouched.
export async function buildFarmPreview(controls, license, plough = false, vinne = false, farms = false) {
  const stem = farms ? 'gard' : vinne ? 'vinne' : plough ? 'plog' : 'traktor'
  const dir = 'dist/' + stem
  await mkdir(dir, { recursive: true })
  const parts = new Map()
  const version = '0.62.0-' + stem + (vinne ? '.2' : '.1')
  const start = plough ? 'Pløying' : 'Gulrotopptak'
  const html = (await gameTemplate(!farms))
    .replace(/content="Kirkereisen [\d.]+"/, 'content="Kirkereisen ' + version + '"')
    .replace('<body>', '<body data-preview="' + start + '"' + (vinne ? ' data-vinne' : '') + '>')
    .replace('<!--BUNDLE-->', () => controls + '\n<!--BUNDLE-->')
  await pageParts(parts, version, html, license, farms ? 'gard' : vinne ? 'vinne' : plough ? 'plough' : 'walk')
  parts.set(stem + '.html', parts.get('tur.html'))
  parts.delete('tur.html')
  await Promise.all([...parts].map(([name, contents]) => writeFile(dir + '/' + name, contents)))
  await writeFile(dir + '-filer.json', JSON.stringify([...parts.keys()].sort(), null, 2) + '\n')
  console.log(parts.size, 'filer til mobilprøven')
}

// A separate entry point on the shared test host. Keep all normal scenery,
// but do not register an app manifest, update watcher or production collections.
export async function buildSailingPreview(license) {
  const dir = 'dist/seiling'
  const version = '0.63.2-seiling.1'
  const parts = new Map()
  const html = (await gameTemplate())
    .replace(/content="Kirkereisen [\d.]+"/, 'content="Kirkereisen ' + version + '"')
    .replace(/<title>.*?<\/title>/, '<title>Kirkereisen · Fri seiling</title>')
    .replace('<body>', '<body data-preview="Seil fritt">')
  await pageParts(parts, version, html, license, 'sailing')
  await mkdir(dir, { recursive: true })
  await Promise.all([...parts].map(([name, contents]) => writeFile(dir + '/' + name, contents)))
  await writeFile(dir + '-filer.json', JSON.stringify([...parts.keys()].sort(), null, 2) + '\n')
  console.log(parts.size, 'filer til seilprøven')
}

async function pageParts(parts, version, template, license, pageType) {
  const flight = pageType === 'flight'
  const vinne = pageType === 'vinne' || pageType === 'gard'
  const walk = pageType === 'walk' || pageType === 'plough' || vinne
  const sailing = pageType === 'sailing'
  const preview = walk || sailing
  const data = new Map()
  function file(stem, ext, bytes) {
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    const name = stem + '-' + hash + '.' + ext
    parts.set(name, bytes)
    return name
  }
  const assets = {
    name: 'web-assets',
    setup(builder) {
      // Keep the game below the per-file limit. The loader waits for both
      // scripts before launchKirkereisen evaluates the imports, in any order.
      builder.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'engine' }))
      builder.onLoad({ filter: /.*/, namespace: 'engine' }, () => ({
        contents: 'module.exports = window.kirkereisenThree',
      }))
      // The hosted app loads the QR library separately, like the other
      // content-addressed assets. Offline builds still bundle it directly.
      builder.onResolve({ filter: /^qrcode-generator$/ }, () => ({ path: 'qr', namespace: 'journey' }))
      builder.onLoad({ filter: /.*/, namespace: 'journey' }, () => ({
        contents: 'export default window.kirkereisenQR',
      }))
      builder.onLoad({ filter: /\.(glb|json)$/ }, async ({ path }) => {
        const name = basename(path)
        // esbuild resolves static imports before eliminating unused activities.
        if (pageType === 'gard' && name === 'verdalselva.json') return { loader: 'json', contents: await readFile(path, 'utf8') }
        const raw = await readFile(path)
        const chunks = []
        for (let i = 0; i < raw.length; i += 786432) {
          const bytes = gzipSync(raw.subarray(i, i + 786432), { level: 7 })
          const url = file(name.replace('.', '-') + '-' + chunks.length, 'bin', bytes)
          chunks.push({ url, size: bytes.length })
        }
        data.set(name, { name, chunks })
        return { contents: 'export default gameFiles[' + JSON.stringify(name) + ']', loader: 'js' }
      })
    },
  }
  const options = {
    bundle: true,
    format: 'iife',
    target: 'es2020',
    minify: true,
    charset: 'utf8',
    write: false,
    legalComments: 'inline',
  }
  const qr = !flight && await build({
    ...options,
    stdin: { contents: "import qr from 'qrcode-generator'; window.kirkereisenQR = qr", resolveDir: process.cwd() },
  })
  const qrCode = qr && file('reisekode', 'js', Buffer.from('/*\n' + license + '*/\n' + qr.outputFiles[0].text))
  const three = await build({ ...options, entryPoints: ['three'], globalName: 'window.kirkereisenThree' })
  const engine = file('three', 'js', Buffer.from('/* Three.js\n' + license + '*/\n' + three.outputFiles[0].text))
  const game = await build({
    ...options,
    define: {
      WEB_VERSION: preview ? 'undefined' : JSON.stringify(version),
      WALK_TRIAL: JSON.stringify(walk),
      PLOUGH_TRIAL: JSON.stringify(vinne || pageType === 'plough'),
      VINNE_TRIAL: JSON.stringify(vinne),
      FARM_TRIAL: JSON.stringify(pageType === 'gard'),
    },
    entryPoints: [flight ? 'src/flight/preview.js' : 'src/game.js'],
    plugins: [assets],
    globalName: 'gameEntry',
  })
  const bytes = Buffer.from(
    '/* Three.js\n' +
      license +
      '*/\nwindow.launchKirkereisen=function(gameFiles){\n' +
      game.outputFiles[0].text +
      '\nreturn gameEntry.startup\n}',
  )
  const code = { launchKirkereisen: file('spill', 'js', bytes), ...(qrCode && { kirkereisenQR: qrCode }), kirkereisenThree: engine }
  const files = [...data.values()].sort((a, b) => a.name.localeCompare(b.name, 'nb'))
  const loader = await build({
    ...options,
    entryPoints: ['src/web-start.js'],
    define: { GAME_BUILD: JSON.stringify({ code, files }) },
  })
  const panel = await readFile('src/web-start.html', 'utf8')
  // Keep the manifest URL stable across releases. The icons use the game's versioned assets.
  const icons = []
  for (const size of [192, 512]) {
    const src = file('kirke', 'png', await readFile('src/kirke-' + size + '.png'))
    icons.push({ src, sizes: size + 'x' + size, type: 'image/png' })
  }
  const apple = file('kirke', 'png', await readFile('src/kirke-180.png'))
  const maskable = file('kirke', 'png', await readFile('src/kirke-maskable-512.png'))
  const manifest = {
    name: flight ? 'Kirkereisen · På vingene' : 'Kirkereisen',
    version,
    short_name: 'Kirkereisen',
    lang: 'nb',
    start_url: './',
    scope: './',
    display: 'fullscreen',
    background_color: '#83d6da',
    theme_color: '#143d36',
    icons: [...icons, { ...icons[1], src: maskable, purpose: 'maskable' }],
  }
  if (!preview) parts.set('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'))
  // Keep the largest portrait sheet cacheable across releases. The offline
  // file still embeds all its portraits so it can be opened without a server.
  const portraits = await readFile('blender/lokale.webp')
  const faces = !flight && file('portretter', 'webp', portraits)
  const page = template
    .replace('data:image/webp;base64,' + portraits.toString('base64'), faces)
    .replace(/<body\b[^>]*>/, tag => tag + '\n' + panel)
    .replace(/<svg\b[\s\S]*?<\/svg>/g, svg => svg.replace(/>\s+</g, '><'))
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, css) =>
      '<style>' + transformSync(css, { loader: 'css', minifyWhitespace: true }).code + '</style>')
    .replace(/^[ \t]+(?=<|[\w:-]+=")/gm, '')
    .replace(
      '<link rel="icon" href="data:," />',
      `${preview ? '' : '<link rel="manifest" href="manifest.json" />'}
    ${faces ? `<link rel="preload" href="${faces}" as="image" type="image/webp" />` : ''}
    <meta name="theme-color" content="${manifest.theme_color}" />
    <link rel="icon" href="${icons[0].src}" type="image/png" />
    <link rel="apple-touch-icon" sizes="180x180" href="${apple}" />`,
    )
    .replace('<main id="hud">', '<main id="hud" inert>')
    .replace(
      '<!--BUNDLE-->',
      () => '<script>' + loader.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
    )
  if (!page.includes('id="loadScreen"')) throw new Error('Mangler lasteskjerm')
  parts.set(sailing ? 'seiling.html' : walk ? 'tur.html' : 'index.html', Buffer.from(page))
}
