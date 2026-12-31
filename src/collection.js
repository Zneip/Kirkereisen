import { partyPanel, pilgrimCoins, readPilgrims } from './pilgrims.js'
import { presentCoins, readPresents } from './christmas.js'
import { buildPrice, readCabin } from './home-data.js'
import * as T from 'three'
import { openPage } from './guide.js'
import { wood, seeds, sellTimber, loadGrove } from './timber.js'
export { wood } from './timber.js'
import { market, loadBasket, soldCoins, shops, oreTotal, coinText } from './market.js'
import { rankings } from './rankings.js'
import { flightCoins, flightLog, recordFlight } from './flight/log.js'
import { bestRuns } from './runs.js'
import { kayakField, kayakLog } from './kayak/log.js'
import { bestRegatta, manualRegattaField, regattaField, validRegattaTime } from './regatta/log.js'
import { discoveries } from './regatta/harbors.js'
import { readGameDay, changeRound, complete, readDaily, repeatCoins, firstFindCoins, takeMower } from './daily.js'
import { dailyPanel } from './daily-panel.js'
import { worldFarms, sheepByField } from './farm-sites.js'
import { farms } from './farms.js'
import { jobs, jobCoins, jobPay, jobStatus, readJobs, jobById } from './jobs.js'
import { cells, mownPercent } from './lawn.js'
import { atSummit, peaks } from './landmarks.js'
import { summitBook, summitCoins, readSummits } from './summits.js'
import { fishIds, species } from './species.js'
import { surface, zone } from './world.js'
import places from './funn.json' with { type: 'json' }
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const recipients = [
  ['Kirkens Nødhjelp', 'Rent vann og nødhjelp'],
  ['Kirkens Bymisjon', 'Fellesskap og omsorg'],
  ['Kirkens SOS', 'Noen å snakke med'],
  ['Blå Kors', 'Trygghet for barn og familier'],
]
const names = ['Gull', 'Sølv', 'Bronse', 'Diamant']
const coinCount = places.coins.length
const bonus = 20
const giftAmount = 50
export function goldValue(random = Math.random) {
  // 21 tickets pay 5 coins, 20 pay 6, ... just one pays 25.
  let ticket = Math.floor(random() * 231)
  for (let amount = 5; amount < 25; amount++) {
    ticket -= 26 - amount
    if (ticket < 0) return amount
  }
  return 25
}
export const goldCoins = (s) =>
  Object.values(s.gold ?? {}).reduce((sum, n) => sum + n, 0) - (s.ore ? oreTotal(s) : 0)
// All revenue except the finite map pickups. Use the same breakdown in
// the ledger and the score so a new source cannot be counted twice.
function income(s) {
  return [
    ['Børge på Mule', s.borge ? bonus : 0],
    ['Pers plen', s.daily?.per || s.per === 'paid' ? bonus : 0],
    ['Klipperfunn', firstFindCoins(s)],
    ['Lokale oppdrag', jobCoins(s)],
    ['Dagsoppdrag', repeatCoins(s)],
    ['Pilegrimer', pilgrimCoins(s)],
    ['Ti på topp', summitCoins(s)],
    ['Ringløp', flightCoins(s.flight)],
    ['Julegaver', (s.presents?.length ?? 0) * presentCoins],
    ['Gullsalg', goldCoins(s)],
    ['Tømmersalg', s.grove?.sold ?? 0],
    ['Fiskesalg', soldCoins(s)],
  ]
}
export const silverCoins = s => income(s).reduce((sum, [, amount]) => sum + amount, 0)
export const totalCoins = s => s.coins.length + silverCoins(s)
const giftDue = (s, added) =>
  Math.floor(totalCoins(s) / giftAmount) > Math.floor((totalCoins(s) - added) / giftAmount)
const regular = places.sheep.length
// Keep the original 18 IDs and their medals. The diamond is a separate
// discovery, never an unfilled slot in the ordinary collection.
export function sheepKind(id) {
  if (id === regular) return 3
  if (id === 54 || id === 55) return 0 // Frosta and Sweden. Append without renumbering any saved sheep.
  const n = id < 18 ? id : (id - 18) / 2
  return n < 3 ? 0 : n < 9 ? 1 : 2
}
const flocks = names
  .slice(0, 3)
  .map((_, i) => places.sheep.filter((_, id) => sheepKind(id) === i).length)
