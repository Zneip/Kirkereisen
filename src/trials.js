import { landing, destinations } from './world.js'
import { dock as regattaDock } from './regatta/race.js'
import { base, dockView, harbors } from './regatta/harbors.js'
import { courses } from './flight/courses.js'
import { trailStart } from './flight/ramp.js'
import { memorial } from './stiklestad.js'
import { doorstep } from './mule.js'
import { peaks } from './landmarks.js'
import places from './funn.json' with { type: 'json' }

import { fishingBank, gate } from './verdalen.js'
import { per } from './errand-sites.js'
import { jobs, residents, jobById, portraitPosition } from './jobs.js'
import { shops } from './market.js'
import { rankAdmin } from './rank-admin.js'
import { activityReport } from './activity-report.js'
import { boardOwner } from './score-store.js'
import { isGameOrigin } from './game-origins.js'
import { validBoard } from './drive-plans.js'
const categories = ['Oppdrag', 'På tur', 'Funn', 'Butikker', 'Lokale', 'Maskiner']
const trialLogs = [
  '-79705,46261', '-79449,45601', '-79311,44529', '-79182,41823', '-79393,44265',
  '-75549,38277', '-77663,41730', '-74432,38518', '-76079,38664', '-77530,40713',
  '-76786,40782', '-77368,40079', '-76596,40767', '-76407,39832', '-77582,42857',
]
// Stand a little to one side so the speech button leaves the face visible.
const beside = ([x, z], dx = -2.47) => [x + dx, z + 1.37]
const beforeCoin = [places.coins[0][0], places.coins[0][1] + 2.48]
const quay = harbors.find(p => p.id === 'levanger')
// Register new playtests here so they appear in Admin in the main app.
export const trials = [
  [
    ['Klipp plenen', 'Kjør i striper', 'lawn', [269, -129.35], 0, { per: 'mowing' }],
    ['Finn klipperen', 'Følg motorlyden', 'mower', [284, -181.3], 0.72, { per: 'search' }],
    ['Møt Per', 'Ved kapellet', 'per', beside(per), 0, {}],
    ['Bjørnen', 'På vei til Vera', 'bear', [1182, -125.25], 1.57, {}],
    ['Plukk blåbær', 'Finn en neve', 'berry', [1174, -102.5], -0.4, { bear: 'search' }],
    ['Gi blåbær', 'Åpne veien', 'bear', [1187.4, -126.8], 1.56, { bear: 'carrying' }],
    ['Dagsoppdrag', jobs.length + 2 + ' klare i Samling', 'per', beside(per), 0, {
      per: 'paid', bear: 'fed', jobs: Object.fromEntries(jobs.map(j => [j.id, { stage: 'paid' }])),
    }],
  ],
  [
    ['Seil fritt', 'Fra Ytterøy · 9 brygger', 'regatta', regattaDock, dockView(base), {}, false, 185, 'intro'],
    ['Seil fra Levanger', 'Start til fots på brygga', 'regatta', [quay.x, quay.z], dockView(quay), {}, false, 185, 'shore'],
    ['Finn gull', 'Bruk hakka', 'gold', [71.81, 56.8], 0.14, {}],
    ['Ta ferja', 'Til Ytterøy', 'boat', landing(0), 0.46, {}],
    ['Fisk i fjorden', 'Følg med på duppen', 'fish', [-4, -13], 0.4, {}],
    ['Hogg tre', 'Prøv øksa', 'tree', [-14.83, 32.21], -1.57, {}],
    [
      'Bygg bru',
      'Med tre i sekken',
      'bridge',
      [515, -54],
      0,
      { cut: ['51034,-4968', '51508,-4441', '50939,-4454'] },
    ],
    ['Bank på døra', 'Besøk Børge', 'borge', doorstep, -0.3, {}],
    ['Skjækerfossen', 'Laks og ørret', 'fish', fishingBank, 0.015, {}],
    ['Gruvegangen', 'Finn gull', 'gold', [gate[0], gate[1] - 6], Math.PI, {}],
    ['Svenskegrensa', 'Jämtlandsvegen', 'tree', [1232, 228], 1.08, {}],
    ['Stiklestad 2030', 'Les om jubileet', 'memorial', [memorial[0] - 1.9, memorial[1] + 2.7], -0.44, {}],
    ['Padle kajakk', 'Vuku kirke · Verdalselva', 'kayak', [565.48, -42.68], -0.68, {}, false, 163],
    ['Ytterøy rundt', 'Vest for ferjekaia', 'regatta', regattaDock, dockView(base), {}, false, 185, 'shore'],
    ...courses.map(c => [
      'Fly fra ' + c.peak.name, c.level + ' · ' + c.rings + ' ringer', 'peak',
      trailStart(c), c.start.yaw, { summits: [c.peak.id] }, false,
      { haar: 76, haervola: 737, havren: 130, hermann: 40 }[c.peak.id],
    ]),
  ],
  [
    ['Første mynt', 'Møt Solgunn', 'coin', beforeCoin, 0, { coins: [] }],
    [
      'Gi kollekt',
      'Finn mynt nr. 50',
      'gift',
      beforeCoin,
      0,
      { coins: Array.from({ length: 49 }, (_, i) => i + 1) },
    ],
    ['Lille Krølle', 'Finn den første sauen', 'wool', [-321, -21], Math.PI, {}],
    ['Hermannssnasa', 'Toppminne', 'peak', peaks[0].point, -1.9, { sheep: [3] }],
    ['Hårskallen', 'Gullsau på fjellet', 'peak', peaks[1].point, 1.28, { sheep: [3] }],
    ['Reisekartet', 'Alle steder åpne', 'map', landing(0), 0.46, { bear: 'fed' }, true],
    ['Plukk epler', 'Gå bort til treet', 'apple', [-3.65, 18], -Math.PI / 2, {}],
    ['Plukk bringebær', 'På vei til Vera', 'raspberry', [984.81, -163.9], 2.23, {}],
    ['Ti på topp', 'Siste varde · kikkert', 'peak', peaks.find((p) => p.id === 'stokk').point, -2.46,
      { coins: [], summits: peaks.filter((p) => p.id !== 'stokk').map((p) => p.id) }],
    ['Kollektmester', 'Finn siste mynt', 'coin', beforeCoin, 0,
      { coins: places.coins.map((_, i) => i).slice(1) }],
  ],
  shops.map((shop, i) => [
    shop.title,
    shop.town,
    shop.smith ? 'gold' : 'fish',
    // Start outside the pickup radius of the coin on the road at Verdalsøra.
    [shop.x - (i === 5 ? 0.9 : 0), shop.z + (i === 1 ? 0.15 : 0.55)],
    0,
    {
      fish: {
        Torsk: { count: 2, length: 80, weight: 5500 },
        Sei: { count: 1, length: 53, weight: 1460 },
      },
      basket: { Torsk: { count: 2, grams: 7450 }, Sei: { count: 1, grams: 1460 } },
      gold: { '11,10': 18, '12,10': 7 },
      ore: ['11,10', '12,10'],
    },
  ]),
  [
    ...residents.map((j, i) => [
      j.name,
      j.place,
      'local' + i,
      j.kind === 'tractor' ? [j.at[0], j.at[1] + 2.65] : j.kind === 'timber'
        ? [318.05, -127.54]
        : j.kind === 'camp'
          ? [868.8, 266.36]
        : j.kind === 'row'
          ? [-160.02, 462.34]
        : j.id === 'sunniva'
          ? [-122.5, 123.75]
          : j.partner ? beside(j.at, 2.35)
          : j.role
            ? [j.at[0], j.at[1] + 2.1]
            : beside(j.at, j.id === 'henning' ? 2.47 : -2.47),
      j.id === 'ole' ? 0.26 : j.id === 'sunniva' ? Math.PI : j.kind === 'row' ? -0.16 : 0,
      j.kind === 'camp' ? { cut: trialLogs.slice(0, 3), fish: { Sei: { count: 1, length: 45, weight: 800 } },
        basket: { Sei: { count: 1, grams: 800 } } } : j.kind === 'timber' ? { cut: ['51034,-4968', '51508,-4441', '50939,-4454'] } : {},
    ]),
    [
      'Lån båten',
      'Fisk på Hovatnet',
      'fish',
      [-160.02, 462.34],
      -0.16,
      { jobs: { dagpetter: { stage: 'paid' } } },
    ],
    [
      'Bygg hytte',
      '15 tømmer · solnedgang',
      'tree',
      [-153, 486],
      -Math.PI / 2,
      { cut: trialLogs },
      false, 828,
    ],
    [
      'Natt på hytta',
      'Sov eller gå en tur',
      'tree',
      [-153.6, 485],
      -1.44,
      { cut: trialLogs, cabin: { name:'Solgløtt',x:-160,z:486,style:0,turn:2,moves:0 } },
      false, 930,
    ],
    [
      'Så trefrø',
      'Tre frø i sekken',
      'tree',
      [315, -124],
      0,
      { cut: ['51034,-4968', '51508,-4441', '50939,-4454'], grove: { sold: 3 } },
    ],
    [
      'Ricky på sporet',
      'Første hundekjeks',
      'local10',
      [-119, 141],
      Math.PI,
      { jobs: { sunniva: { stage: 'active' } } },
    ],
    ['Klipp hos Bjørn', 'På Okkenhaug', 'lawn', [211, 73], 0, { jobs: { bjorn: { stage: 'mowing' } } }],
    [
      'Kjør til Bjørn',
      'Hent klipperen',
      'mower',
      [240, 40.6],
      0,
      { jobs: { bjorn: { stage: 'active' } } },
    ],
    [
      'Fem fisk',
      'Lever til Stian',
      'fish',
      beside(jobById.stian.at),
      0,
      {
        fish: { Sei: { count: 6, length: 65, weight: 2400 } },
        basket: { Sei: { count: 6, grams: 10200 } },
      },
    ],
    [
      'Hyttetun',
      'Bygg tilbehør · 54 tømmer',
      'tree',
      [-153.6, 485],
      -1.44,
      {
        cut: [...trialLogs,
          '-77249,39338', '-77476,47012', '-76901,45841', '-77041,39857', '-77443,46530',
          '-77613,39536', '-77461,41828', '-77416,40427', '-77531,43351', '-77542,41201',
          '-74525,43719', '-76993,39160', '-76459,41053', '-74851,43600', '-75810,41591',
          '-74394,43533', '-74738,43369', '-75946,38799', '-75070,41379', '-76766,39792',
          '-75205,43676', '-73002,38006', '-73392,37793', '-75519,38039', '-73178,40333',
          '-74219,39086', '-71612,42574', '-74225,36715', '-75566,38646', '-75368,39097',
          '-73423,38485', '-70281,43964', '-69781,43798', '-75248,38465', '-69507,43190',
          '-69946,44224', '-75165,39473', '-74729,38483', '-74029,39253', '-73654,39225',
          '-74995,37171', '-74607,40071', '-75029,38971', '-76347,38582', '-76182,38986',
          '-69770,43240', '-74435,36940', '-70617,35991', '-70617,35171', '-70553,34937',
          '-70612,37382', '-70750,35643',
        ],
        grove: { sold: 3 },
        cabin: { name:'Solgløtt',x:-160,z:486,style:0,turn:2,moves:0 },
      },
      false, 810,
    ],
    ['Savnet pilegrim', 'Vis Ingrid veien', 'local13', [352.35, 263.2], 0, {}],
    ['Ved Olskjelda', 'Tre pilegrimer i følge', 'local13', [872, 270.5], 0,
      { pilgrims: { following: [2, 5, 8] } }],
    ['Siste pilegrim', 'Til Stiklestad kirke', 'local13', [333.99, -113], 0,
      { pilgrims: { safe: [0, 2, 3, 4, 5, 6, 7, 8], following: [1] } }],
  ],
].map((rows) =>
  rows.map(([title, detail, icon, pos, yaw, bag, explore, daytime = 0, sailing]) => ({
    title,
    sailing,
    detail,
    icon,
    pos,
    yaw,
    bag: { coins: [0], ...bag },
    daytime,
    visited: explore ? destinations.map((s) => s.id) : [],
    explore,
  })),
)

