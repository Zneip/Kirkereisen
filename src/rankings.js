import { boardOwner, readRecords, request } from './score-store.js'
import { fishIds, species } from './species.js'
import { openPage } from './guide.js'
import { shopWeight } from './market.js'

const endpoint = './.herenow/data/scores'
const profileKey = 'kirkereisen.toppliste.v1'
const fields = ['coins', 'gifts', 'sheep', ...fishIds.map((id) => id.toLowerCase())]
export const limits = [
  100000000,
  100000000,
  56,
  ...fishIds.map((id) => {
    const { max, condition } = species[id]
    return Math.ceil((condition[1] * max ** 3) / 1000) * 10
  }),
]
export function nickname(input) {
  const name = (input || '').normalize('NFC').trim().replace(/ +/g, ' ')
  return /^[\p{L}][\p{L}0-9 _-]{0,15}$/u.test(name) && !/[0-9]{5}/.test(name) ? name : ''
}
export function validScore(d) {
  return (
    !!d &&
    typeof d.nick === 'string' &&
    nickname(d.nick) === d.nick &&
    !!d.nick &&
    fields.every((f, i) => Number.isSafeInteger(d[f]) && d[f] >= 0 && d[f] <= limits[i]) &&
    d.gifts <= d.coins &&
    d.gifts % 10 === 0
  )
}
const to64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const scheme = { name: 'ECDSA', namedCurve: 'P-256' }
const signAlgorithm = { name: 'ECDSA', hash: 'SHA-256' }
const payload = (d) =>
  new TextEncoder().encode(JSON.stringify(['Kirkereisen 1', d.nick, ...fields.map((f) => d[f])]))
