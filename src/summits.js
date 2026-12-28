import { atSummit, peaks, summitTarget } from './landmarks.js'
import { telescope } from './telescope.js'

const summitPay = 10, medalPay = 100

export function readSummits(raw, sheep, diamond) {
  // Only saves from before the summit list existed used the two sheep as proof.
  const ids = Array.isArray(raw?.summits) ? raw.summits
    : [diamond && 'hermann', sheep.includes(1) && 'haar']
  const summits = peaks.filter((p) => ids.includes(p.id)).map((p) => p.id)
  const summitDates = {}
  for (const id of summits) {
    const stamp = raw?.summitDates?.[id]
    if (Number.isSafeInteger(stamp) && stamp > 0 && stamp < 8640000000000000) summitDates[id] = stamp
  }
  return { summits, summitDates }
}

// Derived like the other quest rewards. Nothing to pay twice on restore or merge.
export const summitCoins = ({ summits = [] }) =>
  summits.length * summitPay + (summits.length === peaks.length ? medalPay : 0)

const metres = (p) => (p.moh === 1035 ? '1 035' : p.moh) + ' moh.'
const dated = (t) => t ? new Date(t).toLocaleDateString('nb-NO', { timeZone: 'Europe/Oslo' }) : 'Tidligere besøk'
const ordered = [...peaks].sort((a, b) => a.moh - b.moh)

// Small illustrated patches. The two original top memories keep their own artwork.
function patch(id) {
  const [sky, hill, accent, motif] = {
    korshylla: ['#8cdbea', '#287988', '#ffdf8d',
      '<path fill="#13455b" d="M33 89h92l-13 16H47z"/><path fill="ivory" d="M49 88V70h14V55h29v15h16v18z"/><path d="M53 79h48M68 62h18" stroke="#2f718a" stroke-width="6"/><path fill="#d54a30" d="M85 55V39h7v16z"/>'],
    bolaas: ['#f1a378', '#3d6783', '#ffe694',
      '<path d="M80 45v63" stroke-width="6" stroke="#533a2d"/><path fill="#be3630" d="M83 44l44 13-44 16z"/><path fill="#ffeadd" d="M45 58l11 4 13-6-13 12z"/>'],
    storheia: ['#74c9e5', '#4a916e', '#fff2ac',
      '<path fill="#b1d366" d="M7 97l64-18 82 21-27 55H20z"/><path fill="#ffe389" d="M3 101l66-19-46 43zm56 43 22-58 9 64z"/><path fill="#c34725" d="M57 91V70l18-13h22l12 13v21z"/><path fill="#224653" d="M50 72l23-19h28l15 19H86L72 61 60 72z"/><path fill="ivory" d="M65 91V77h14v14z"/>'],
    marstein: ['#82cddd', '#426382', '#fdecad',
      '<path stroke="#864429" stroke-width="8" d="M80 34v83"/><path fill="#1a6046" d="M46 42h59l13 10-13 9H46zM111 66H52l-13 9 13 9h59zM51 89h49l13 9-13 9H51z"/><path d="M57 52h42M55 75h42M62 98h32" stroke="#fffbe5" stroke-width="4"/>'],
    bukk: ['#fed08c', '#558565', '#fff2aa',
      '<path fill="#1b5345" d="M68 106l28-32H84l19-22h-9l14-24 18 27h-11l17 21h-9l22 30z"/><path fill="#784630" d="M30 106V84l30-20 34 20v22z"/><path fill="#362e29" d="M39 106V87h46v19z"/><path d="M20 88l40-27 42 26" stroke="#829c49" stroke-width="10" fill="none"/>'],
    stokk: ['#629cd5', '#2a717c', '#ffe399',
      '<path d="M64 111l16-46 16 46m-16 0V66" stroke="#1d3d46" stroke-width="7" fill="none"/><g transform="rotate(-21 80 60)"><path fill="#234351" d="M37 52h76v18H37z"/><path fill="#157573" d="M59 46h56v29H59z"/><path fill="#ffd363" d="M106 43h9v34h-9zM53 48h6v25h-6z"/></g>'],
    haervola: ['#375b89', '#46819b', '#ffe797',
      '<path d="M80 60L46 51v43l34 10 34-10V51Z" fill="#fff3d3" stroke="#b3432e" stroke-width="5"/><path d="M80 60v40m-25-36 17 5m-17 4 17 5m15-9 18-5M87 79l18-5" stroke="#b9885a" stroke-width="3"/>'],
    havren: ['#f3ac89', '#576584', '#ffefb5',
      '<path d="M63 109l16-63 17 63-26-21 18-11-13-9 8-11M80 46V28" fill="none" stroke="#243e55" stroke-width="5"/><circle cx="80" cy="28" r="6" fill="#c7462a"/><path stroke="white" stroke-width="4" d="M59 27q0-10 10-15m32 15q0-10-10-15" fill="none"/>'],
  }[id]
  return `<svg viewBox="0 0 160 160" aria-hidden="true">
    <clipPath id="summitRim"><circle cx="80" cy="80" r="72"/></clipPath>
    <circle cx="80" cy="80" r="77" fill="#e7a331"/>
    <g clip-path="url(#summitRim)">
      <path fill="${sky}" d="M0 0h160v160H0z"/><circle cx="48" cy="46" r="18" fill="${accent}"/>
      <path fill="#cee6de" d="M0 97L36 63 55 84 81 50 100 78 129 62 160 94V160H0Z"/>
      <path fill="${hill}" d="M0 86l36-15 27 23 34-11 35-15 28 18v74H0Z"/>
      <path fill="#65b7c1" d="M0 97h160v50H0z"/>${motif}
      <path fill="#174749" d="M0 100q44 16 86 12t74-8v56H0z"/>
      <text x="80" y="134" text-anchor="middle" font-size="16" font-family="Georgia" font-weight="bold" fill="#fff4c7">★</text>
    </g><circle cx="80" cy="80" r="72" stroke="#fff1c6" stroke-width="3" fill="none"/></svg>`
}