const art = {
  regatta: '<path fill="#147498" d="M4 45H61L50 57H16Z"/><path fill="#fc681c" d="M26 4 56 41H26Z"/><path fill="#fff5d8" stroke="#174c70" stroke-width="2" d="M21 10V41H5Z"/><path stroke="#ffdd64" stroke-width="5" d="M26 34H48"/>',
  kayak: '<path fill="none" stroke="#268eac" stroke-width="4" d="M3 46q7-6 14 0t14 0 14 0 15 0M7 55q7-6 14 0t14 0 14 0"/><path fill="#fc8826" stroke="#b84514" stroke-width="2" d="M2 28Q32 5 62 28Q32 51 2 28Z"/><ellipse cx="32" cy="28" rx="10" ry="6" fill="#123649"/><path stroke="#113851" stroke-width="3" d="M14 9l36 38"/><path stroke="#ffc129" stroke-linecap="round" stroke-width="8" d="M12 7l6 6m28 30 6 6"/>',
  lawn: '<path fill="#417c42" d="M7 54L1 25L19 41L17 9L34 41L49 7L44 42L62 26L55 54Z"/><path fill="#8bb933" d="M7 55L10 31L25 46L33 12L38 45L60 33L54 55Z"/><path stroke="#35603d" stroke-width="5" stroke-linecap="round" d="M9 55H55"/>',
  mower:
    '<path stroke="#364753" stroke-width="4" fill="none" d="M3 9H11L31 43"/><rect x="21" y="36" width="41" height="12" rx="5" fill="#b43322"/><rect x="29" y="25" width="23" height="12" rx="3" fill="#283934"/><rect x="29" y="21" width="23" height="8" rx="4" fill="#eb5231"/><g fill="#fff8e3" stroke="#293939" stroke-width="6"><circle cx="28" cy="47" r="8"/><circle cx="53" cy="47" r="7"/></g>',
  berry:
    '<path fill="#649928" d="M32 23Q8 22 10 4Q31 3 32 23Q40 3 56 6Q55 24 32 23Z"/><g fill="#5349ac" stroke="#263775" stroke-width="2"><circle cx="20" cy="31" r="13"/><circle cx="44" cy="31" r="13"/><circle cx="32" cy="45" r="14" fill="#476dce"/></g><path d="M15 26l5 -2m18 2l6 -2m-19 17l6 -3" stroke="#aacbff" stroke-width="4" stroke-linecap="round"/>',
  boat: '<path fill="#fff" stroke="#275968" stroke-width="3" d="M11 43V22H53V43ZM24 22V12H40V22Z"/><path stroke="#297282" stroke-width="6" stroke-dasharray="7 4" d="M18 31H47"/><path fill="#b74931" d="M2 40H62L52 52H12Z"/><path stroke="#258ba6" stroke-width="4" d="M2 55H62"/>',
  fish: '<path fill="#267777" d="M17 32L3 17V47ZM15 32Q37 4 61 32Q37 60 15 32"/><path fill="#ffb630" d="M23 33L37 47V32"/><circle fill="white" cx="46" cy="28" r="4"/>',
  tree: '<path stroke="#7f4b2f" stroke-width="8" d="M32 43V60"/><path fill="#195742" d="M32 5L12 31H20L5 49H59L44 31H52Z"/><path fill="#43804a" d="M32 5L12 31H20L5 49H32Z"/>',
  bridge:
    '<path stroke="#2d8b9b" stroke-width="7" d="M7 49H57"/><path stroke="#824324" stroke-width="6" fill="none" d="M6 42V17M58 17V42M4 36Q32 23 60 36M4 22Q32 9 60 22"/>',
  peak: '<path fill="#618484" d="M2 53L29 8L61 53Z"/><path fill="#fff" d="M29 8L17 28L24 25L32 32L38 26L44 29Z"/><path stroke="#a7442b" stroke-width="3" d="M42 33V7"/><path fill="#dc592b" d="M42 7H60L55 12L60 18H42Z"/>',
  gift: '<path fill="#c4503c" d="M32 55L11 35C-11 12 21 1 32 19C43 1 75 12 53 35Z"/>',
  map: '<path d="M5 17L23 9L41 17L59 9V47L41 55L23 47L5 55Z M23 9V47 M41 17V55" stroke="#225947" stroke-width="4" fill="#feefac"/><path fill="#cd5731" d="M34 18L43 38L34 34L25 38Z"/>',
}