const saveKey = 'kirkereisen.samling.v1'
const validGift = amount => Number.isSafeInteger(amount) && amount > 0 && amount % giftAmount === 0
function savedGifts(list, balance) {
  const gifts = []
  if (!Array.isArray(list)) return gifts
  for (const item of list) {
    // Up to 0.16 the save held just the recipient index, always worth ten coins.
    const { recipient, amount } = Number.isInteger(item) ? { recipient: item, amount: 10 } : (item ?? {})
    if (!Number.isInteger(recipient) || !recipients[recipient]) continue
    if ((amount !== 10 && !validGift(amount)) || amount > balance) continue
    gifts.push({ recipient, amount })
    balance -= amount
  }
  return gifts
}
export function inventory(raw = {}) {
  const ids = (list, max) =>
    [...new Set(Array.isArray(list) ? list : [])].filter((n) => Number.isInteger(n) && n >= 0 && n < max)
  const coins = ids(raw?.coins, coinCount)
  const gold = Object.fromEntries(
    Object.entries(raw?.gold ?? {}).filter(
      ([id, n]) => /^-?\d{1,6},-?\d{1,6}$/.test(id) && Number.isInteger(n) && n >= 5 && n <= 25,
    ),
  )
  // Gold in old saves was paid immediately. Only explicitly unsold discoveries can be traded.
  const ore = [
    ...new Set(
      Array.isArray(raw?.ore)
        ? raw.ore.filter((id) => typeof id === 'string' && Object.hasOwn(gold, id))
        : [],
    ),
  ]
  const soldGrams = Number.isSafeInteger(raw?.soldGrams) && raw.soldGrams > 0 ? raw.soldGrams : 0
  const borge = raw?.borge === true
  const per = ['later', 'search', 'found', 'done', 'mowing', 'finished', 'paid'].includes(raw?.per)
    ? raw.per
    : 'idle'
  const jobs = readJobs(raw?.jobs)
  const tasks = {
    gameDay: readGameDay(raw?.gameDay),
    bear: ['search', 'carrying', 'fed'].includes(raw?.bear) ? raw.bear : 'waiting',
    per, jobs, lawn: per === 'mowing' ? ids(raw?.lawn, cells) : [],
  }
  const daily = readDaily(raw?.daily, tasks)
  const sheep = ids(raw?.sheep, regular)
  const diamond = raw?.diamond === true
  const { summits, summitDates } = readSummits(raw, sheep, diamond)
  const fish = {}
  for (const type of fishIds) {
    const r = raw?.fish?.[type]
    fish[type] = Object.fromEntries(
      ['count', 'length', 'weight'].map((k) => [k, Number.isSafeInteger(r?.[k]) && r[k] > 0 ? r[k] : 0]),
    )
  }
  const cut = Array.isArray(raw?.cut) ? [...new Set(raw.cut.filter((x) => typeof x === 'string'))] : []
  const bridges = Array.isArray(raw?.bridges)
    ? raw.bridges
        .filter(
          (p) =>
            Array.isArray(p) &&
            p.length === 4 &&
            p.every(Number.isFinite) &&
            Math.hypot(p[0] - p[2], p[1] - p[3]) < 45,
        )
        .slice(0, Math.floor(cut.length / 3))
    : []
  const grove = loadGrove(raw?.grove, cut.length - 3 * bridges.length)
  const flight = flightLog(tasks.gameDay, raw?.flight)
  const pilgrims = readPilgrims(raw?.pilgrims)
  const presents = readPresents(raw?.presents)
  const cabin = readCabin(raw?.cabin, wood({ cut, bridges, grove }))
  const campLogs = Number.isSafeInteger(raw?.campLogs) && raw.campLogs > 0
    ? 3 * Math.floor(Math.min(raw.campLogs, wood({ cut, bridges, grove, cabin })) / 3) : 0
  return {
    coins,
    masterSeen: coins.length === coinCount && raw?.masterSeen === true,
    pilgrims,
    presents,
    gold,
    ore,
    soldGrams,
    basket: loadBasket(raw?.basket, fish),
    goldIntro: raw?.goldIntro === true || Object.keys(gold).length > 0,
    borge,
    ...tasks, daily,
    sheep,
    diamond,
    summits,
    summitDates,
    runs: bestRuns(raw?.runs),
    ...kayakLog(raw),
    regatta: bestRegatta(raw?.regatta),
    regattaManual: bestRegatta(raw?.regattaManual),
    harbors: discoveries(raw?.harbors),
    flight,
    gifts: savedGifts(raw?.gifts, totalCoins({ coins, borge, ...tasks, daily, gold, ore, soldGrams, grove, summits, pilgrims, presents, flight })),
    fish,
    cut,
    campLogs,
    bridges,
    grove,
    cabin: cabin && [0,5].includes(zone(cabin.x, cabin.z)) ? cabin : null,
  }
}
const given = (s, to) =>
  s.gifts.reduce((sum, g) => sum + (to === undefined || g.recipient === to ? g.amount : 0), 0)