export function summitBook(ui, bag, save, afterReward) {
  const { $, release, pop } = ui
  const dialog = $('onSummit')
  function setCourse(p) {
    if (dialog.open) dialog.close()
    if ($('satchel').open) $('satchel').close()
    ui.navigate(summitTarget(p))
  }
  const scope = telescope($, setCourse)
  const stokk = peaks.find((p) => p.id === 'stokk')
  const binoculars = {
    model: 'Binoculars', text: 'Se i kikkerten', detail: 'Stokkvola · E', run: scope,
  }
  let receipt = 0
  const rows = ordered.map((p) => {
    const row = document.createElement('div')
    const entry = document.createElement('button')
    const route = document.createElement('button')
    entry.className = 'summitEntry'
    route.className = 'summitRoute'
    route.setAttribute('aria-label', 'Velg ' + p.name + ' som mål')
    route.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 10 22 2l-8 20-3-9Z"/></svg>'
    route.onclick = () => setCourse(p)
    entry.onclick = () => bag.summits.includes(p.id) ? memory(p) : route.onclick()
    row.replaceChildren(entry, route)
    return { row, entry, p }
  })
  $('summitList').replaceChildren(...rows.map(({ row }) => row))
  function refresh() {
    const n = bag.summits.length
    $('summitCount').textContent = n + ' / ' + peaks.length
    $('summitBar').value = n
    $('summitMedal').hidden = n !== peaks.length
    $('summitHint').textContent = n === peaks.length ? 'Gullmedalje · ' + summitCoins(bag) + ' mynter' : 'Trimbok og toppminner'
    for (const row of rows) {
      const { p, entry } = row
      const done = bag.summits.includes(p.id)
      const state = done ? bag.summitDates[p.id] ?? true : false
      if (state === row.state) continue
      row.state = state
      const label = done ? dated(bag.summitDates[p.id]) + ' · Vis minne' : 'Velg som mål'
      entry.setAttribute('data-done', String(done))
      entry.innerHTML = '<span aria-hidden="true">' + (done ? '✓' : '▲') + '</span><span>' +
        p.name + '<small>' + metres(p) + ' · ' + label + '</small></span>'
    }
  }
  function memory(p, reward = 0) {
    $('summitPlace').textContent = p.name + ' · ' + metres(p)
    $('summitTitle').textContent = 'På toppen av ' + p.name + '!'
    $('summitStory').textContent = p.story
    $('summitStamp').textContent = 'Trimboka · ' + dated(bag.summitDates[p.id]) + ' · ' + bag.summits.length + ' av 10'
    $('hermannBadge').hidden = p.id !== 'hermann'
    $('haarBadge').hidden = p.id !== 'haar'
    const badge = $('summitPatch')
    badge.hidden = ['hermann', 'haar'].includes(p.id)
    badge.innerHTML = badge.hidden ? '' : patch(p.id)
    $('peakPrize').hidden = !reward
    $('peakPrize').textContent = reward ? '+' + summitPay + ' mynter for toppen' : ''
    $('victory').hidden = reward !== summitPay + medalPay
    $('useScope').hidden = p.id !== 'stokk'
    $('leaveSummit').textContent = $('satchel').open ? 'Til trimboka' : 'Tilbake til turen'
    dialog.showModal()
    dialog.scrollTop = 0
  }
  $('useScope').onclick = scope
  $('leaveSummit').onclick = () => dialog.close()
  dialog.onclose = () => {
    if (dialog.open || !receipt) return
    const amount = receipt
    receipt = 0
    afterReward(amount)
  }
  function visit(p) {
    if (bag.summits.includes(p.id)) return
    const before = summitCoins(bag)
    bag.summits.push(p.id)
    bag.summitDates[p.id] = Date.now()
    receipt = summitCoins(bag) - before
    save()
    release()
    // A boosted walker can reach the cairn before the sheep animation has faded.
    $('pickups').replaceChildren()
    $('toast').hidden = true
    ui.cue?.('summit')
    memory(p, receipt)
    pop('silver', 'Toppbelønning', receipt, dialog)
  }
  return {
    visit,
    refresh,
    clear() { receipt = 0 },
    atScope(pos) {
      return atSummit(pos, stokk) && bag.summits.includes(stokk.id) ? binoculars : null
    },
  }
}
