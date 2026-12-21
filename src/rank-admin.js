import { readResults } from './rankings.js'
import { boardOwner } from './score-store.js'
import { isGameOrigin } from './game-origins.js'

// Use the same identity and maxima as the public list. Names can change or
// coincide. Keep a short identifier visible even at the confirmation step.
export function profiles(rows) {
  const list = new Map()
  for (const { player, nick, coins, gifts, sheep } of rows) {
    if (!list.has(player)) list.set(player, { player, nick, coins, gifts, sheep })
    const best = list.get(player)
    best.coins = Math.max(best.coins, coins)
    best.gifts = Math.max(best.gifts, gifts)
    best.sheep = Math.max(best.sheep, sheep)
  }
  return [...list.values()].sort((a, b) => a.nick.localeCompare(b.nick, 'nb') || b.coins - a.coins)
}

export function rankAdmin($, owner = boardOwner, results = readResults) {
  const file = $('ownerFile'), status = $('adminStatus'), list = $('adminList')
  const available = isGameOrigin(globalThis.location?.origin) && !!globalThis.crypto?.subtle
  const search = $('adminSearch')
  let session = 0, signer, rows, changes, removed, selected, saving
  const identity = (p) => p.nick + ' · ' + p.player.slice(-9, -1)
  const stats = (p) => p.coins + ' mynter · ' + p.gifts + ' i kollekt · ' + p.sheep + ' sauer'
  function reset() {
    ++session
    signer = rows = changes = selected = null
    removed = saving = false
    search.value = file.value = ''
    status.textContent = ''
    $('adminQuestion').textContent = ''
    $('adminUnlock').hidden = !available
    $('adminUnlock').disabled = false
    $('adminTools').hidden = list.hidden = $('adminConfirm').hidden = true
    list.replaceChildren()
  }
  function start() {
    reset()
    status.textContent = available
      ? 'Velg Kirkereisen-toppliste.txt fra enheten. Nøkkelen brukes bare her og glemmes når menyen lukkes.'
      : 'Åpne prøvemenyen på reise.kirkepass.no for å administrere topplistene.'
  }
  function draw(note = '') {
    selected = null
    $('adminTools').hidden = list.hidden = false
    $('adminConfirm').hidden = true
    $('adminActive').setAttribute('aria-pressed', String(!removed))
    $('adminRemoved').setAttribute('aria-pressed', String(removed))
    const query = search.value.trim().toLowerCase()
    const visible = rows.filter((p) => !!changes.get(p.player)?.removed === removed &&
      identity(p).toLowerCase().includes(query))
    status.textContent = note || (visible.length
      ? 'Velg en spiller. Endringen gjelder alle topplistene.'
      : query ? 'Ingen treff.' : removed ? 'Ingen fjernede spillere.' : 'Ingen aktive spillere.')
    list.replaceChildren(...visible.map((p) => {
      const row = document.createElement('div')
      const info = document.createElement('div')
      const name = document.createElement('strong')
      const detail = document.createElement('small')
      const action = document.createElement('button')
      name.textContent = identity(p)
      detail.textContent = stats(p)
      info.append(name, detail)
      action.textContent = removed ? 'Gjenopprett' : 'Fjern'
      action.setAttribute('aria-label', action.textContent + ' ' + identity(p))
      action.onclick = () => {
        if (!signer || selected) return
        selected = p
        list.hidden = $('adminTools').hidden = true
        $('adminConfirm').hidden = false
        $('adminQuestion').textContent = identity(p) + ' · ' + stats(p)
        status.textContent = removed
          ? 'Gjenopprette denne spilleren på alle topplistene?'
          : 'Fjerne denne spilleren fra alle topplistene?'
        $('adminApply').textContent = removed ? 'Ja, gjenopprett' : 'Ja, fjern'
        $('adminCancel').disabled = $('adminApply').disabled = false
        $('adminCancel').focus()
      }
      row.append(info, action)
      return row
    }))
  }
  $('adminUnlock').onclick = () => file.click()
  file.onchange = async () => {
    const keyFile = file.files?.[0]
    file.value = ''
    if (!available || !keyFile || signer || $('adminUnlock').disabled) return
    const id = session
    $('adminUnlock').disabled = true
    try {
      if (keyFile.size > 1024) throw Error()
      const key = await owner.unlock(await keyFile.text())
      if (session !== id) return
      signer = key
      status.textContent = 'Henter spillere …'
      const [scores, decisions] = await Promise.all([results(), owner.read()])
      if (session !== id) return
      rows = profiles(scores)
      changes = decisions
      $('adminUnlock').hidden = true
      draw()
    } catch {
      if (session !== id) return
      status.textContent = signer ? 'Kunne ikke hente topplistene. Prøv igjen.' : 'Feil nøkkelfil. Velg Kirkereisen-toppliste.txt.'
      signer = null
      $('adminUnlock').disabled = false
    }
  }
  $('adminActive').onclick = () => { removed = false; draw() }
  $('adminRemoved').onclick = () => { removed = true; draw() }
  search.oninput = () => draw()
  $('adminCancel').onclick = () => draw()
  $('adminApply').onclick = async () => {
    if (!signer || !selected || saving) return
    const id = session, p = selected
    $('adminCancel').disabled = $('adminApply').disabled = saving = true
    status.textContent = 'Lagrer endringen …'
    try {
      const next = await owner.change(signer, p.player, changes.get(p.player))
      if (session !== id) return
      changes = next
      saving = false
      draw(p.nick + (removed ? ' er gjenopprettet.' : ' er fjernet. Du kan angre under «Fjernet».'))
    } catch {
      if (session !== id) return
      reset()
      status.textContent = 'Kunne ikke bekrefte endringen. Velg nøkkelfilen igjen for å se siste status.'
    }
  }
  return { start, reset }
}
