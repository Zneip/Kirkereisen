// Generate a self-contained preview from the game's actual templates and badge code.
// No storage, game world, URL flags or hidden shortcuts are needed in the published game.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const source = await readFile('dist/Spill.html', 'utf8')
const js = (await readFile('src/pop.js', 'utf8')).replaceAll('export ', '')
const head = source
  .split('<main id="hud">')[0]
  .replace(/<title>.*?<\/title>/, '<title>Kirkereisen · Funn og fortellinger</title>')
const dialogs = ['firstCoin', 'firstSheep', 'borgeReward'].map((id) => {
  const start = source.indexOf('<dialog id="' + id + '"')
  return source.slice(start, source.indexOf('</dialog>', start) + 9)
})
const icons = source.match(/<svg id="found-(?:main|poi)Count"[^]*?<\/svg\s*>/g).join('')
const html =
  head.replace(
    '</style>',
    `
      body { background: #cff1ef; }
      .preview { position: fixed; inset: 0; min-height: 240px; background:
        radial-gradient(circle at 76% 30%, #ffefa5 0 5vw, transparent 5.15vw),
        linear-gradient(#6ec7da,#fff0c1 64%,#abd0a4); }
      .hills { position: absolute; width: 100%; height: 70%; bottom: 0; left: 0; }
      .preview h1 { position: relative; font: bold clamp(20px,4.8vh,32px) Georgia,serif;
        text-align: center; margin: 4vh auto; }
      .preview nav { position:absolute; bottom: 5%; width:min(680px,95%); left:50%;
        transform: translateX(-50%); display:flex; flex-wrap:wrap; gap:8px; justify-content:center; }
      .preview button { min-height:42px; font-size:15px; padding:9px 15px; border-radius:18px; box-shadow: 0 3px #142e2c77; }
      .preview button[aria-pressed=true] { background:#fcd578; color:#153d35; }
      #pickups:has(.named), #pickups { top:36%; }
      @media(max-height:380px) { .preview button { padding:6px 11px; font-size:14px; } }
    </style>`,
  ) +
  `
  <svg style="position:absolute" width="0" height="0">${icons}</svg>
  <section class="preview">
    <svg class="hills" viewBox="0 0 900 420" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 80L90 20L174 90L275 54L430 160L595 102L664 112L764 49L925 134V425H0Z" fill="#699a96"/>
      <path d="M0 120L55 94L152 137L211 100L432 183L608 141L720 164L834 89L900 112V435H0" fill="#477f78"/>
      <path d="M0 225Q330 126 640 199L901 187V440H0" fill="#7fb6a9"/>
      <path d="M0 167Q142 172 395 243Q736 197 900 152V420H0" fill="#609560"/>
      <path d="M0 196Q167 240 480 248Q785 182 900 215V420H0" fill="#89aa53"/>
      <path d="M164 146V111L180 94L195 111V146M180 96L164 90L180 29L195 90Z" fill="#2c4c4d"/>
      <path d="M164 180V90L180 79L195 90V120H253V180" fill="#fff7de"/>
      <path d="M196 134V104H239L261 134Z" fill="#a34224"/>
      <path d="M0 160Q211 158 525 267Q750 211 900 249V420H0" fill="#386950"/>
      <path d="M0 224Q308 189 540 278Q837 182 900 165V420H0" fill="#244f43"/>
    </svg>
    <h1>Kirkereisen · Funn og fortellinger</h1>
    <nav>
      <button>Kirke</button><button>Interessepunkt</button><button>Gjenbesøk</button><button>Gullsau</button>
      <button>Sølvsau</button><button>Bronsesau</button><button>Diamantsau</button>
      <button>Mynt</button><button class="green">Solgunn</button><button class="green">Lille Krølle</button><button class="green">Børge</button>
    </nav>
  </section>
  ${dialogs.join('\n')}
  <script>
  ${js}
  const $=id=>document.getElementById(id)
  const pop=pickupPop($)
  const buttons=[...document.querySelectorAll('nav button')]
  const actions=[
    ()=>pop('mainCount','Levanger kirke'),
    ()=>pop('poiCount','Klokketårnet på Tautra'),
    ()=>pop('mainCount','Verdalsøra kapell',0),
    ...['Gullsau','Sølvsau','Bronsesau','Diamantsau'].map(name=>()=>pop('wool', name)),
    ()=>pop('purse','Kollektpenger'),
    ()=>story('firstCoin','purse','Kollektpenger'),
    ()=>story('firstSheep','wool','Sølvsau'),
    ()=>story('borgeReward','purse','Kollektpenger',20),
  ]
  function story(id,kind,name,amount=1) {
    const d=$(id)
    d.querySelector('button').onclick=()=>d.close()
    d.showModal()
    pop(kind,name,amount,d)
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    $('pickups').replaceChildren()
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    actions[i]()
  })
  buttons[0].click()
  </script>
</body></html>`
await mkdir('dist/kontroll', { recursive: true })
await writeFile('dist/kontroll/Funn-19.html', html)
