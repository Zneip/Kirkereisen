// Build a standalone, instrumented copy. No benchmark hooks or test saves in the game.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gameTemplate } from '../web-build.mjs'

const read = (file) => readFile(file, 'utf8')
let source = (await read('src/game.js')).replaceAll('\r\n','\n')
function edit(anchor, replacement) {
  if (!source.includes(anchor)) throw Error('Missing FPS hook: ' + anchor)
  source = source.replace(anchor, () => replacement)
}
source = source.replaceAll('requestAnimationFrame(frame)', 'route.schedule(frame)')
edit('route.schedule(frame)\n}', `
  const route = benchmark({ renderer, rig, pos, keys, clock, sites, approach, free, hero })
  route.schedule(frame)
}`)
edit('function frame(ms) {', `function frame(ms) {
    if (!route.begin(ms)) return`)
edit('lastCamera = camera', 'lastCamera = camera; route.end()')
edit('icons.render(renderer, camera', 'route.hud(); icons.render(renderer, camera')
edit('clock.update(seconds, pos, floor, camera)', 'clock.update(0, pos, floor, camera)')
if (!source.includes('renderer.info.reset()')) {
  edit('now += dt', 'renderer.info.reset(); now += dt')
}
if (process.argv.includes('--integrated')) edit("'high-performance'", "'low-power'")
const file = 'dist/kontroll/FPS.html'
const { outputFiles } = await build({
  stdin: {
    contents: "import { benchmark } from '../tests/fps-route.js'\n" + source,
    resolveDir: process.cwd() + '/src',
  },
  bundle: true,
  target: 'es2020',
  loader: { '.glb': 'binary' },
  minify: true,
  write: false,
})
const html = await gameTemplate()
const min = outputFiles[0].text.replaceAll('</script', '<\\/script')
await mkdir('dist/kontroll', { recursive: true })
await writeFile(file, html.replace('<!--BUNDLE-->', () => '<script>' + min + '</script>'))
console.log(file)