// Only voluntary encrypted travel backups include the private signing key.
// The leaderboard receives just the public key. Anyone can check the public
// signature, so another player cannot take over a row by copying its name or ID.
export async function newPlayer() {
  const pair = await crypto.subtle.generateKey(scheme, true, ['sign', 'verify'])
  return {
    player: to64(await crypto.subtle.exportKey('raw', pair.publicKey)),
    key: to64(await crypto.subtle.exportKey('pkcs8', pair.privateKey)),
  }
}
export async function signedScore(profile, stats) {
  const data = { nick: profile.nick, player: profile.player, ...stats }
  if (!validScore(data)) throw Error('Ugyldig resultat')
  const key = await crypto.subtle.importKey('pkcs8', from64(profile.key), scheme, false, ['sign'])
  const proof = to64(await crypto.subtle.sign(signAlgorithm, key, payload(data)))
  return { ...data, proof }
}
export async function verified(d) {
  if (
    !validScore(d) ||
    typeof d.player !== 'string' ||
    d.player.length !== 88 ||
    typeof d.proof !== 'string' ||
    d.proof.length !== 88
  )
    return false
  try {
    const raw = from64(d.player)
    if (raw.length !== 65 || to64(raw) !== d.player) return false
    const key = await crypto.subtle.importKey('raw', raw, scheme, false, ['verify'])
    return await crypto.subtle.verify(signAlgorithm, key, from64(d.proof), payload(d))
  } catch {
    return false
  }
}
// Here.now keeps the submitted records. The newest signature supplies the
// player's name. Take one maximum per category, never add successive snapshots.
export function standings(rows, field, limit = 10) {
  const seen = new Map()
  for (const row of rows) {
    const best = seen.get(row.player)
    if (!best) seen.set(row.player, { player: row.player, nick: row.nick, value: row[field] })
    else best.value = Math.max(best.value, row[field])
  }
  return [...seen.values()]
    .filter((r) => r.value > 0)
    .sort(
      (a, b) =>
        b.value - a.value || a.nick.localeCompare(b.nick, 'nb') || a.player.localeCompare(b.player),
    )
    .slice(0, limit)
}
export const readResults = (get) => readRecords(endpoint, verified, get)
export function visibleResults(rows, changes) {
  return rows.filter((r) => !changes.get(r.player)?.removed)
}
const labels = ['Mynter', 'Kollekt', 'Sauer', 'Fisk']
const titles = [
  'Flest mynter samlet',
  'Flest mynter gitt i kollekt',
  'Flest sauer funnet',
  'Tyngste fisk av hver art',
]
export function rankings(ui, getScore, testing) {
  const { $, release, note } = ui
  const panel = $('ranks')
  const online = globalThis.location?.protocol === 'https:' && !!globalThis.crypto?.subtle
  let profile = null,
    rows = null,
    tab = 0,
    requestId = 0,
    timer,
    pending = null,
    sending = null,
    lastSent = 0
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) || 'null')
    if (saved?.key && saved?.player && nickname(saved.nick)) profile = saved
  } catch {}
  const shared = () => !ui.closed?.() && online && profile && !profile.paused && !testing()
  const remember = () => {
    if (ui.closed?.()) return false
    try {
      localStorage.setItem(profileKey, JSON.stringify(profile))
      return true
    } catch {
      return false
    }
  }
  function status(text) {
    $('rankStatus').textContent = text
  }
  function element(tag, text = '') {
    const node = document.createElement(tag)
    node.textContent = text
    return node
  }
  const name = (r) => r.nick + (r.player === profile?.player ? ' (du)' : '')
  function rankedRows(top, format) {
    let place = 0
    return top.map((r, i) => {
      if (!i || r.value !== top[i - 1].value) place = i + 1
      const tr = element('tr')
      for (const text of [place + '.', name(r), format(r.value)]) tr.append(element('td', text))
      if (place === 1) tr.setAttribute('class', 'winner')
      return tr
    })
  }
  // Keep the native disclosures in place when refreshing or switching tabs.
  const fishLists = new Map()
  function renderFish(id) {
    const title = species[id].name
    const top = standings(rows, id.toLowerCase())
    let details = fishLists.get(id)
    if (!details) {
      details = element('details')
      fishLists.set(id, details)
      $('fishRanks').append(details)
    }
    const summary = element('summary')
    summary.append(element('strong', title))
    const [first, second] = top
    if (!first) {
      summary.append(element('span', 'Ingen fangster ennå'))
      details.replaceChildren(summary, element('p', 'Ingen har delt en fangst av denne arten ennå.'))
      return
    }
    const leader = first.value === second?.value ? 'Delt førsteplass' : name(first)
    summary.append(element('span', leader), element('b', shopWeight(first.value)))
    const table = element('table')
    table.setAttribute('aria-label', 'Tyngste fangster av ' + title.toLowerCase())
    const body = element('tbody')
    body.replaceChildren(...rankedRows(top, shopWeight))
    table.append(body)
    details.replaceChildren(summary, table)
  }
  function render() {
    $('rankTitle').textContent = titles[tab]
    for (let i = 0; i < labels.length; i++)
      $('rankTab' + i).setAttribute('aria-pressed', String(tab === i))
    const fish = tab === 3
    $('rankTable').hidden = fish || !rows
    $('fishRanks').hidden = !fish || !rows
    $('rankEmpty').hidden = true
    if (!rows) return
    if (fish) return fishIds.forEach(renderFish)
    const top = standings(rows, fields[tab])
    $('rankRows').replaceChildren(...rankedRows(top, (n) => n.toLocaleString('nb-NO')))
    $('rankEmpty').hidden = top.length !== 0
  }

  const hint = 'Velg et kallenavn på 1–16 tegn. Start med en bokstav og unngå lange tall.'
  let joining = false
  function settings() {
    $('rankForm').hidden = !online || testing()
    $('rankNick').value = profile?.nick || ''
    $('rankPause').hidden = !shared()
    $('rankJoin').textContent = shared() ? 'Endre navn' : 'Bli med'
    $('rankReload').hidden = !online
  }
  function later(ms) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      flush()
    }, ms)
  }
  function changed() {
    if (!shared()) return
    const stats = getScore()
    const stamp = JSON.stringify([profile.nick, stats])
    if (profile.sent === stamp) return
    if (pending?.stamp === stamp) {
      if (!sending && !timer) later(1000)
      return
    }
    pending = { stats, stamp, id: crypto.randomUUID(), owner: profile }
    later(Math.max(1000, 90000 - (Date.now() - lastSent)))
  }
  async function flush() {
    if (!shared() || !pending) return true
    if (sending) {
      const ok = await sending
      return ok && pending ? flush() : ok
    }
    clearTimeout(timer)
    timer = undefined
    const item = pending
    sending = (async () => {
      try {
        item.data ??= await signedScore(item.owner, item.stats)
        if (!shared() || item.owner !== profile) return true
        const { record } = await request(endpoint, {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': item.id },
          body: JSON.stringify(item.data),
        })
        if (!record?.id) throw Error()
        lastSent = Date.now()
        if (item.owner === profile) {
          profile.sent = item.stamp
          remember()
          if (pending === item) pending = null
          else later(90000)
        }
        return true
      } catch {
        if (shared() && pending) later(90000)
        return false
      } finally {
        sending = null
      }
    })()
    return sending
  }
  async function refresh() {
    const serial = ++requestId
    settings()
    rows = null
    render()
    if (!online) {
      status('Åpne nettversjonen for å se felles topplister. Rekordene dine er lagret i samlingen.')
      return
    }
    status('Henter resultater …')
    changed()
    const ok = await flush()
    try {
      const [results, changes] = await Promise.all([readResults(), boardOwner.read()])
      if (serial !== requestId) return
      rows = visibleResults(results, changes)
      render()
      status(
        testing()
          ? 'Prøvespill teller ikke på topplistene.'
          : changes.get(profile?.player)?.removed
            ? 'Profilen din er fjernet fra topplistene. Reisen din er beholdt.'
            : !ok
              ? 'Resultatet ditt venter på nett. Prøv å oppdatere.'
              : shared()
                ? 'Du deler resultater som ' + profile.nick + '.'
                : profile
                  ? 'Deling er satt på pause. Tidligere resultater er fortsatt synlige.'
                  : 'Du spiller uten å dele resultater.',
      )
    } catch {
      if (serial === requestId) status('Kunne ikke hente nye resultater. Prøv å oppdatere.')
    }
  }
  async function join(nick) {
    if (!online || testing() || joining) return
    joining = true
    $('rankJoin').disabled = true
    try {
      const identity = profile || (await newPlayer())
      if (testing()) return
      const before = profile
      profile = { ...identity, nick, paused: false }
      if (!remember()) {
        profile = before
        throw Error()
      }
      pending = null
      ui.changed?.()
      changed()
      if (panel.open) await refresh()
      else if (!(await flush())) note('Resultatet er på vent. Prøv igjen i Topplister.')
    } catch {
      const msg = 'Kunne ikke lagre kallenavnet. Du kan fortsatt spille lokalt.'
      if (panel.open) status(msg)
      else note(msg)
    } finally {
      joining = false
      $('rankJoin').disabled = false
    }
  }
  $('rankPause').onclick = () => {
    if (!shared() || joining) return
    profile = { ...profile, paused: true }
    pending = null
    clearTimeout(timer)
    remember()
    ui.changed?.()
    refresh()
  }
  $('rankJoin').onclick = () => {
    const nick = nickname($('rankNick').value)
    if (!nick) {
      status(hint)
      return
    }
    join(nick)
  }
  for (let i = 0; i < labels.length; i++)
    $('rankTab' + i).onclick = () => {
      tab = i
      render()
    }
  $('openRanks').onclick = () => {
    release()
    openPage($, panel)
    refresh()
  }
  $('rankClose').onclick = () => panel.close()
  $('rankReload').onclick = refresh
  if (online) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) flush()
      else changed()
    })
    globalThis.addEventListener('pagehide', () => flush())
    globalThis.addEventListener('storage', (e) => {
      if (e.key !== profileKey && e.key !== null) return
      // Another tab may have paused sharing or changed the public name.
      clearTimeout(timer)
      timer = undefined
      pending = null
      profile = null
      try {
        const value = JSON.parse(e.newValue)
        if (value?.key && value?.player && nickname(value.nick)) profile = value
      } catch {}
      if (panel.open) settings()
    })
    globalThis.addEventListener('online', () => {
      changed()
      flush()
    })
    changed()
  }
  return {
    get open() {
      return panel.open
    },
    prepareName() {
      $('coinName').hidden = !online || !!profile || testing()
      $('coinNick').value = ''
      $('coinError').textContent = ''
    },
    acceptName() {
      if ($('coinName').hidden || !$('coinNick').value?.trim()) return true
      const nick = nickname($('coinNick').value)
      if (!nick) {
        $('coinError').textContent = hint
        return false
      }
      join(nick)
      return true
    },
    changed,
  }
}
