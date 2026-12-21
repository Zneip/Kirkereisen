// Run after npm run build. Standalone offline shortcuts alongside the in-game menu.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const template = await readFile('dist/Spill.html', 'utf8')
const source = await readFile('src/game.js', 'utf8')
const game = source
  .replace(
    'const pos = [...start]',
    'const pos = [...spawn]',
  )
  .replace(
    'hero.root.rotation.y = Math.PI',
    'rig.face(angle,pitch);hero.root.rotation.y = Math.PI - angle',
  )
assert.ok(game.includes('const pos = [...spawn]') && game.includes('rig.face(angle,pitch)'))
const { outputFiles } = await build({
  stdin: { contents: game, resolveDir: resolve('src') },
  bundle: true,
  format: 'iife',
  target: 'es2020',
  loader: { '.glb': 'binary' },
  minify: true,
  write: false,
  legalComments: 'inline',
})
const menu = `<style>
#trial {position:fixed;inset:0;display:grid;place-items:center;z-index:9999;overflow:auto;background:radial-gradient(ellipse at top,#c9ebcc, #73c2b4 60%,#549c91);padding:10px;}
#trial>div {text-align:center;background:#fff9eb;border-radius:24px;padding:clamp(10px,3vh,26px) 24px;width:min(92vw,700px);box-shadow:0 12px 32px #123b3733;}
#trial p {font-size:clamp(12px,3.8vh,15px);margin-top:6px;}
#trial h1 {font-size:clamp(22px,6.6vh,36px);line-height:1.1;}
#trial article {display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(6px,2vh,12px);margin-top:clamp(8px,2.5vh,22px);}
#trial button {display:grid;justify-items:center;gap:5px;align-items:center;min-width:0;font-size:clamp(13px,4vh,18px);line-height:1.1;background:#16443d;color:#fff9eb;padding:clamp(6px,2.2vh,14px) 4px;}
#trial button:hover,#trial button:focus-visible{background:#20584f}
#trial img,#trial svg {border-radius:50%;box-shadow:0 0 0 2px #f3bd56;background:radial-gradient(#fff3c9 18%,#88cfbe);width:min(17vh,106px,18vw);height:auto;}
#trial svg {padding:5px}
</style>
<section id="trial"><div>
<h1>Prøv Kirkereisen</h1>
<p>Velg hvor du vil starte. Prøven påvirker ikke den vanlige lagringen.</p>
<article>
<button id="shortcutGold"><svg viewBox="0 0 26 26"><use href="#found-gold"/></svg>Finn gull</button>
<button id="shortcutBear">Veien til Vera</button>
<button id="shortcutBerry"><svg viewBox="0 0 64 64"><path fill="#649928" d="M32 23Q8 22 10 4Q31 3 32 23Q40 3 56 6Q55 24 32 23Z"/><g fill="#5349ac" stroke="#263775" stroke-width="2"><circle cx="20" cy="31" r="13"/><circle cx="44" cy="31" r="13"/><circle cx="32" cy="45" r="14" fill="#476dce"/></g><path d="M15 26l5 -2m18 2l6 -2m-19 17l6 -3" stroke="#aacbff" stroke-width="4" stroke-linecap="round"/></svg>Plukk blåbær</button>
<button id="shortcutPer">Møt Per</button>
<button id="shortcutMower"><svg viewBox="0 0 64 64"><path stroke="#364753" stroke-width="4" fill="none" d="M3 9H11L31 43"/><rect x="21" y="36" width="41" height="12" rx="5" fill="#b43322"/><rect x="29" y="25" width="23" height="12" rx="3" fill="#283934"/><rect x="29" y="21" width="23" height="8" rx="4" fill="#eb5231"/><g fill="#fff8e3" stroke="#293939" stroke-width="6"><circle cx="28" cy="47" r="8"/><circle cx="53" cy="47" r="7"/></g></svg>Hent klipperen</button>
<button id="shortcutLawn"><svg viewBox="0 0 64 64"><path fill="#498641" d="M8 52L2 25L19 41L17 9L34 41L49 7L44 42L62 26L55 53Z"/><path fill="#83ba40" d="M7 55L10 31L25 46L33 12L38 45L60 33L54 55Z"/><path stroke="#35603d" stroke-width="5" stroke-linecap="round" d="M9 55H55"/></svg>Klipp plenen</button>
</article>
<p>Last siden på nytt for å bytte startsted.</p></div></section>
<script>
const starts={
 Gold:[[71.81,56.8],.14,{},.3],
 Per:[[255.78,-127.13],0,{}],
 Bear:[[1182,-125.25],1.57,{}],
 Berry:[[1174,-102.5],-.4,{bear:'search'},.25],
 Mower:[[284,-181.3],.72,{per:'search'},.15],
 Lawn:[[269.15,-129.45],0,{per:'mowing'}]
}
for (const [name,args] of Object.entries(starts)){
  const button=document.getElementById('shortcut'+name)
  if(name==='Per'||name==='Bear'){
    const art=document.getElementById(name.toLowerCase()+'Portrait').cloneNode()
    art.hidden=false
    art.removeAttribute('id')
    art.alt=''
    button.prepend(art)
  }
  button.onclick=()=>{document.getElementById('trial').remove();launch(...args)}
}
function launch(spawn,angle,progress,pitch=.018){
 const memory = new Map([['kirkereisen.samling.v1', JSON.stringify({coins:[0],...progress})]])
 const localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
/* Three.js and qrcode-generator (Copyright (c) 2009 Kazuhiko Arase)
${await readFile('node_modules/three/LICENSE', 'utf8')}*/
${outputFiles[0].text.replaceAll('</script', '<\\/script')}
}
</script>`
const cut = template.lastIndexOf('<script>')
assert.ok(cut > 0 && template.includes('id="bearPortrait"'))
await mkdir('dist/kontroll', { recursive: true })
await writeFile(
  'dist/kontroll/Oppdrag-41.1.html',
  template.slice(0, cut) + menu + template.slice(template.lastIndexOf('</script>') + 9),
)