export const giftsReady = (s) => Math.floor((totalCoins(s) - given(s)) / giftAmount)
export function give(s, i, amount = giftAmount) {
  if (!Number.isInteger(i) || !recipients[i] || !validGift(amount) || amount > totalCoins(s) - given(s)) return false
  s.gifts.push({ recipient: i, amount })
  return true
}
export function record(s, { species, length, weight }) {
  const item = s.fish[species]
  const row = (s.basket[species] ??= { count: 0, grams: 0 })
  row.count++
  row.grams += weight
  item.count++
  const improved = length > item.length || weight > item.weight
  item.length = Math.max(length, item.length)
  item.weight = Math.max(weight, item.weight)
  return improved
}
export const formatWeight = (grams) =>
  grams < 1000 ? grams + ' g' : (grams / 1000).toFixed(2).replace('.', ',') + ' kg'

// Collapse the Blender material slots to a single draw call per visible collectible.
function template(asset, tint) {
  const pieces = []
  asset.updateMatrixWorld()
  asset.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(m.matrixWorld)
    g.deleteAttribute('uv')
    const c = m.material.color.clone()
    if (tint && ['Ull', 'Lokker'].includes(m.material.name)) {
      c.set(tint)
      if (m.material.name === 'Lokker') c.lerp(new T.Color(0xfff1cf), 0.33)
    }
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let j = 0; j < rgb.length; j += 3) c.toArray(rgb, j)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(g)
  })
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.15,
    roughness: 0.31,
    flatShading: true,
  })
  return new T.Mesh(mergeGeometries(pieces), mat)
}

export function leaderboardScores(s) {
  return {
    coins: totalCoins(s),
    gifts: given(s),
    sheep: s.sheep.length + Number(s.diamond),
    ...s.runs,
    ...s.flight.ranked,
    ...(s.kayak ? { [kayakField]: s.kayak } : {}),
    ...(validRegattaTime(s.regatta) ? { [regattaField]: s.regatta } : {}),
    ...(validRegattaTime(s.regattaManual) ? { [manualRegattaField]: s.regattaManual } : {}),
    ...Object.fromEntries(fishIds.map((id) => [id.toLowerCase(), s.fish[id].weight])),
  }
}