function picture(name, $) {
  if (name.startsWith('local')) {
    const i = Number(name.slice(5))
    if (residents[i].kind === 'tractor') return '<span class="localFace" data-tractor="true"></span>'
    return '<span class="localFace" style="background-position:' + portraitPosition(residents[i].model) + '"></span>'
  }
  if (['bear', 'per', 'borge'].includes(name)) {
    const image = $(name + 'Portrait')
    return '<img alt="" src="' + image.src + '"/>'
  }
  const id = {
    apple: 'ripe-apple',
    raspberry: 'ripe-berry',
    coin: 'found-purse',
    gold: 'found-gold',
    wool: 'lamb-medal',
    memorial: 'olavCross',
  }[name]
  return (
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (id ? '26 26' : '64 64') +
    '">' +
    (id ? '<use href="#' + id + '"/>' : art[name]) +
    '</svg>'
  )
}

const machineStyle = `<style>
#trialMachines{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#trialMachines section{
  --ink:#174e41;--tint:#e4eee0;--edge:#c8dccd;
  display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;color:var(--ink)
}
#trialMachines section+section{--ink:#204b62;--tint:#e2edf1;--edge:#c6dbe3}
#trialMachines h3{
  grid-column:1/-1;display:flex;align-items:center;gap:9px;margin:0 0 2px;
  border-radius:14px;background:var(--ink);color:#fff9eb;padding:4px 12px 4px 5px;
  font:700 19px Georgia,serif
}
#trialMachines .trialArt{width:34px}
#trialMachines small{margin-left:auto;color:inherit;font:600 13px system-ui}
#trials #trialMachines button{
  border-radius:10px;min-height:44px;padding:0;background:var(--tint);
  border:1px solid var(--edge);text-align:center;font-size:16px;font-weight:750;font-variant-numeric:tabular-nums
}
#trials #trialMachines button[aria-current=true],#trials #trialMachines button:active{
  background:#ffe49a;color:#49320b;border-color:#d39929;box-shadow:inset 0 0 0 1px #edb13d
}
@media(hover:hover){#trials #trialMachines button:hover{background:var(--ink);color:white}}
@media(max-height:460px){
  #trials:has(#trialMachines:not([hidden])) header{padding-block:3px 2px}
  #trials:has(#trialMachines:not([hidden])) #trialClose{height:38px;min-height:38px}
  #trials:has(#trialMachines:not([hidden])) #trialTabs{margin-bottom:5px}
  #trials:has(#trialMachines:not([hidden])) #trialTabs button{min-height:38px}
  #trialMachines:not([hidden])~#trialFooter:has(#trialBack[hidden]){display:none}
  #trialMachines{gap:12px}
  #trialMachines section{gap:4px}
  #trialMachines h3{margin:0;padding-block:2px;font-size:17px}
  #trialMachines .trialArt{width:30px}
  #trials #trialMachines button{min-height:clamp(33px,calc((95dvh - 160px)/6),44px)}
}
@media(max-width:660px){
  #trialMachines{grid-template-columns:1fr}
  #trialMachines section{grid-template-columns:repeat(auto-fit,minmax(40px,1fr))}
  #trialMachines h3{position:sticky;top:0;z-index:1}
  #trials #trialMachines button{min-height:41px}
}
</style>`

