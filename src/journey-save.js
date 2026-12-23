import qr from 'qrcode-generator'
import { keys, read, summary, locationName } from './checkpoint.js'
import { totalCoins } from './collection.js'
import { coinText } from './market.js'
import { travelStore } from './travel-store.js'
import { isGameOrigin } from './game-origins.js'
import { normalizeCode, prettyCode, qrLink, resolveCode, takeCode } from './travel-code.js'

const date = (at) =>
  new Date(at).toLocaleString('nb-NO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
const errors = {
  code: 'Skriv inn 8 tegn. Gamle koder med 20 tegn virker også.',
  busy: 'Kunne ikke opprette reisekoden. Prøv igjen senere.',
  404: 'Fant ingen reise med den koden. Sjekk tegnene.',
  429: 'Mange forsøk på kort tid. Prøv igjen om et minutt.',
  storage: 'Nettleseren har ikke plass eller tilgang til å lagre reisen.',
  invalid: 'Denne reisen kan ikke åpnes med denne versjonen.',
  size: 'Denne reisen er for stor for skylagring. Den lagres bare her.',
}
function drawQR(el, code) {
  const image = qr(0, 'M')
  image.addData(qrLink(code))
  image.make()
  el.innerHTML = image.createSvgTag({ scalable: true, cellSize: 4, margin: 16 })
}
export function journeySave({ $, note, release, snapshot, testing, canPrompt }) {
  const cloud = isGameOrigin(globalThis.location?.origin) && !!globalThis.crypto?.subtle
  const dialog = $('myJourney'),
    status = $('journeyStatus'),
    input = $('travelInput')
  const store = travelStore({ snapshot })
  let comparison = null, selection = ''
  let page = 'journeyMain',
    busy = false,
    warning = '',
    lastTime = 0,
    nextSave = Date.now() + 60000
  let pending = takeCode(globalThis.location, globalThis.history)
  let nextPrompt = false,
    previousConflict = null,
    stale = false
  const blocked = () => testing() || store.closed
  function place(value) {
    return [value.profile?.nick, locationName(value.point)].filter(Boolean).join(' · ')
  }
  function paint() {
    if (!dialog.open) return
    const { link, conflict } = store
    const issue = stale
      ? 'Reisen er endret i en annen fane. Last inn på nytt.'
      : !store.localOK
        ? errors.storage
        : warning
    status.toggleAttribute('data-warning', !!issue || !!conflict)
    status.textContent =
      issue ||
      (busy
        ? 'Kontakter skylagringen …'
        : conflict
          ? page === 'comparePage'
            ? 'To ulike lagringer på samme kode. Velg hvordan du vil fortsette.'
            : 'Opplasting på pause · En annen enhet har lagret'
          : !cloud
            ? 'Lokal lagring · Reisekode er tilgjengelig på spillets nettadresse.'
            : !link
              ? 'Lagres automatisk på denne enheten'
              : link.dirty
                ? 'Lagret her · Venter på opplasting'
                : 'Lagret i skyen · ' + date(link.at))
    const current = snapshot()
    $('journeyPlace').textContent = place(current)
    $('journeyStats').textContent = summary(current)
    $('travelOptions').hidden = !cloud
    $('journeyIntro').hidden = !!link || $('welcome').open
    $('linkedOptions').hidden = !link || $('welcome').open
    $('localBackup').hidden = !read(keys.previous)
    $('olderSaves').hidden = $('detachCode').hidden = !cloud || !link
    $('saveOptions').hidden = $('olderSaves').hidden && $('localBackup').hidden
    $('uploadNow').textContent = conflict ? 'Velg reise' : 'Lagre nå'
    $('branchHint').hidden = !conflict
    $('revealCode').hidden = !!conflict
    $('applyChoice').disabled = busy || stale || !selection
    for (const id of ['local', 'cloud', 'merge']) $('pick-' + id).disabled = busy || stale
    $('journeyClose').disabled = busy && page === 'comparePage'
    $('compareCancel').disabled = busy
    for (const id of [
      'newCode',
      'uploadNow',
      'getJourney',
      'olderSaves',
      'localBackup',
      'applyJourney',
      'detachCode',
      'revealCode',
    ])
      $(id).disabled = busy || stale
  }
  function show(next = 'journeyMain') {
    page = next
    for (const id of ['journeyMain', 'codePage', 'routeReview', 'comparePage']) $(id).hidden = id !== page
    if (next !== 'codePage') {
      $('routeQR').replaceChildren()
      $('travelText').textContent = ''
    }
    if (!dialog.open) {
      release()
      dialog.showModal()
    }
    dialog.scrollTop = 0
    paint()
  }
  async function reveal() {
    const code = await store.displayCode()
    if (!dialog.open || blocked() || page !== 'journeyMain') return
    $('travelText').textContent = prettyCode(code)
    $('copyTravel').textContent = 'Kopier kode'
    drawQR($('routeQR'), code)
    show('codePage')
  }
  function review(title, hint, records, action, apply) {
    $('reviewTitle').textContent = title
    $('reviewHint').textContent = hint
    let selected = 0
    const list = $('routeList')
    list.replaceChildren()
    const buttons = records.map((record) => {
      const button = document.createElement('button')
      const label = document.createElement('span'),
        detail = document.createElement('small')
      label.textContent = place(record.value) + ' · ' + date(record.at)
      detail.textContent = summary(record.value)
      button.append(label, detail)
      list.append(button)
      return button
    })
    function choose(index) {
      selected = index
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    }
    buttons.forEach((b, i) => (b.onclick = () => choose(i)))
    choose(0)
    $('applyJourney').textContent = action
    $('applyJourney').onclick = () => {
      if (busy || blocked()) return
      try {
        apply(records[selected])
      } catch {
        warning = errors.storage
        paint()
      }
    }
    show('routeReview')
  }
  function restore(record, link) {
    store.restore(record, link)
    location.reload()
  }
  function preview(
    code,
    records,
    older = false,
    short = store.link?.code === code ? store.link.short : undefined,
  ) {
    const latest = records[0]
    if (older && records.length === 1) {
      warning = 'Ingen tidligere lagringer ennå. De tre siste beholdes når reisen endres.'
      paint()
      return
    }
    if (!older && store.link?.code === code &&
        (store.conflict || store.link.dirty || store.link.rev !== latest.rev)) {
      offerConflict(latest)
      return
    }
    const title = older ? 'Velg en tidligere lagring' : 'Vil du fortsette denne reisen?'
    const hint = (older ? 'Den valgte lagringen blir den nye fortsettelsen. ' : '') +
      'Ved bytte beholder du en lokal kopi av reisen du spiller nå.'
    review(
      title,
      hint,
      older ? records.slice(1) : [latest],
      older ? 'Gjenopprett' : 'Fortsett reisen',
      (record) => restore(record, { code, short, rev: latest.rev, at: latest.at, dirty: older }),
    )
  }
  const actions = { local: 'Bruk denne enheten', cloud: 'Bruk skyen', merge: 'Bekreft sammenslåing' }
  function selectChoice(id) {
    selection = id
    for (const key of Object.keys(actions))
      $('pick-' + key).setAttribute('aria-pressed', String(key === id))
    $('applyChoice').textContent = actions[id] || 'Bekreft valg'
    $('choiceHint').textContent = !id ? 'Du beholder en lokal kopi av reisen du har nå.'
      : id === 'local' ? 'Reisen her erstatter den siste skylagringen.'
      : id === 'cloud' ? 'Du fortsetter fra stedet som er lagret i skyen.'
      : 'Du fortsetter herfra. Samme funn og belønning teller bare én gang.'
    paint()
  }
  function offerConflict(latest = store.conflict) {
    comparison = store.compare(latest)
    previousConflict = latest
    for (const id of Object.keys(actions)) {
      const value = comparison[id]
      const coins = totalCoins(value.bag)
      $('coins-' + id).textContent = coinText(coins)
      $('stats-' + id).textContent = summary(value, false)
      $('where-' + id).textContent = id === 'merge' ? 'Begge reiser' : place(value)
      $('extra-' + id).textContent = value.bag.coins.length + ' på kartet · ' +
        (coins - value.bag.coins.length) + ' i belønning og salg'
    }
    $('cloudDate').textContent = 'Lagret i skyen ' + date(latest.at)
    $('compareInfo').open = false
    selectChoice('')
    show('comparePage')
  }
  for (const id of Object.keys(actions)) $('pick-' + id).onclick = () => selectChoice(id)
  $('compareCancel').onclick = () => {
    warning = ''
    comparison = null
    show()
  }
  dialog.addEventListener('cancel', (e) => {
    if (busy && page === 'comparePage') e.preventDefault()
  })
  $('applyChoice').onclick = () => {
    if (!selection || !comparison || page !== 'comparePage') return
    return run(async () => {
      if (await store.resolve(selection, comparison)) {
        location.reload()
      } else if (!blocked()) {
        offerConflict()
        warning = 'Reisen ble endret underveis. Sjekk de nye tallene før du velger.'
      }
    })
  }
  async function run(work) {
    if (busy || blocked()) return
    warning = ''
    busy = true
    paint()
    try {
      await work()
    } catch (e) {
      warning = errors[e.message] || 'Fikk ikke kontakt med skyen. Sjekk nettet og prøv igjen.'
      if (dialog.open) dialog.scrollTop = 0
    } finally {
      busy = false
      paint()
    }
  }
  function upload(options = {}) {
    if (!cloud || busy || blocked() || !store.link || store.conflict) return
    nextSave = Date.now() + 60000
    return run(async () => {
      await store.sync(options)
      if (store.conflict && store.conflict !== previousConflict) {
        if (dialog.open && (page === 'journeyMain' || page === 'codePage')) offerConflict()
        else nextPrompt = true
      }
    })
  }
  function fetchJourney(inputCode, older = false) {
    return run(async () => {
      const code = await resolveCode(inputCode)
      const records = await store.readCloud(code)
      if (dialog.open && !blocked()) {
        input.value = ''
        preview(code, records, older, inputCode.length === 8 ? inputCode : undefined)
      }
    })
  }
  function open() {
    if (blocked()) return
    store.checkpoint(true)
    if (store.conflict) offerConflict()
    else show()
  }
  $('journeyOpen').onclick = open
  for (const id of ['compareInfo', 'saveOptions']) {
    const details = $(id)
    details.addEventListener('toggle', () => {
      if (details.open && dialog.open) details.scrollIntoView({ block: 'start' })
    })
  }
  $('journeyClose').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    input.value = ''
    $('travelText').textContent = ''
    $('routeQR').replaceChildren()
    $('routeList').replaceChildren()
    comparison = null
    $('saveOptions').open = false
    $('applyJourney').onclick = null
    release()
  })
  $('reviewBack').onclick = $('codeBack').onclick = () => {
    warning = ''
    show()
  }
  $('newCode').onclick = () =>
    run(async () => {
      await store.sync({ create: true })
      nextSave = Date.now() + 60000
      if (store.link) await reveal()
      if (store.link && !dialog.open) note('Reisekoden er klar i Min reise')
    })
  $('revealCode').onclick = async () => {
    if (store.link.dirty && !store.conflict) await upload()
    if (dialog.open && store.link && page === 'journeyMain' && !store.conflict && !store.link.dirty)
      await run(reveal)
  }
  $('uploadNow').onclick = () => (store.conflict ? offerConflict() : upload({ check: true }))
  $('olderSaves').onclick = () => fetchJourney(store.link.code, true)
  $('copyTravel').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('travelText').textContent)
      $('copyTravel').textContent = 'Kopiert!'
    } catch {
      warning = 'Marker reisekoden og kopier den manuelt.'
      paint()
    }
  }
  $('detachCode').onclick = () =>
    review(
      'Slå av skylagring her?',
      'Du beholder reisen på enheten. Ta vare på koden hvis du vil åpne den siste skylagringen igjen.',
      [],
      'Slå av her',
      () => {
        store.detach()
        warning = ''
        show()
      },
    )
  $('localBackup').onclick = () => {
    const record = read(keys.previous)
    if (record)
      review(
        'Forrige reise på enheten',
        'Reisen du spiller nå blir den nye lokale kopien.',
        [record],
        'Gjenopprett',
        () => restore(record, record.link),
      )
  }
  $('travelForm').onsubmit = (e) => {
    e.preventDefault()
    fetchJourney(normalizeCode(input.value))
  }
  function changed() {
    if (blocked()) return
    store.checkpoint()
    nextSave = Math.min(nextSave, Date.now() + 10000)
  }
  function leave() {
    if (blocked()) return
    store.checkpoint(true)
    if (store.link?.dirty) upload({ leaving: true })
  }
  function reconnect() {
    if (pending === null) upload({ check: true })
  }
  function tick(ms) {
    if ($('journeyOpen').disabled !== testing()) $('journeyOpen').disabled = testing()
    if (stale && !$('otherTab').open && !$('rotate').open) {
      release()
      $('otherTab').showModal()
    }
    if (blocked()) return
    if (!busy && (pending !== null || nextPrompt) && canPrompt()) {
      if (pending !== null) {
        const code = pending
        pending = null
        open()
        if (cloud) fetchJourney(code)
      } else if (store.conflict && previousConflict !== store.conflict) offerConflict()
      nextPrompt = false
    }
    if (ms - lastTime < 5000) return
    lastTime = ms
    store.checkpoint()
    if (store.link?.dirty && Date.now() >= nextSave && (page !== 'routeReview' || !dialog.open)) upload()
  }
  function reset() {
    if (blocked()) return testing()
    try {
      if (store.link) store.detach()
      return true
    } catch {
      note(errors.storage)
      return false
    }
  }
  addEventListener('online', reconnect)
  addEventListener('hashchange', () => {
    pending = takeCode(location, history)
  })
  // localStorage is shared. Never let a background tab flush its old world
  // after another tab has accepted a transfer, resumed play or started over.
  addEventListener('storage', (e) => {
    if ([keys.link, keys.point, keys.bag, keys.visits, null].includes(e.key)) {
      stale = true
      store.stop()
      paint()
    }
  })
  $('otherTab').addEventListener('cancel', (e) => e.preventDefault())
  $('reloadJourney').onclick = () => location.reload()
  if (pending === null) reconnect()
  return {
    tick,
    get canUpdate() {
      return !blocked() && !busy && pending === null && !store.conflict && !nextPrompt
    },
    prepareUpdate() {
      if (!this.canUpdate) return false
      store.checkpoint(true)
      return store.localOK
    },
    reset,
    changed,
    leave,
    reconnect,
    get closed() {
      return store.closed
    },
  }
}
