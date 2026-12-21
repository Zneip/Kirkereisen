import { readResults } from './rankings.js'
import { boardOwner } from './score-store.js'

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
  const status = $('adminStatus'), list = $('adminList')
  const search = $('adminSearch')
  let session = 0, token, rows, changes, removed, selected, saving
  const identity = (p) => p.nick + ' · ' + p.player.slice(-9, -1)
  const stats = (p) => p.coins + ' mynter · ' + p.gifts + ' i kollekt · ' + p.sheep + ' sauer'
  function reset() {
    ++session
    token = rows = changes = selected = null
    removed = saving = false
    search.value = ''
    status.textContent = ''
    $('adminQuestion').textContent = ''
    $('adminRetry').hidden = true
    $('adminTools').hidden = list.hidden = $('adminConfirm').hidden = true
    list.replaceChildren()
  }
  async function start(access) {
    reset()
    if (!access) return
    const id = session
    token = access
    status.textContent = 'Henter spillere …'
    try {
      const [scores, decisions] = await Promise.all([results(), owner.read()])
      if (session !== id) return
      rows = profiles(scores)
      changes = decisions
      draw()
    } catch {
      if (session !== id) return
      status.textContent = 'Kunne ikke hente topplistene.'
      $('adminRetry').hidden = false
    }
  }
  function draw(note = '') {
    if (!token || !rows || saving) return
    selected = null
    $('adminTools').hidden = list.hidden = false
    $('adminConfirm').hidden = true
    $('adminActive').setAttribute('aria-pressed', String(!removed))
    $('adminRemoved').setAttribute('aria-pressed', String(removed))
    const query = search.value.trim().toLowerCase()
    const visible = rows.filter((p) => !!changes.get(p.player)?.removed === removed &&
      identity(p).toLowerCase().includes(query))
    status.textContent = note || (visible.length
      ? removed ? 'Gjenopprett en profil for å vise den på topplistene igjen.'
        : 'Når du fjerner en spiller, forsvinner profilen fra alle topplistene.'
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
        if (!token || selected) return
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
  $('adminRetry').onclick = () => start(token)
  $('adminActive').onclick = () => { removed = false; draw() }
  $('adminRemoved').onclick = () => { removed = true; draw() }
  search.oninput = () => draw()
  $('adminCancel').onclick = () => draw()
  $('adminApply').onclick = async () => {
    if (!token || !selected || saving) return
    const id = session, p = selected
    $('adminCancel').disabled = $('adminApply').disabled = saving = true
    status.textContent = 'Lagrer endringen …'
    try {
      const next = await owner.change(token, p.player, changes.get(p.player))
      if (session !== id) return
      changes = next
      saving = false
      draw(p.nick + (removed ? ' er gjenopprettet.' : ' er fjernet. Du kan angre under «Fjernet».'))
    } catch (error) {
      if (session !== id) return
      const access = token
      reset()
      if (error.status === 401) {
        status.textContent = 'Adminøkten er utløpt. Lukk menyen og tast koden på nytt.'
      } else {
        token = access
        status.textContent = 'Kunne ikke bekrefte endringen. Hent siste status før du prøver igjen.'
        $('adminRetry').hidden = false
      }
    }
  }
  return { start, reset }
}