// Local previews can run trials without the network, but never get admin access.
export function trialMenu($, open, select, testDrive) {
  const admin = rankAdmin($)
  const report = activityReport($)
  const ranksTab = categories.length, statsTab = ranksTab + 1
  const online = isGameOrigin(globalThis.location?.origin)
  $('trialRanks').hidden = $('trialStats').hidden = !online
  const panel = $('trials'),
    message = $('pinStatus')
  let token = null, attempt = 0, pending = false
  let code = '',
    unlocked = false,
    category = 0,
    running = false
  function dots(text = 'Tast den sekssifrede koden') {
    message.textContent = text
    $('pinDots').textContent = '●'.repeat(code.length) + '○'.repeat(6 - code.length)
  }
  async function digit(key) {
    if (!panel.open || unlocked || pending || !online) return
    if (key === 'Backspace') code = code.slice(0, -1)
    else if (/^\d$/.test(key)) code += key
    if (code.length < 6) return dots()
    const id = ++attempt
    pending = true
    dots('Sjekker kode …')
    const login = boardOwner.unlock(code)
    code = ''
    try {
      const access = await login
      if (id !== attempt || !panel.open) return
      token = access
    } catch (error) {
      if (id !== attempt || !panel.open) return
      return dots(error.status === 401 ? 'Feil kode. Prøv igjen.'
        : error.status === 429 ? 'For mange forsøk. Vent litt og prøv igjen.'
          : 'Fikk ikke sjekket koden. Sjekk nettet og prøv igjen.')
    } finally {
      if (id === attempt) pending = false
    }
    unlocked = true
    display()
    $(category === statsTab ? 'trialStats' : category === ranksTab ? 'trialRanks' : 'trialTab' + category).focus()
  }
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Backspace']
  for (const key of digits) {
    const b = document.createElement('button')
    b.textContent = key === 'Backspace' ? '⌫' : key
    if (key === 'Backspace') b.setAttribute('aria-label', 'Slett siffer')
    b.onclick = () => digit(key)
    $('pinKeys').append(b)
  }
  function startTrial(trial) {
    running = true
    $('trialOpen').toggleAttribute('data-testing', true)
    $('brandTitle').textContent = 'Prøver'
    select(trial)
  }
  function makeButton(trial) {
    const b = document.createElement('button')
    b.innerHTML =
      '<span class="trialArt">' +
      picture(trial.icon, $) +
      '</span><span>' +
      trial.title +
      '<small>' +
      trial.detail +
      '</small></span>'
    b.onclick = () => {
      if (!panel.open || !unlocked) return
      panel.close()
      startTrial(trial)
    }
    return b
  }
  const machines = $('trialMachines')
  let lastBoard
  function machineGroup(id) {
    const job = jobById[id]
    const group = document.createElement('section')
    const title = document.createElement('h3')
    const portrait = picture('local' + residents.indexOf(job), $)
    const machine = id === 'kaare' ? 'Papirmaskin 1' : 'Svinghjul'
    title.innerHTML = '<span class="trialArt">' + portrait + '</span>' + job.name + '<small>' + machine + '</small>'
    group.append(title)
    // One button per save slot, including reflected boards.
    for (let i = 0; validBoard(id, i); i++) {
      const button = document.createElement('button')
      button.textContent = String(i + 1)
      button.setAttribute('aria-label', job.name + ' · Brett ' + (i + 1))
      button.onclick = () => {
        if (!unlocked || !panel.open || category !== 5) return
        lastBoard?.setAttribute('aria-current', 'false')
        lastBoard = button
        button.setAttribute('aria-current', 'true')
        testDrive(id, i, token)
      }
      group.append(button)
    }
    return group
  }
  const options = []
  function display() {
    const managing = !!token && unlocked && category === ranksTab
    const stats = !!token && unlocked && category === statsTab
    machines.hidden = !unlocked || category !== 5
    if (!machines.hidden && !machines.childElementCount) {
      panel.insertAdjacentHTML?.('afterbegin', machineStyle)
      machines.replaceChildren(machineGroup('selmar'), machineGroup('kaare'))
    }
    $('trialInfo').textContent = category === 5
      ? 'Velg et brett. Trykk «Rediger» for å endre det eller «Vis løsning» for å se fasiten.'
      : 'Prøvene lagres ikke. Trykk på kirken igjen for å bytte prøve.'
    $('trialReport').hidden = !stats
    $('trialStats').setAttribute('aria-pressed', String(stats))
    if (stats) report.start(token)
    else report.reset()
    $('trialAdmin').hidden = !managing
    $('trialFooter').hidden = managing || stats
    $('trialCards').hidden = managing || stats || category === 5
    $('trialRanks').setAttribute('aria-pressed', String(managing))
    if (managing) admin.start(token)
    else admin.reset()
    $('trialPin').hidden = unlocked
    $('trialSelect').hidden = !unlocked
    $('trialsTitle').textContent = stats ? 'Spillstatistikk' : managing ? 'Administrer topplister' : !unlocked ? 'Admin' : category === 5 ? 'Velg brett' : 'Velg prøve'
    $('trialBack').hidden = !running
    if (unlocked) {
      if (!$('trialCards').hidden) {
        options[category] ??= trials[category].map(makeButton)
        $('trialCards').replaceChildren(...options[category])
      }
      categories.forEach((_, i) =>
        $('trialTab' + i).setAttribute('aria-pressed', String(category === i)),
      )
    } else dots()
  }
  categories.forEach(
    (_, i) =>
      ($('trialTab' + i).onclick = () => {
        category = i
        if (i===5 && online && !token) unlocked=false
        display()
      }),
  )
  $('trialOpen').onclick = () => {
    if (panel.open || !open()) return
    code = ''
    unlocked = running || !online
    if (!running || category >= ranksTab) category = 0
    display()
    panel.showModal()
  }
  $('trialClose').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    ++attempt
    pending = unlocked = false
    token = null
    code = ''
    admin.reset()
    report.reset()
  })
  function openAdminPage(page) {
    if (!online || !panel.open || !unlocked || category === page) return
    category = page
    if (!token) unlocked = false
    display()
  }
  $('trialRanks').onclick = () => openAdminPage(ranksTab)
  $('trialStats').onclick = () => openAdminPage(statsTab)
  $('trialBack').onclick = () => {
    if (!running || !panel.open) return
    panel.close()
    running = false
    unlocked = false
    $('trialOpen').toggleAttribute('data-testing', false)
    $('brandTitle').textContent = 'Kirkereisen'
    select(null)
  }
  panel.addEventListener('keydown', (e) => {
    if (unlocked || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (digits.includes(e.key)) {
      e.preventDefault()
      digit(e.key)
    }
  })
  return (title) => {
    const trial = trials.flat().find((entry) => entry.title === title)
    if (trial) startTrial(trial)
  }
}