export function collection(scene, assets, ui, samples) {
  const { $, note, cue = () => {}, release, pop } = ui
  let temporary = false
  let s = inventory(),
    ok = true
  try {
    s = inventory(JSON.parse(localStorage.getItem(saveKey) || '{}'))
  } catch {
    ok = false
  }
  const coin = template(assets.getObjectByName('Kollekt'))
  const wool = [0xffbd22, 0xd1dfe7, 0xc56935].map((t) => template(assets.getObjectByName('Sau'), t))
  const gem = template(assets.getObjectByName('Diamantsau'))
  gem.material.roughness = 0.16
  gem.material.emissive.set(0x082042)
  wool.push(gem)
  const objects = []
  // Only nearby pickups enter the scene graph. Reuse one faded material
  // per model when a coin or sheep passes between player and lens.
  const faint = new Map()
  for (const model of [coin, ...wool]) {
    const m = model.material.clone()
    m.transparent = true
    m.opacity = 0.105
    faint.set(model.material, m)
  }
  const star = new T.Shape()
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      r = j % 2 ? 0.22 : 1
    star[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  star.closePath()
  const spark = new T.Mesh(
    new T.ShapeGeometry(star),
    new T.MeshBasicMaterial({ color: 0xfffadd, side: T.DoubleSide }),
  )
  if (samples) {
    samples.add(coin, wool[0], spark)
    for (const model of [coin, wool[0]])
      samples.add(new T.Mesh(model.geometry, faint.get(model.material)))
  }
  const pickups = { coins: places.coins, sheep: [...places.sheep, peaks[0].sheep] }
  if (worldFarms) for (const [id, point] of sheepByField) pickups.sheep[id] = point
  for (const key of ['coins', 'sheep'])
    pickups[key].forEach((p, id) => {
      const isCoin = key === 'coins',
        kind = isCoin ? null : sheepKind(id)
      const obj = (isCoin ? coin : wool[kind]).clone()
      obj.name = isCoin ? 'Kollekt' : names[kind] + 'sau'
      const y = surface(...p)
      obj.position.set(p[0], y, p[1])
      obj.castShadow = true
      obj.visible = false

      if (kind === 3) obj.scale.setScalar(1.15)
      const stars = Array.from({ length: isCoin ? 1 : kind === 3 ? 9 : 5 }, () => spark.clone())
      if (kind === 3)
        for (const [i, m] of stars.entries()) {
          m.material = spark.material.clone()
          m.material.color.set([0x60edff, 0xffffff, 0xb1a1ff][i % 3])
        }
      for (const m of stars) {
        m.visible = false
      }
      objects.push({ obj, material: obj.material, stars, key, id, p, kind, isCoin, y })
    })
  const gift = $('offering'),
    book = $('satchel'),
    intro = $('firstCoin'),
    master = $('coinMaster'),
    flockIntro = $('firstSheep'),
    reward = $('borgeReward'),
    peak = $('onSummit')
  $('findFlock').onclick = () => flockIntro.close()
  const register = summitBook(ui, s, save, (amount) => {
    if (giftDue(s, amount)) showGift()
  })
  const board = rankings(ui, () => leaderboardScores(s), () => temporary)
  const store = market(ui, s, save, (amount) => {
    if (giftDue(s, amount)) showGift()
  })
  $('acceptQuest').onclick = () => {
    if (!intro.open) return
    intro.close()
  }
  for (const [i, shop] of shops.entries()) {
    $('route' + i).onclick = () => {
      if (!book.open) return
      book.close()
      ui.navigate(shop)
    }
  }
  $('thankBorge').onclick = () => reward.close()
  reward.onclose = () => {
    if (s.borge && giftDue(s, bonus)) showGift()
  }
  function knock() {
    if (s.borge) return
    s.borge = true
    save()
    release()
    $('toast').hidden = true
    reward.showModal()
    pop('silver', 'Sølvmynter', bonus, reward)
  }
  function mineGold(id) {
    if (s.gold[id]) return
    const amount = goldValue()
    s.gold[id] = amount
    s.ore.push(id)
    save()
    cue('gold')
    pop('gold', 'Gullklumper', amount)
  }
  function rewardCoins(amount, sound, dialog) {
    save()
    cue(sound)
    pop('silver', 'Sølvmynter', amount, dialog)
    return giftDue(s, amount)
  }
  function rewardPresent() {
    // Credit the gift now, then let the lid and glitter finish before the modal.
    return rewardCoins(presentCoins, 'parcel') ? showGift : null
  }
  function rewardAtDialog(amount, dialog) {
    if (!rewardCoins(amount, 'reward', dialog)) return
    if (!dialog) return showGift()
    // The sale and receipt share a dialog. Its first close event can arrive
    // after the receipt has opened, so wait until the player dismisses that too.
    const afterReceipt = () => {
      if (dialog.open) return
      dialog.removeEventListener('close', afterReceipt)
      showGift()
    }
    dialog.addEventListener('close', afterReceipt)
  }
  function tradeWood(n, dialog) {
    if (!sellTimber(s, n)) return false
    rewardAtDialog(n, dialog)
    return true
  }
  function round(id, action) {
    if (ui.roundBlocked?.(id) || !changeRound(s, id, action)) return false
    ui.roundChanged?.(id)
    save()
    return true
  }
  function payBear(dialog) {
    const repeat = !!s.daily.bear
    if (s.bear !== 'carrying' || !complete(s, 'bear')) return
    if (repeat) rewardAtDialog(jobPay, dialog)
    else save()
  }
  function payPer(dialog) {
    if (s.per !== 'finished') return
    if (!complete(s, 'per')) return
    rewardAtDialog(bonus, dialog)
  }
  function pickupMower(id) {
    const paid = takeMower(s, id)
    if (paid) rewardAtDialog(jobPay)
    else save()
    note((paid ? 'Klipper funnet! +20 mynter. ' : '') + 'Følg pila rett til plenen.')
  }
  function payJob(id, dialog) {
    if (!Object.hasOwn(jobById, id) || !s.jobs[id] || s.jobs[id].stage === 'paid') return
    if ((jobById[id].kind === 'tractor' || ['dagpetter', 'pilgrim', 'bjorn'].includes(id)) && s.jobs[id].stage !== 'finished') return
    if (!complete(s, id)) return
    rewardAtDialog(jobPay, dialog)
  }
  const slider = $('giftRange')
  function setGift(amount) {
    const max = Number(slider.max)
    const value = Math.min(max, Math.max(giftAmount, amount))
    slider.value = String(value)
    slider.setAttribute('aria-valuetext', coinText(value))
    $('giftTitle').textContent = 'Gi ' + coinText(value) + ' i kollekt'
    $('giftMinus').disabled = value === giftAmount
    $('giftMax').disabled = $('giftPlus').disabled = value === max
  }
  slider.oninput = () => setGift(Number(slider.value))
  $('giftMinus').onclick = () => setGift(Number(slider.value) - giftAmount)
  $('giftPlus').onclick = () => setGift(Number(slider.value) + giftAmount)
  $('giftMax').onclick = () => setGift(Number(slider.max))
  function showGift() {
    const ready = giftsReady(s)
    if (!ready || gift.open || master.open) return
    release()
    $('giftLeft').textContent = coinText(totalCoins(s) - given(s)) + ' i pungen'
    $('giftPicker').hidden = ready === 1
    slider.max = String(ready * giftAmount)
    setGift(giftAmount)
    gift.showModal()
  }
  // At coin 500 Solgunn gets the first word. The usual gift can follow
  // the medal, but re-reading the greeting never reopens a gift prompt.
  let giftAfterMedal = false
  function congratulate(offer) {
    release()
    $('toast').hidden = true
    s.masterSeen = true
    giftAfterMedal = offer
    master.showModal()
  }
  $('masterClose').onclick = () => master.close()
  $('masterBadge').onclick = () => {
    if (book.open && s.coins.length === coinCount && !master.open) congratulate(false)
  }
  master.onclose = () => {
    if (giftAfterMedal) showGift()
    giftAfterMedal = false
  }
  const options = recipients.map(([who, what], i) => {
    const b = document.createElement('button')
    b.innerHTML = '<b>' + who + '</b><small>' + what + '</small>'
    b.onclick = () => {
      const amount = Number(slider.value)
      if (!gift.open || !give(s, i, amount)) return
      gift.close()
      save()
      cue('gift')
      note('Kollekt · ' + amount + ' mynter til ' + who)
    }
    return b
  })
  $('causes').replaceChildren(...options)
  $('later').onclick = () => gift.close()
  $('donate').onclick = showGift
  $('pack').onclick = () => {
    release()
    refresh(true)
    openPage($, book)
  }
  $('packClose').onclick = () => book.close()
  $('packScroll').addEventListener('toggle', (event) => {
    const panel = event.target
    if (!panel.open || !book.open) return
    const frame = $('packScroll').getBoundingClientRect()
    const bounds = panel.getBoundingClientRect()
    if (bounds.bottom > frame.bottom || bounds.top < frame.top)
      panel.scrollIntoView({ block: 'start', inline: 'nearest' })
  }, true)
  function refresh(opening = false) {
    store.refresh()
    const nuggets = oreTotal(s)
    const sold = goldCoins(s)
    $('gold').textContent = nuggets + ' i sekken'
    $('goldSold').textContent = 'Solgt for ' + coinText(sold)
    $('goldSold').hidden = !sold
    const ready = giftsReady(s)
    const coins = totalCoins(s)
    const silver = coins - s.coins.length
    const total = regular + Number(s.diamond)
    const sheepCount = s.sheep.length + Number(s.diamond)
    const tally = sheepCount + ' / ' + total
    register.refresh()
    $('pack').setAttribute(
      'aria-label',
      'Samling · Kollektpenger ' +
        s.coins.length +
        ' av ' +
        coinCount +
        ', ' + silver + ' sølvmynter' +
        ', ' +
        sheepCount +
        ' av ' +
        total +
        ' sauer, ' +
        s.summits.length + ' av ' + peaks.length + ' topper og ' +
        wood(s) +
        ' tre',
    )
    const tasks = jobs
      .filter((j) => s.jobs[j.id] && !s.daily[j.id])
      .map((j) => j.name + ' · ' + j.place + ' — ' + jobStatus(s, j))
    if (!s.daily.per && s.per === 'search')
      tasks.push('Let etter Pers gressklipper nordøst for Verdalsøra kapell. Lytt etter motoren.')
    if (!s.daily.per && s.per === 'found') tasks.push('Kjør rett til plenen øst for Verdalsøra kapell.')
    if (!s.daily.per && s.per === 'done') tasks.push('✓ Klipperen er tilbake. Spør Per om plenjobben.')
    if (!s.daily.per && s.per === 'mowing')
      tasks.push('Klipp plenen øst for kapellet · ' + mownPercent(s.lawn.length) + ' % klippet')
    if (!s.daily.per && s.per === 'finished') tasks.push('Plenen er klippet. Hent 20 mynter hos Per.')
    if (!s.daily.bear && s.bear === 'search') tasks.push('Finn en neve blåbær i skogen mellom vannene før Vera.')
    if (!s.daily.bear && s.bear === 'carrying') tasks.push('Gi blåbærene til bjørnen på veien til Vera.')
    if (opening || book.open) partyPanel(ui, s.pilgrims)
    const { active, ready: dailyReady, held } = dailyPanel(ui, s, round, opening || book.open)
    $('firstJobHint').hidden = Object.keys(s.daily).length === jobs.length + 2
    for (const j of farms) $('route' + j.id).hidden = !!s.daily[j.id]
    $('routesunniva').hidden = !!s.daily.sunniva
    $('routebirthday').hidden = !!s.daily.birthday
    $('routedagpetter').hidden = !!s.daily.dagpetter
    $('routepilgrim').hidden = !!s.daily.pilgrim
    $('pilgrimBadge').hidden = !s.daily.pilgrim
    $('errandsList').hidden = tasks.length === 0
    $('errandsText').textContent = tasks.join('\n')
    $('activeTasks').textContent = (active + tasks.length + s.pilgrims.following.length) + ' aktive' +
      (held ? ' · ' + held + ' utsatt' : '') + (dailyReady ? ' · ' + dailyReady + ' ledige' : '')
    $('allCoins').textContent = coinText(coins)
    const donated = given(s)
    const balance = coins - donated
    $('giftHint').textContent = ready ? coinText(balance) + ' i pungen' : 'Kollekt og sølv'
    $('woodCount').textContent = wood(s) + ' tre · ' + seeds(s) + ' frø'
    $('purse').textContent = $('wallet').textContent = s.coins.length + ' / ' + coinCount
    $('silver').textContent = $('silverTotal').textContent = String(silver)
    $('coinScore').textContent = String(coins)
    $('masterBadge').hidden = s.coins.length !== coinCount
    $('wool').textContent = tally
    $('timber').textContent = wood(s)
    $('giftDot').hidden = !ready
    $('timberSlot').hidden = !wood(s)
    $('donate').hidden = !ready
    $('donate').textContent = ready > 1 ? 'Velg beløp og gi kollekt' : 'Gi 50 mynter i kollekt'
    $('income').hidden = !silver
    $('coinBar').max = coinCount
    $('coinBar').value = s.coins.length
    $('giver').textContent = String(donated)
    $('balance').textContent = String(balance)
    if (opening || book.open) {
      $('bonusCoins').replaceChildren(...income(s).filter(([, n]) => n).map(([label, amount]) => {
        const row = document.createElement('div')
        row.innerHTML = label + '<b>' + amount + '</b>'
        return row
      }))
    }
    $('giftList').replaceChildren(
      ...recipients.map(([name], i) => {
        const el = document.createElement('div')
        el.innerHTML = name + '<b>' + given(s, i) + '</b>'
        return el
      }),
    )
    $('flock').textContent = tally
    $('flockList').replaceChildren(
      ...names.slice(0, s.diamond ? 4 : 3).map((name, i) => {
        const el = document.createElement('div')
        el.innerHTML =
          '<span><i class="medal m' +
          i +
          '"></i>' +
          name +
          '</span><b>' +
          (i === 3 ? 1 : s.sheep.filter((j) => sheepKind(j) === i).length) +
          ' / ' +
          (i === 3 ? 1 : flocks[i]) +
          '</b>'
        return el
      }),
    )
    $('supplies').textContent =
      wood(s) + ' tre · ' + s.bridges.length + ' ' + (s.bridges.length === 1 ? 'bru' : 'bruer')
    const seedCount = seeds(s)
    $('seedCount').textContent =
      seedCount + ' trefrø · ' + s.grove.plots.length + ' plantet · ' + s.grove.sold + ' solgt'
    $('plantToggle').hidden = $('plantStart').hidden = !seedCount
    $('cabinToggle').hidden = !s.cabin && wood(s) < buildPrice
    $('cabinStart').textContent = s.cabin ? 'Hytta mi · ' + s.cabin.name : 'Bygg hytte · ' + wood(s) + ' / ' + buildPrice + ' tømmer'
    $('plantStart').textContent = 'Så trefrø (' + seedCount + ')'
    $('caughtTypes').textContent =
      fishIds.filter((id) => s.fish[id].count > 0).length + ' / ' + fishIds.length
    $('fishList').replaceChildren(
      ...Object.entries(s.fish).map(([id, r]) => {
        const el = document.createElement('tr')
        el.innerHTML =
          '<th scope="row">' +
          species[id].name +
          '</th><td>' +
          r.count +
          '</td><td>' +
          (r.count ? r.length + ' cm' : '–') +
          '</td><td>' +
          (r.count ? formatWeight(r.weight) : '–') +
          '</td>'
        return el
      }),
    )
    $('packNote').textContent = temporary ? 'Prøve · lagres ikke'
      : ok ? (coins - donated) + ' i pungen · ' + donated + ' gitt'
        : 'Kan bare lagres i denne økten'
  }
  function save(refreshView = true) {
    try {
      if (!temporary && !ui.closed?.()) localStorage.setItem(saveKey, JSON.stringify(s))
    } catch {
      ok = false
    }
    if (!temporary && refreshView && !ui.closed?.()) {
      board.changed()
      ui.changed?.()
    }
    if (refreshView) refresh()
    return ok
  }
  let currentPeak = null
  function update(time, pos, camera, playing, swinging = false) {
    if (playing && !peak.open && !flockIntro.open && !intro.open && !gift.open && !master.open) {
      // An old save or a merge can already contain all 500 pickups.
      if (!s.masterSeen && s.coins.length === coinCount) {
        congratulate(false)
        cue('milestone')
        save()
        return
      }
      if (currentPeak && Math.hypot(pos[0] - currentPeak.point[0], pos[1] - currentPeak.point[1]) > 6)
        currentPeak = null
      if (!currentPeak) {
        currentPeak = peaks.find((p) => atSummit(pos, p))
        if (currentPeak) {
          if (s.summits.includes(currentPeak.id)) pop('poiCount', currentPeak.name, 0)
          else register.visit(currentPeak)
        }
      }
    }
    for (const { obj, material, stars, key, id, p, kind, isCoin, y } of objects) {
      const dist = (pos[0] - p[0]) ** 2 + (pos[1] - p[1]) ** 2
      const secret = kind === 3
      let visible =
        dist < (isCoin ? 39 : secret ? 17 : kind === 0 ? 24 : 32) ** 2 &&
        !(secret ? s.diamond : s[key].includes(id))
      if (
        visible &&
        playing &&
        !intro.open &&
        !flockIntro.open &&
        !master.open &&
        !gift.open &&
        !peak.open &&
        dist < (isCoin ? 1.61 : 1.65) ** 2 &&
        Math.abs(y - surface(...pos)) < 1.45
      ) {
        if (secret) s.diamond = true
        else s[key].push(id)
        if (isCoin) {
          const milestone = giftDue(s, 1)
          const last = s.coins.length === coinCount
          cue(milestone || last ? 'milestone' : 'coin')
          if (last) congratulate(milestone)
          else if (s.coins.length === 1) {
            release()
            $('toast').hidden = true
            intro.showModal()
          } else if (milestone) showGift()
        } else {
          cue('sheep', kind)
          if (s.sheep.length + Number(s.diamond) === 1) {
            release()
            $('toast').hidden = true
            flockIntro.showModal()
          }
        }
        save()
        visible = false
        const dialog = intro.open ? intro : master.open ? master : gift.open ? gift : null
        if (isCoin) pop('purse', 'Kollektpenger', 1, dialog)
        else pop('wool', names[kind] + 'sau', 1, flockIntro.open ? flockIntro : dialog)
      }
      if (!visible && !obj.visible) continue
      if (visible !== obj.visible) {
        if (visible) scene.add(obj, ...stars)
        else scene.remove(obj, ...stars)
        obj.visible = visible
      }
      if (!visible) continue
      const dx = camera.position.x - pos[0],
        dz = camera.position.z - pos[1]
      const depth = (p[0] - pos[0]) * dx + (p[1] - pos[1]) * dz
      const through =
        camera.isPerspectiveCamera &&
        depth > 0 &&
        depth <= dx * dx + dz * dz + 0.4 &&
        Math.abs((p[0] - pos[0]) * dz - (p[1] - pos[1]) * dx) < Math.hypot(dx, dz) * 0.86
      obj.material = through ? faint.get(material) : material
      obj.position.y =
        y + (isCoin ? 1.06 + 0.13 * Math.sin(3.1 * time + id) : 0.026 + 0.023 * Math.sin(2 * time))
      obj.rotation.y = isCoin
        ? time * 2.44 + id
        : Math.atan2(pos[0] - p[0], pos[1] - p[1]) + 0.17 * Math.sin(time * 1.6)
      stars.forEach((m, j) => {
        m.visible = !through
        if (through) return
        const a = 3 * j + id + time * 0.83,
          pulse = Math.max(0, Math.sin(time * 3.87 + j * 5 + id)) ** 3
        m.position.set(
          p[0] + Math.sin(a) * (isCoin ? 0.39 : 0.68),
          obj.position.y + (isCoin ? 0.37 : 1.21 + 0.48 * Math.sin(a * 2)),
          p[1] + Math.cos(a) * (isCoin ? 0.39 : 0.68),
        )
        m.quaternion.copy(camera.quaternion)
        m.scale.setScalar((isCoin ? 0.128 : secret ? 0.26 : 0.206) * pulse)
      })
    }
  }
  refresh()
  return {
    s,
    save,
    board,
    knock,
    pickupMower,
    payPer,
    payBear,
    round,
    advanceDays(count) {
      s.gameDay += count
      save()
    },
    tradeWood,
    payJob,
    rewardAtDialog,
    rewardPresent,
    finishFlight(course, stats) {
      const { best, rankBest, perfectBest, coins } = recordFlight(s, course, stats)
      if (best || rankBest || perfectBest || coins) save()
      // Keep the result and free flight clear until the pilot returns to walking.
      return { rankBest, perfectBest, coins, donate: coins && giftDue(s, coins) ? showGift : null }
    },
    mineGold,
    atScope: register.atScope,
    market: store,
    update,
    loadJourney(raw, isTrial) {
      currentPeak = null
      temporary = isTrial
      register.clear()
      Object.assign(s, inventory(raw))
      if (!isTrial) board.changed()
      refresh()
    },
    reset() {
      currentPeak = null
      register.clear()
      Object.assign(s, inventory())
      save()
    },
    get paused() {
      return (
        store.open ||
        board.open ||
        intro.open ||
        master.open ||
        flockIntro.open ||
        gift.open ||
        book.open ||
        $('scope').open ||
        peak.open ||
        reward.open
      )
    },
  }
}
