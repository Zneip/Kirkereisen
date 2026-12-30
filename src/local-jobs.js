import { buildTractor } from './farm-view.js'
import { tractorJob } from './tractor.js'
import { campfire } from './camp.js'
import { escort } from './escort.js'
import { available, canTakeMower, offerPay } from './daily.js'
import messages from './oppdrag-tekst.json' with { type: 'json' }
import { currentJob, spots } from './daily-places.js'
import * as T from 'three'
import { companion, scent, onTrail } from './ricky.js'
import { rowboat } from './rowboat.js'
import { wood } from './timber.js'
import { coinText } from './market.js'
import { distance, surface } from './world.js'
import {
  jobs,
  residents,
  jobById,
  talkRange,
  jobPay,
  jobStatus,
  portraitPosition,
  vehicleAt,
  secondMower,
  secondParking,
  readJobs,
  deliverFish,
} from './jobs.js'
import { mowerAt, motorSignal } from './errand-sites.js'
import { exclamation, moveMower } from './errand-figures.js'
import { bjornCenter, lawn, lawnGuide, mownPercent } from './lawn.js'
import { quote } from './market.js'
import { workshop } from './workshop.js'
import { washStation, pathAt } from './wash.js'

export function localJobs(scene, library, machine, pack, ui, pos) {
  const { s, save } = pack,
    { $, cue, release, note } = ui
  const fields = Object.values(ui.fields ?? {})
  const farm = tractorJob(library, pack, ui, finish)
  const repair = workshop(ui),
    wash = washStation(scene, library, s, ui)
  const dialog = $('errand'),
    bjorn = jobById.bjorn
  const cut = () => s.jobs.bjorn?.stage
  const driving = () => distance(pos, bjorn.at) < (cut() === 'mowing' ? 52 : cut() === 'found' ? 96 : 0)
  const grass = lawn(
    scene,
    {
      get per() {
        return cut()
      },
      set per(stage) {
        s.jobs.bjorn.stage = stage
      },
      get lawn() {
        return s.jobs.bjorn?.lawn ?? []
      },
    },
    save,
    bjornCenter,
  )
  const mower = machine.clone(),
    location = mowerAt(0, [], secondMower)
  mower.name = 'Klipper på Okkenhaug'
  scene.add(mower)
  function model(key, p) {
    const obj = library.getObjectByName(key).clone()
    obj.position.set(p[0], surface(...p), p[1])
    obj.castShadow = obj.receiveShadow = true
    scene.add(obj)
    return obj
  }
  const glintShape = new T.Shape()
  for (let n = 0; n < 8; n++) {
    const a = (n * Math.PI) / 4,
      r = n % 2 ? 0.23 : 1
    if (n === 0) glintShape.moveTo(0.78, 0)
    else glintShape.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r)
  }
  const sparkleGeometry = new T.ShapeGeometry(glintShape)
  const sparkleMaterial = new T.MeshBasicMaterial({ color: 0xfff4ac })
  const ricky = companion(scene, library, s, pos, ui)
  const camp = campfire(model, pack, ui, pos, show)
  const party = escort(scene, library, pack, ui, pos, show, dialog)
  const skiff = rowboat(scene, library, pack, ui, pos)
  function park(j) {
    if (ui.fields?.[j.id]) return ui.fields[j.id].vehicle
    const tractor = buildTractor(library, j)
    tractor.position.set(j.at[0], surface(...j.at), j.at[1])
    tractor.rotation.y = -0.78
    scene.add(tractor)
    return tractor
  }
  const people = residents.map((j) => {
    // One conversation and one set of finds, even when two people share a job.
    const [x, z] = j.at
    const actors = j.kind === 'tractor' ? [park(j)] : j.partner
      ? [model(j.model, [x - 0.78, z]), model(j.partner, [x + 0.78, z])]
      : [model(j.model, j.at)]
    const mark = exclamation(scene)
    const finds =
      j.items?.map((p, i) => {
        let glint
        if (j.id === 'peter') {
          glint = new T.Mesh(sparkleGeometry, sparkleMaterial)
          glint.visible = false
          scene.add(glint)
        }
        return { item: model(j.models[i], p), p: [...p], glint }
      }) ?? []
    return { j, actors, mark, finds }
  })
  const bodies = people.flatMap(({ actors }) => actors.map(actor => actor.position))
  let nearest = null,
    robot = null,
    keySignal = null,
    tip = null,
    hintTime = 0
  function show(j, title, text, yes, accept, keyCloseup = false) {
    release()
    $('woodTrade').hidden = true
    $('questRepeat').hidden = true
    $('toast').hidden = true
    $('bearPortrait').hidden = $('perPortrait').hidden = true
    $('jobPortrait').hidden = false
    const portrait = $('jobPortrait')
    portrait.setAttribute('data-tractor', String(j.kind === 'tractor'))
    portrait.style.backgroundPosition = j.goal || j.kind === 'tractor' ? 'center' : portraitPosition(keyCloseup ? 'VukuKey' : j.model)
    portrait.setAttribute('data-pilgrim', String(!!j.goal))
    portrait.setAttribute('data-key', String(keyCloseup))
    portrait.setAttribute('aria-label', keyCloseup ? 'Kirkenøkkelen til Vuku kirke' : j.name)
    $('errandFrom').textContent = keyCloseup
      ? 'Vuku kirke · Nøkkelfunn'
      : j.kind === 'tractor' ? 'Traktor · ' + j.place
      : j.id === 'persteinar'
        ? 'Per Steinar · Stiklestad'
        : j.place +
          ' · ' +
          (j.id === 'sunniva' ? 'Sunniva og Ricky' : j.partner ? j.name : (j.role ?? 'Kirketjener') + ' ' + j.name)
    $('errandTitle').textContent = title
    $('errandText').textContent = text
    $('questLater').hidden = !accept
    $('questYes').textContent = yes
    $('questYes').onclick = () => {
      if (!dialog.open) return
      dialog.close()
      accept?.()
    }
    dialog.showModal()
  }
  function finish(j) {
    if (!s.jobs[j.id] || s.jobs[j.id].stage === 'paid') return
    const thanks = j.thanks + ' Her er ' + jobPay + ' mynter.' +
      (j.kind === 'camp' && !s.daily?.pilgrim ? ' Du har fått pilegrimsmerket!' : '')
    if (j.kind === 'row') {
      show(j, 'Takk for hjelpen!', thanks + ' Du kan låne båten når du vil. Vil du ta en fisketur nå?',
        'Lån båten', skiff.borrow)
    } else if (j.kind === 'tractor') show(j, 'Godt kjørt!', thanks, ui.fields?.[j.id] ? 'Gå ut av traktoren' : 'Tilbake til gården')
    else show(j, 'Takk for hjelpen!', thanks, 'Takk, ' + j.name + '!')
    pack.payJob(j.id, dialog)
  }
  function begin(j) {
    const t = (s.jobs[j.id] ??= readJobs({ [j.id]: { stage: 'active' } })[j.id])
    save()
    if (j.kind === 'tractor') farm.start(j, t)
    else if (j.kind === 'repair') repair(j, t, save, () => finish(j), s.daily?.[j.id]?.run)
    else if (j.kind === 'wash') wash.start(j, t, save, () => finish(j))
    else {
      cue('site')
      note(j.clues?.[0] ?? j.hint)
    }
  }
  function trade(j) {
    const n = wood(s)
    const story = 'Vi bygger en vikingby til filmen om Olav den hellige.'
    if (n < 1) {
      show(
        j,
        'Tømmer til vikingbyen',
        story + ' For hvert tre du leverer får du én mynt og ett trefrø. Gå til et tre og bruk øksa. Husk at du trenger tre trær til ei bru.',
        'Jeg skal se hva jeg finner',
      )
      return
    }
    const slider = $('woodAmount')
    function preview() {
      const amount = Number(slider.value)
      const trees = amount === 1 ? '1 tre' : amount + ' trær'
      $('woodChoice').textContent = n === 1 ? trees : amount + ' av ' + n + ' trær'
      $('woodLeft').textContent = (n - amount) + ' igjen'
      $('woodCoins').textContent = coinText(amount)
      $('woodSeeds').textContent = amount + ' trefrø'
      $('questYes').textContent = 'Selg ' + trees
      slider.setAttribute('aria-valuetext', trees + ' av ' + n)
      const fill = n > 1 ? (amount - 1) / (n - 1) * 100 : 100
      slider.style.backgroundImage = 'linear-gradient(to right, #20725c ' + fill + '%, #d6c9a8 ' + fill + '%)'
    }
    function sell() {
      const amount = Number(slider.value)
      if (distance(pos, j.at) >= talkRange || wood(s) !== n ||
          !Number.isSafeInteger(amount) || amount < 1 || amount > n) return
      show(
        j,
        'Takk for tømmeret!',
        'Du fikk ' +
          coinText(amount) +
          ' og ' +
          (amount === 1 ? 'ett' : amount) +
          ' trefrø. Trykk på treet ved kameraet, så på spiren når ringen er grønn. Etter to minutter kan du hogge treet.',
        'Flott!',
      )
      pack.tradeWood(amount, dialog)
    }
    show(j, 'Tømmer til vikingbyen', story + ' Spar gjerne tre stokker til ei bru.', 'Selg', sell)
    slider.max = String(n)
    slider.value = '1'
    slider.hidden = n === 1
    slider.oninput = preview
    preview()
    $('woodTrade').hidden = false
    if (n > 1) slider.focus?.({ preventScroll: true })
  }
  function speak(j) {
    if (j.kind === 'timber') return trade(j)
    const t = s.jobs[j.id]
    if (t?.stage === 'paid') {
      const resume = !!s.daily?.[j.id]?.run?.held
      const label = resume ? 'Fortsett' : 'Start ny runde'
      const start = () => {
        if (pack.round(j.id, resume ? 'resume' : 'start')) begin(currentJob(s, j))
      }
      const again = available(s, j.id)
      if (j.kind === 'row') {
        show(j, 'Lyst på en rotur?', again
          ? 'Du kan låne båten, eller hjelpe meg med å finne og øse den for 20 mynter.'
          : 'Lån gjerne båten min! Stopp hvor du vil på Hovatnet og kast ut snøret. Bare husk å legge til her ved hytta igjen.',
          'Lån båten', skiff.borrow)
        if (again) {
          const extra = $('questRepeat')
          extra.hidden = false
          extra.textContent = label
          extra.onclick = () => {
            if (!dialog.open || extra.hidden) return
            dialog.close()
            start()
          }
        }
      } else if (again) {
        show(j, resume ? 'Fortsette der du slapp?' : j.ask,
          (resume ? 'Jeg har tatt vare på det du har gjort.' :
            j.id === 'ole' ? 'Tre robotklippere på rømmen igjen! Lytt etter pip rundt kirka.' : j.again ?? j.message) +
          offerPay(s, j.id) + ' ' + messages.pause, label, start)
      }
      return
    }
    if (j.kind === 'fish' && quote(s).count >= 5) {
      const n = quote(s).count
      show(
        j,
        'Fem fisk til middagen',
        j.message + ' Du har ' + n + ' fisk. Jeg gir deg ' + jobPay + ' mynter for fem.',
        'Gi fem fisk',
        () => {
          if (!deliverFish(s)) return
          s.jobs[j.id] = { stage: 'active' }
          finish(j)
        },
      )
    } else if (!t) {
      show(
        j,
        j.ask,
        j.message + offerPay(s, j.id),
        j.kind === 'tractor' ? 'Kjør traktor' : j.kind === 'wash' ? 'Start vasken' : j.kind === 'repair' ? 'Åpne maskinen' : 'Jeg hjelper deg!',
        () => begin(j),
      )
    } else if (j.kind === 'mow' && t.stage === 'found') {
      show(
        j,
        'Der var klipperen!',
        messages.bjorn.mow,
        'Ja, jeg klipper!',
        () => {
          grass.begin()
          note('Følg pila østover til plenen.')
        },
      )
    } else if (t.stage === 'finished' || (j.items && t.found.length === j.items.length)) {
      finish(j)
    } else if (j.clues) {
      const left = j.labels.flatMap((label, i) =>
        t.found.includes(i) ? [] : [label + ' – ' + j.clues[i].toLowerCase() + '.'],
      )
      show(j, 'Her gikk jeg i dag', left.join(' '), 'Jeg fortsetter')
    } else if (j.kind === 'wash' || j.kind === 'repair' || j.kind === 'tractor') begin(j)
    else {
      let left = j.items?.length ? j.labels.filter((_, i) => !t.found.includes(i)) : null
      const info = j.id === 'bob' ? 'Du mangler ' + left.join(', ').toLowerCase() + '.' : j.message
      show(j, jobStatus(s, j), info, 'Jeg fortsetter')
    }
  }
  function collect(j, i) {
    const t = s.jobs[j.id]
    if (t?.stage !== 'active' || t.found.includes(i)) return
    t.found.push(i)
    const n = t.found.length
    save()
    cue(n === j.items.length ? 'milestone' : 'fruit')
    if (j.models[i] === 'VukuKey') {
      const next =
        n === j.items.length
          ? 'Du har alle tre nøklene. Ta dem med tilbake til Peter.'
          : n === 1
            ? 'Nå gjenstår de to små nøklene.'
            : 'Nå mangler du bare én liten nøkkel.'
      show(
        j,
        'Der er kirkenøkkelen!',
        'Ser du det lille korset mellom buene? Akkurat slik Peter beskrev den. ' + next,
        'Fortsett',
        null,
        true,
      )
      return
    }
    note(
      j.labels[i] +
        ' · ' +
        n +
        ' / ' +
        j.items.length +
        (n === j.items.length ? ' · Tilbake til ' + j.name : ''),
    )
  }
  function update(time, dt, camera, playing, hero, moving) {
    camp.update(time)
    skiff.update(time, dt, hero, moving)
    ricky.update(time, dt, hero?.root.rotation.y, camera)
    nearest = robot = keySignal = null
    wash.update(pos)
    const drive = driving()
    moveMower(
      mower,
      location,
      spots(s, 'bjorn')?.[0] ?? secondMower,
      secondParking,
      cut(),
      time,
      pos,
      drive ? hero.root.rotation.y : null,
    )
    if (drive) hero.push(mower)
    const row = s.jobs.bjorn
    if (grass.update(time, pos, drive && playing ? location : null)) {
      row.stage = 'finished'
      row.lawn = []
      release()
      save()
      cue('milestone')
      note('Ferdig klippet! Hent lønn hos Bjørn.')
    }
    if (drive && cut() === 'mowing' && mownPercent(row.lawn.length) >= 80 && time >= hintTime) {
      tip = grass.nearest(location)
      hintTime = time + 0.35
    }
    if (distance(pos, location) < 2.75 && canTakeMower(s, 'bjorn'))
      nearest = {
        icon: 'mower',
        text: 'Hent klipperen',
        detail: 'Kjør rett til plenen · E',
        run() {
          if (distance(pos, location) >= 2.75 || !canTakeMower(s, 'bjorn')) return
          pack.pickupMower('bjorn')
        },
      }
    if (ui.fields) for (const field of fields) field.walk(pos)
    for (const { j: base, actors, mark, finds } of people) {
      const j = ui.fields?.[base.id] ? { ...base, at: ui.fields[base.id].spot, mark } : currentJob(s, base)
      const d = distance(pos, j.at),
        t = s.jobs[j.id],
        paid = t?.stage === 'paid',
        again = paid && available(s, j.id)
      for (const actor of actors) {
        actor.visible = d < 52
        if (!actor.visible || j.kind === 'tractor') continue
        const desired = d < 8 ? Math.atan2(pos[0] - actor.position.x, pos[1] - actor.position.z) : 0.22
        const diff = desired - actor.rotation.y
        actor.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 6))
        if (j.kind === 'camp') camp.faceFire(actor, time)
      }
      mark.visible = d < 52 && (!paid || again) && t?.stage !== 'mowing'
      if (mark.visible) {
        mark.position.set(j.at[0], actors[0].position.y, j.at[1])
        mark.position.y += (j.kind === 'tractor' ? 4.08 : j.kind === 'camp' ? 2.42 : 2.92) + 0.09 * Math.sin(time * 3)
        mark.quaternion.copy(camera.quaternion)
      }
      const canBorrow = paid && j.kind === 'row'
      if (d < talkRange && (!paid || canBorrow || again) && t?.stage !== 'mowing' && !nearest) {
        const ready =
          t?.stage === 'finished' || (j.kind === 'find' && t?.found?.length === j.items.length)
        const talk =
          j.kind === 'mow' && t?.stage === 'found'
            ? 'Vis klipperen til Bjørn'
            : ready
              ? j.kind === 'camp' ? 'Server fisken' : 'Hent ' + jobPay + ' mynter'
              : j.partner ? j.name : 'Snakk med ' + j.name
        nearest = {
          icon: ready && j.kind !== 'camp' ? 'pay' : 'local',
          model: j.kind === 'tractor' ? j.id : ready && j.kind === 'camp' ? 'GrillFish' : j.model,
          figure: j.kind === 'tractor' ? actors[0] : undefined,
          speaker: j.at,
          text: j.kind === 'tractor' ? (t?.stage === 'active' ? 'Kjør videre' : 'Kjør traktor') : canBorrow ? 'Lån båten' : again ? 'Dagsoppdrag · ' + j.name : talk,
          detail:
            j.kind === 'tractor' ? j.name + ' · E' : canBorrow ? 'Dag Petter · E' : j.kind === 'timber'
              ? 'Selg tømmer · E'
              : j.id === 'sunniva'
                ? 'Ricky på sporet · E'
                : (j.role ?? 'Kirketjener') + ' · E',
          hot: ready,
          run: () => {
            if (distance(pos, j.at) < talkRange) speak(j)
          },
        }
      }
      if (
        j.kind === 'wash' &&
        t?.stage === 'active' &&
        !nearest &&
        distance(pos, j.id === 'anne' ? pathAt : vehicleAt) < 4
      ) {
        nearest = {
          icon: 'local',
          model: j.id === 'anne' ? j.model : 'Doblo',
          text: 'Fortsett vasken',
          detail: j.name + ' · E',
          run: () => begin(j),
        }
      }
      for (let i = 0; i < finds.length; i++) {
        const { item, p, glint } = finds[i]
        if (glint) glint.visible = false
        if (t?.stage !== 'active' || t.found.includes(i)) {
          item.visible = false
          continue
        }
        p[0] = j.items[i][0]
        p[1] = j.items[i][1]
        const robotJob = j.id === 'ole'
        if (robotJob) {
          const a = time * 0.55 + i * 2
          p[0] += 0.94 * Math.cos(a)
          p[1] += 0.94 * Math.sin(a)
          item.rotation.y = -a
        }
        const r = distance(pos, p)
        if (j.id === 'peter' && r < 12 && (!keySignal || r < keySignal.distance))
          keySignal = { point: p, distance: r, i }
        item.visible = r < (j.id === 'peter' ? 14 : 28)
        if (!item.visible) continue
        item.position.set(
          p[0],
          surface(...p) + (robotJob ? 0 : 0.86 + 0.085 * Math.sin(time * 3 + i)),
          p[1],
        )
        if (robotJob) {
          if (!robot || r < robot.distance) robot = { point: p, distance: r, i }
        } else if (j.id === 'peter') {
          // Swing broadside towards the walker so the wards never vanish edge-on.
          item.rotation.set(
            0,
            Math.atan2(camera.position.x - p[0], camera.position.z - p[1]) +
              0.47 * Math.sin(time * 2 + i),
            -0.32 + 0.09 * Math.sin(time * 2.6),
            'YXZ',
          )
          const large = j.models[i] === 'VukuKey'
          if (large) item.position.y += 0.19
          const flash = Math.max(0, Math.cos(time * 3.9 + i * 2.1)) ** 6
          if (flash > 0.03) {
            glint.visible = true
            glint.position
              .set(0, large ? 0.727 : 0.443, 0.06)
              .applyQuaternion(item.quaternion)
              .add(item.position)
            glint.quaternion.copy(camera.quaternion)
            glint.scale.setScalar(flash * (0.12 + r * 0.009))
          }
        } else item.rotation.y = time * 1.5 + i
        if (r < 2.22)
          nearest = {
            icon: 'local',
            model: j.models[i],
            text: 'Hent ' + j.labels[i].toLowerCase(),
            detail: t.found.length + ' / ' + finds.length + ' · E',
            hot: true,
            run: () => {
              if (distance(pos, p) < 2.22) collect(j, i)
            },
          }
      }
    }
    if (playing) nearest = camp.prompt() ?? nearest
    if (skiff.aboard || !nearest) nearest = skiff.prompt()
    const pilgrim = party.update(time, dt, camera, playing && !drive && !dialog.open,
      skiff.aboard || skiff.bailing || ui.onFerry?.())
    if (pilgrim) nearest = pilgrim
    if (!playing) nearest = null
  }
  function guide(range = 81) {
    const lake = skiff.guide()
    if (lake) return lake
    if (driving() && cut() === 'found')
      return { point: bjornCenter, title: 'Gressklipper funnet', label: 'Til Bjørns plen' }
    if (driving() && cut() === 'mowing')
      return lawnGuide(pos, bjornCenter, 'Bjørns plen', s.jobs.bjorn.lawn.length, tip)
    let closest = Math.min(81, range),
      result = null
    for (const base of jobs) {
      const j = currentJob(s, base)
      const t = s.jobs[j.id]
      if (!t || t.stage === 'paid' || j.kind === 'row') continue
      if (j.id === 'sunniva') {
        if (!onTrail(pos)) continue
        const trail = scent(t, pos, j.items)
        if (!trail) return { point: j.at, title: 'Alle seks er funnet!', label: 'Tilbake til Sunniva' }
        return {
          point: trail.near ? null : trail.point,
          title: 'Ricky · ' + t.found.length + ' / 6 kjeks',
          label: trail.near ? 'Ricky har fått ferten!' : 'Følg sporet',
        }
      }
      const at = ui.fields?.[j.id]?.spot ?? j.at
      const d = distance(at, pos)
      if (d > closest || (j.kind === 'fish' && d > 35)) continue
      closest = d
      let point = ui.fields?.[j.id] && d < talkRange ? null : at,
        label = ui.fields?.[j.id] && t.worked?.length === j.total
          ? 'Parker traktoren ved den blå P-en' : jobStatus(s, j),
        title = j.name + ' · ' + j.place
      if (j.kind === 'find' && t.found.length < j.items.length) {
        const missing = j.items.filter((_, i) => !t.found.includes(i))
        const last = missing.length === 1
        point = last ? missing[0] : null
        title = j.name + ' · ' + t.found.length + ' / ' + j.items.length
        label = last
          ? 'Siste ' + (j.id === 'birthday' ? 'bursdagsgave' : j.id === 'gudrun' ? 'salmebok' : j.id === 'ole' ? 'robotklipper' : 'verktøy')
          : j.hint
        if (j.clues) {
          const next = j.items.indexOf(missing[0])
          title = j.name + ' · ' + t.found.length + ' / ' + j.items.length + ' nøkler'
          label = keySignal
            ? keySignal.distance < 4
              ? 'Rett i nærheten!'
              : 'Det klirrer i nærheten'
            : j.clues[next]
          if (last) {
            label = 'Finn ' + j.labels[next].toLowerCase()
            // The church key is on the far bank, beyond the bridge at the church.
            if (j.models[next] === 'VukuKey' && !s.daily?.peter && pos[1] < -42) {
              label = j.clues[next]
              point = [566, -41.5]
            }
          }
        }
        if (robot && j.id === 'ole' && !last)
          label = robot.distance < 6 ? 'Pip like ved!' : 'Lytt etter pip'
      } else if (j.kind === 'mow' && t.stage === 'active') {
        const signal = motorSignal(pos, 0, { per: 'search' }, location)
        point = null
        title = 'Bjørns gressklipper'
        label = !signal
          ? s.daily?.bjorn ? j.hint : 'Let mot nordøst'
          : signal.distance < 8
            ? 'Like i nærheten!'
            : 'Lytt etter motoren'
      }
      if (j.kind === 'camp') point = camp.guide(t.stage)
      result = { title, label, point }
    }
    return result
  }
  return {
    farm,
    wash,
    testDrive(id, round, token) {
      if (jobById[id]?.kind !== 'repair') return
      repair(jobById[id], { stage: 'active' }, () => {}, () => {}, round ? {level:round-1} : null, {token})
    },
    get driveSpeed() { return repair.speed() },
    skiff,
    update,
    guide,
    get prompt() {
      return nearest
    },
    get driving() {
      return driving()
    },
    get cutting() {
      return driving() && cut() === 'mowing'
    },
    get motor() {
      return distance(pos, bjorn.at) < 118
        ? { stage: cut() ?? 'active', location, driving: driving() }
        : null
    },
    get keySignal() {
      return keySignal
    },
    get robot() {
      return robot
    },
    blocks(x, z) {
      for (const field of fields) if (field.blocks(x,z)) return true
      if (Math.abs(x - vehicleAt[0]) < 1.21 && Math.abs(z - vehicleAt[1]) < 2.61) return true
      return bodies.some(p => Math.abs(x - p.x) < 0.48 && Math.hypot(x - p.x, z - p.z) < 0.48)
    },
    reset(id) {
      nearest = robot = keySignal = tip = null
      hintTime = 0
      if (!id || id === 'pilgrim') camp.close()
      if (!id) party.reset()
      if (!id || id === 'sunniva') ricky.reset()
      if (!id || id === 'dagpetter') skiff.reset()
      if (!id || id === 'bjorn') grass.reset()
      if (!id || jobById[id]?.kind === 'tractor') farm.reset()
      if (!id || jobById[id]?.kind === 'wash') wash.reset()
      if (!id || jobById[id]?.kind === 'repair') repair.close()
    },
  }
}
