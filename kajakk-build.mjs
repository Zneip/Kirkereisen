import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'

const { outputFiles } = await build({
  entryPoints: ['src/kayak/preview.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  loader: { '.glb': 'binary' },
  write: false,
  minify: true,
  legalComments: 'inline',
})
const html = await readFile('src/kayak/index.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const code = outputFiles[0].text.replaceAll('</script', '<\\/script')
await mkdir('dist', { recursive: true })
await writeFile(
  'dist/Kajakk.html',
  html.replace('<!--BUNDLE-->', () => '<script>/* Three.js\n' + license + '*/\n' + code + '</script>'),
)
console.log('Åpne dist/Kajakk.html i nettleseren.')
