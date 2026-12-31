import { boardOwner, readRecords, request } from './score-store.js'
import { isGameOrigin } from './game-origins.js'
import { fishIds, species } from './species.js'
import { openPage } from './guide.js'
import { shopWeight } from './market.js'
import { courses as flights } from './flight/courses.js'
import { flightFields, flightTime, validFlightTime } from './flight/log.js'
import { kayakField, kayakTarget, validKayakTime } from './kayak/log.js'
import { manualRegattaField, regattaField, regattaTarget, validRegattaTime } from './regatta/log.js'
import { summitTarget } from './landmarks.js'
import { courses, runFields, runTime, startTarget, validTime } from './runs.js'

const endpoint = './.herenow/data/scores'
const profileKey = 'kirkereisen.toppliste.v1'
const fields = ['coins', 'gifts', 'sheep', ...fishIds.map((id) => id.toLowerCase())]
export const limits = [
  100000000,
  100000000,
  57,
  ...fishIds.map((id) => {
    const { max, condition } = species[id]
    return Math.ceil((condition[1] * max ** 3) / 1000) * 10
  }),
]
// Old signed rows and travel codes may contain one or two letters. Keep the
// identity and require a new name at the gate, without losing the journey.
export function savedNickname(input) {
  if (typeof input !== 'string') return ''
  const name = input.normalize('NFC').trim().replace(/ +/g, ' ')
  return /^[\p{L}][\p{L}0-9 _-]{0,15}$/u.test(name) && !/[0-9]{5}/.test(name) ? name : ''
}
export function nickname(input) {
  const name = savedNickname(input)
  return [...name.replaceAll(' ', '')].length >= 3 ? name : ''
}
export function validScore(d) {
  return (
    !!d &&
    typeof d.nick === 'string' &&
    savedNickname(d.nick) === d.nick &&
    !!d.nick &&
    fields.every((f, i) => Number.isSafeInteger(d[f]) && d[f] >= 0 && d[f] <= limits[i]) &&
    courses.every(c => d[c.id] === undefined || validTime(c, d[c.id])) &&
    flights.every(c => d[c.scoreField] === undefined || validFlightTime(c, d[c.scoreField])) &&
    (d[kayakField] === undefined || validKayakTime(d[kayakField])) &&
    (d[regattaField] === undefined || validRegattaTime(d[regattaField])) &&
    (d[manualRegattaField] === undefined || validRegattaTime(d[manualRegattaField])) &&
    d.gifts <= d.coins &&
    d.gifts % 10 === 0
  )
}
const to64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const scheme = { name: 'ECDSA', namedCurve: 'P-256' }
const signAlgorithm = { name: 'ECDSA', hash: 'SHA-256' }
function payload(d) {
  // Preserve the exact signed payload for players without any race times.
  const record = ['Kirkereisen 1', d.nick, ...fields.map(f => d[f])]
  if (runFields.some(f => d[f] !== undefined))
    record.push('Løp 1', ...runFields.map(f => d[f] ?? 0))
  if (flightFields.some(f => d[f] !== undefined))
    record.push('Hangglider 1', ...flightFields.map(f => d[f] ?? 0))
  if (d[kayakField] !== undefined) record.push('Kajakk 1', d[kayakField])
  if (d[regattaField] !== undefined) record.push('Ytterøy rundt 1', d[regattaField])
  if (d[manualRegattaField] !== undefined) record.push('Ytterøy rundt manuell 1', d[manualRegattaField])
  return new TextEncoder().encode(JSON.stringify(record))
}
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
// player's name. Keep one personal best across successive snapshots.
export function standings(rows, field, limit = 10) {
  const timed = runFields.includes(field) || flightFields.includes(field) ||
    field === kayakField || field === regattaField || field === manualRegattaField
  const seen = new Map()
  for (const row of rows) {
    let best = seen.get(row.player)
    if (!best) {
      best = { player: row.player, nick: row.nick, value: 0 }
      seen.set(row.player, best)
    }
    const value = row[field]
    if (value > 0 && (!best.value || (timed ? value < best.value : value > best.value))) best.value = value
  }
  return [...seen.values()]
    .filter((r) => r.value > 0)
    .sort(
      (a, b) =>
        (timed ? a.value - b.value : b.value - a.value) || a.nick.localeCompare(b.nick, 'nb') || a.player.localeCompare(b.player),
    )
    .slice(0, limit)
}
export const readResults = (get) => readRecords(endpoint, verified, get)
export function visibleResults(rows, changes) {
  return rows.filter((r) => !changes.get(r.player)?.removed)
}
const labels = ['Mynter', 'Kollekt', 'Sauer', 'Fisk', 'Løp', 'Hangglider', 'Kajakk', 'Regatta']
const kayakTab = labels.indexOf('Kajakk')
const regattaTab = labels.indexOf('Regatta')
const waterRaces = {
  [kayakTab]: { id: 'kayak', field: kayakField, target: kayakTarget },
  [regattaTab]: { id: 'regatta', field: manualRegattaField, target: regattaTarget },
}
const titles = [
  'Flest mynter totalt',
  'Flest mynter gitt i kollekt',
  'Flest sauer funnet',
  'Tyngste fisk av hver art',
  'Raskeste løp',
  'Raskeste ringløp',
  'Kajakk på Verdalselva',
  'Ytterøy rundt',
]
export function rankings(ui, getScore, testing) {
  const { $, release, note } = ui
  const panel = $('ranks')
  const online = !globalThis.document?.body?.dataset?.preview &&
    globalThis.location?.protocol === 'https:' && !!globalThis.crypto?.subtle
  const required = ['file:', 'http:', 'https:'].includes(globalThis.location?.protocol)
  const gate = $('welcome')
  let profile = null,
    rows = null,
    tab = 0,
    onWater = false,
    autoList = false,
    requestId = 0,
    timer,
    pending = null,
    sending = null,
    lastSent = 0
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) || 'null')
    if (saved?.key && saved?.player && savedNickname(saved.nick)) profile = saved
  } catch {}
  const named = () => !!nickname(profile?.nick)
  const shared = () => !ui.closed?.() && online && named() && !profile.paused && !testing()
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
  const lists = new Map()
  function renderGroup(id, title, course, personal) {
    const flying = !!course?.peak
    const format = flying ? flightTime : course ? runTime : shopWeight
    const top = standings(rows ?? [], id.toLowerCase())
    let details = lists.get(id)
    if (!details) {
      details = element('details')
      lists.set(id, details)
      $(flying ? 'flightRanks' : course ? 'runRanks' : 'fishRanks').append(details)
    }
    const summary = element('summary')
    summary.append(element('strong', title))
    const content = [summary]
    const [first, second] = top
    if (first) {
      const leader = first.value === second?.value ? 'Delt førsteplass' : name(first)
      summary.append(element('span', leader), element('b', format(first.value)))
      const table = element('table')
      table.setAttribute('aria-label', course ? 'Raskeste tider · ' + title : 'Tyngste fangster av ' + title.toLowerCase())
      const body = element('tbody')
      body.replaceChildren(...rankedRows(top, format))
      table.append(body)
      content.push(table)
    } else if (course) {
      summary.append(element('span', personal ? 'Din tid' : rows ? 'Ingen tider ennå' : 'Finn start'))
      if (personal) summary.append(element('b', format(personal)))
    } else {
      summary.append(element('span', 'Ingen fangster ennå'))
      content.push(element('p', 'Ingen har delt en fangst av denne arten ennå.'))
    }
    if (course) {
      if (personal) content.push(element('p', 'Din beste tid · ' + format(personal)))
      else if (flying) content.push(element('p', course.rings + ' ringer · Fly gjennom målporten før tiden går ut.'))
      if (ui.racing?.()) content.push(element('p', 'Fullfør eller avbryt løpet før du velger en ny start.'))
      else {
        const buttons = element('div')
        buttons.setAttribute('class', 'routes')
        const starts = flying ? [summitTarget(course.peak)] : course.ends.map(startTarget)
        for (const target of starts) {
          const button = element('button', flying ? 'Vis vei til ' + target.name : 'Finn start · ' + target.startLine)
          button.onclick = () => {
            panel.close()
            ui.navigate(target)
          }
          buttons.append(button)
        }
        content.push(buttons)
      }
    }
    details.replaceChildren(...content)
  }
  function render() {
    $('rankTitle').textContent = titles[tab]
    for (let i = 0; i < labels.length; i++)
      $('rankTab' + i).setAttribute('aria-pressed', String(tab === i))
    const fish = tab === 3
    const runs = tab === 4
    const gliding = tab === 5
    const waterRace = waterRaces[tab]
    $('rankTable').hidden = fish || runs || gliding || !rows
    $('fishRanks').hidden = !fish || !rows
    $('runRanks').hidden = !runs
    $('flightRanks').hidden = !gliding
    for (const race of Object.values(waterRaces)) $(race.id + 'Ranks').hidden = race !== waterRace
    $('rankEmpty').hidden = true
    if (waterRace) {
      const { id } = waterRace
      const field = tab === regattaTab && autoList ? regattaField : waterRace.field
      if (tab === regattaTab) {
        $('regattaManual').setAttribute('aria-pressed', String(!autoList))
        $('regattaAuto').setAttribute('aria-pressed', String(autoList))
        $('regattaRule').textContent = autoList
          ? 'De ti raskeste med Auto i hele eller deler av regattaen. Eldre rekorder er med her.'
          : 'De ti raskeste uten Auto fra startsignal til mål. Du kan bruke Auto på vei til start.'
      }
      const personal = getScore()[field]
      $(id + 'Best').textContent = personal
        ? 'Din beste tid · ' + runTime(personal)
        : 'Du har ingen sluttid ennå.'
      $(id + 'Route').hidden = onWater || !!ui.racing?.()
      const top = standings(rows ?? [], field)
      $('rankRows').replaceChildren(...rankedRows(top, runTime))
      $('rankEmpty').hidden = !rows || top.length !== 0
      return
    }
    if (runs || gliding) {
      const personal = getScore()
      if (gliding) return flights.forEach(c => renderGroup(c.scoreField, c.peak.name, c, personal[c.scoreField]))
      return courses.forEach(c => renderGroup(c.id, c.ends.map(e => e.name).join(' – '), c, personal[c.id]))
    }
    if (!rows) return
    if (fish) return fishIds.forEach(id => renderGroup(id, species[id].name))
    const top = standings(rows, fields[tab])
    $('rankRows').replaceChildren(...rankedRows(top, (n) => n.toLocaleString('nb-NO')))
    $('rankEmpty').hidden = top.length !== 0
  }

  const hint = 'Bruk 3–16 tegn. Start med en bokstav og unngå lange tall.'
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
      status(testing() ? 'Prøvespill teller ikke på topplistene.'
        : 'Åpne nettversjonen for å se felles topplister. Dine egne rekorder lagres lokalt.')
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
  async function join(nick, registering = false) {
    if ((!online && !registering) || testing() || joining || ui.closed?.()) return
    joining = true
    $('welcomeStart').disabled = $('welcomeLoad').disabled = $('rankJoin').disabled = true
    try {
      const identity = profile || (await newPlayer())
      if (testing() || ui.closed?.()) return
      const before = profile
      profile = { ...identity, nick, paused: registering && (!online || !$('welcomeShare').checked) }
      if (!remember()) {
        profile = before
        throw Error()
      }
      pending = null
      if (registering) {
        gate.close()
        release()
      }
      ui.changed?.()
      changed()
      if (panel.open) await refresh()
      else if (!(await flush())) note('Resultatet er på vent. Prøv igjen i Topplister.')
    } catch {
      const msg = 'Kunne ikke lagre kallenavnet. Sjekk at nettleseren tillater lokal lagring.'
      if (gate.open) $('welcomeError').textContent = msg
      else if (panel.open) status(msg)
      else note(msg)
    } finally {
      joining = false
      $('welcomeStart').disabled = $('welcomeLoad').disabled = $('rankJoin').disabled = false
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
  for (const id of ['regattaManual', 'regattaAuto'])
    $(id).onclick = () => {
      autoList = id === 'regattaAuto'
      render()
    }
  for (const race of Object.values(waterRaces))
    $(race.id + 'Route').onclick = () => {
      if (onWater || ui.racing?.()) return
      panel.close()
      ui.navigate(race.target)
    }
  function openBoard(raceTab, usedAuto = false) {
    release()
    autoList = usedAuto
    onWater = raceTab !== undefined
    panel.setAttribute('data-water', String(onWater))
    if (onWater) {
      tab = raceTab
      panel.showModal()
    } else openPage($, panel)
    $('rankScroll').scrollTop = 0
    return refresh()
  }
  $('openRanks').onclick = () => openBoard()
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
        if (value?.key && value?.player && savedNickname(value.nick)) profile = value
      } catch {}
      if (panel.open) settings()
    })
    globalThis.addEventListener('online', () => {
      changed()
      flush()
    })
    changed()
  }
  gate.addEventListener?.('cancel', e => e.preventDefault())
  $('welcomeForm').onsubmit = e => {
    e.preventDefault()
    if (!gate.open) return
    const nick = nickname($('welcomeNick').value)
    if (!nick) {
      $('welcomeError').textContent = hint
      $('welcomeNick').focus()
      return
    }
    return join(nick, true)
  }
  $('welcomeLoad').onclick = () => {
    if (!gate.open || joining) return
    $('journeyOpen').onclick()
    $('travelInput').focus()
  }
  return {
    get open() {
      return panel.open
    },
    openKayak: () => openBoard(kayakTab),
    openRegatta: usedAuto => openBoard(regattaTab, usedAuto),
    named,
    get waiting() {
      return required && !testing() && !named()
    },
    welcome(hasJourney = false) {
      if (!this.waiting || gate.open) return
      release()
      $('welcomeNick').value = profile?.nick || ''
      $('welcomeError').textContent = profile ? 'Kallenavnet ditt må nå ha minst tre tegn.' : ''
      $('welcomeLoad').hidden = !isGameOrigin(globalThis.location?.origin)
      $('welcomePublic').hidden = !online
      // Keep the existing choice, including older journeys played anonymously.
      $('welcomeShare').checked = online && (profile ? !profile.paused : !hasJourney)
      gate.showModal()
    },
    changed,
  }
}
