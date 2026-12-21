// Run after npm run build. The local trial starts on the pier, with its own
// in-memory progress so visiting Ytterøy won't change the player's journal.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const page = await readFile('dist/Spill.html', 'utf8')
const source = await readFile('src/game.js', 'utf8')
const contents = source.replace('const pos = [...start]', 'rig.face(0.46, 0.17)\n  const pos = landing(0)')
const cut = page.lastIndexOf('<script>')
assert.ok(contents !== source && cut > 0)
const { outputFiles } = await build({
  stdin: { contents, resolveDir: resolve('src') },
  bundle: true,
  format: 'iife',
  target: 'es2020',
  loader: { '.glb': 'binary' },
  minify: true,
  write: false,
  legalComments: 'inline',
})
const script = `<script>
/* Three.js and qrcode-generator (Copyright (c) 2009 Kazuhiko Arase)
${await readFile('node_modules/three/LICENSE', 'utf8')}*/
{
  const memory = new Map()
  const localStorage = {
    getItem: k => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v),
    removeItem: k => memory.delete(k),
  };
  ${outputFiles[0].text.replaceAll('</script', '<\\/script')}
}
</script>`
await mkdir('dist/kontroll', { recursive: true })
await writeFile(
  'dist/kontroll/Ferja.html',
  page.slice(0, cut) + script + page.slice(page.lastIndexOf('</script>') + 9),
)
