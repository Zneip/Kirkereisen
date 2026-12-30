import { buildWeb, gameTemplate } from './web-build.mjs'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { watch } from 'node:fs'

async function pack() {
  const { outputFiles } = await build({
    entryPoints: ['src/game.js'],
    define: { WEB_VERSION: 'undefined', WALK_TRIAL: 'false' },
    bundle: true,
    format: 'iife',
    target: 'es2020',
    loader: { '.glb': 'binary' },
    minify: true,
    write: false,
    legalComments: 'inline',
  })
  const template = await gameTemplate()
  const license = (await readFile('node_modules/three/LICENSE', 'utf8')).replace('three.js authors', 'three.js authors\nqrcode-generator · Copyright (c) 2009 Kazuhiko Arase')
  const js = outputFiles[0].text.replaceAll('</script', '<\\/script')
  const page = template.replace(
    '<!--BUNDLE-->',
    () => '<script>\n/* Three.js\n' + license + '*/\n' + js + '\n</script>',
  )
  await mkdir('dist', { recursive: true })
  await writeFile('dist/Spill.html', page)
  await mkdir('dist/kontroll', { recursive: true })
  await writeFile('dist/kontroll/Kajakk-Vuku.html', page.replace('<body>', '<body data-preview="Padle kajakk">'))
  await writeFile('dist/kontroll/Regatta.html', page.replace('<body>', '<body data-preview="Ytterøy rundt">'))
  await writeFile('dist/kontroll/Fly-60.html', page.replace('<body>', '<body data-preview="Fly fra Hårskallen">'))
  await writeFile('dist/kontroll/Fiske-56.html', page.replace('<body>', '<body data-preview="Skjækerfossen">'))
  await writeFile('dist/kontroll/Nesvatnet-51.html', page.replace('<body>', '<body data-preview="Sabine og Gudlaug">'))
  await writeFile('dist/kontroll/Pilegrimer-52.html', page.replace('<body>', '<body data-preview="Savnet pilegrim">'))
  await writeFile('dist/kontroll/Plen-51.html', page.replace('<body>', '<body data-preview="Klipp plenen">'))
  await writeFile('dist/kontroll/Ti-pa-topp-45.html', page.replace('<body>', '<body data-preview="Ti på topp">'))
  await writeFile('dist/kontroll/Hyttetun-48.html', page.replace('<body>', '<body data-preview="Hyttetun">'))
  await writeFile('dist/kontroll/Planting-48.html', page.replace('<body>', '<body data-preview="Så trefrø">'))
  await writeFile('dist/kontroll/Hytte-44.html', page.replace('<body>', '<body data-preview="Bygg hytte">'))
  await writeFile('dist/kontroll/Hyttenatt-44.html', page.replace('<body>', '<body data-preview="Natt på hytta">'))
  await writeFile('dist/kontroll/Hovatnet-43.html', page.replace('<body>', '<body data-preview="Dag Petter">'))
  await writeFile('dist/kontroll/Baatlaan-43.html', page.replace('<body>', '<body data-preview="Lån båten">'))
  console.log('Åpne dist/Spill.html i nettleseren.')
  await buildWeb(template,license)
}
await pack()
if (process.argv.includes('--watch')) {
  await import('./dev.mjs')
  let timer
  for (const path of ['src', 'blender'])
    watch(path, () => {
      clearTimeout(timer)
      timer = setTimeout(() => pack().catch(console.error), 150)
    })
}
