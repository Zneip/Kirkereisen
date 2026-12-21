import { distance } from './world.js'
import {
  bear,
  patches,
  woods,
  per,
  perRange,
  mower,
  valley,
  motorSignal,
  intercept,
  driving,
} from './errand-sites.js'
import { localJobs } from './local-jobs.js'
import { available } from './daily.js'
import { spots, bearing } from './daily-places.js'
import { bjornCenter, lawn, lawnCenter, onLawn, mownPercent, mowerSpeed } from './lawn.js'
import { figures } from './errand-figures.js'

export function errands(scene, library, pack, ui, pos, blockedByUI, free, localModels) {
  const { $, release, note, cue } = ui
  const { s } = pack
  const actors = figures(scene, library, s, free)
  const grass = lawn(scene, s, pack.save)
  const local = localModels ? localJobs(scene, localModels, actors.machine, pack, ui, pos) : null
  const story = $('errand')
  let nearPer = 0,
    guard = bear,
    current = null
  function stage(key, value) {
    s[key] = value
    pack.save()
  }
  function show(who, title, text, yes, accept, later = false) {
    release()
    $('toast').hidden = true
    $('sellAllWood').hidden = true
    $('questRepeat').hidden = true
    $('jobPortrait').hidden = true
    const isPer = who === 'per'
    $('perPortrait').hidden = !isPer
    $('bearPortrait').hidden = isPer
    $('errandFrom').textContent = isPer ? 'Verdalsøra kapell · Per kirketjener' : 'Veien til Vera'
    $('errandTitle').textContent = title
    $('errandText').textContent = text
    $('questLater').hidden = !later
    $('questYes').textContent = yes
    $('questYes').onclick = () => {
      if (!story.open) return
      story.close()
      accept?.()
    }
    story.showModal()
  }
  $('questLater').onclick = () => story.close()
  function repeat(id, title, text) {
    const held = s.daily[id].run?.held
    show(id, held ? 'Fortsette der du slapp?' : title,
      (held ? 'Du har et utsatt oppdrag her.' : text) +
      ' Du får 20 mynter for jobben. Du kan ta en pause under Samling → Oppdrag.',
      held ? 'Fortsett' : 'Start ny runde', () => pack.round(id, held ? 'resume' : 'start'), true)
  }
  function askBear() {
    if (available(s, 'bear')) return repeat('bear', 'Blåbærtid igjen!',
      'Vil du finne en ny neve blåbær? Veien til Vera er fortsatt åpen.')
    if (s.daily?.bear?.run) return show('bear', 'En neve blåbær', 'Se blant trærne mellom vannene før Vera.', 'Jeg leter!')
    if (s.bear === 'waiting') stage('bear', 'search')
    show(
      'bear',
      'En sulten bjørn!',
      guard === bear
        ? 'Bjørnen sperrer veien til Vera. Den snuser på en tom blåbærkvist. Finn en neve blåbær blant trærne mellom vannene.'
        : 'En bjørn midt i skogen! Den passer på hele dalen. Finn en neve blåbær blant trærne mellom vannene.',
      'Jeg leter etter blåbær!',
    )
  }
  function askPer() {
    if (available(s, 'per')) return repeat('per', 'Gresset gror igjen!',
      'Kan du finne klipperen og ta en ny runde på plenen? Lytt etter motoren.')
    if (s.per === 'idle') stage('per', 'later')
    if (s.per === 'finished') {
      show(
        'per',
        'For en fin plen!',
        'Så jevnt og fint du har klippet! Tusen takk for hjelpen. Her er de 20 myntene jeg lovet deg.',
        'Takk, Per!',
      )
      pack.payPer(story)
    } else if (s.per === 'found' || s.per === 'done') {
      const returned = s.per === 'found'
      if (returned) {
        stage('per', 'done')
        cue('gift')
      }
      show(
        'per',
        returned ? 'Der er den jo! Godt jobbet!' : 'Vil du klippe plenen?',
        'Vil du hjelpe meg å klippe det lange gresset mellom de hvite merkene øst for kapellet? Du får 20 mynter for jobben!',
        'Ja, jeg klipper!',
        () => {
          stage('per', 'mowing')
          note('Følg pila. Trykk på kameraet for å se hele plenen.')
        },
        true,
      )
    } else if (s.per === 'search') {
      show(
        'per',
        'Hører du motoren?',
        s.daily?.per ? 'Lytt etter motoren mot ' + bearing(per, spots(s, 'per')[0]) + ' fra kapellet.'
          : 'Gå forbi trærne bak kapellet og fortsett mot nordøst. Den kan ha kjørt et godt stykke på egen hånd!',
        'Jeg leter videre!',
      )
    } else {
      show(
        'per',
        'Har du sett klipperen min?',
        'Jeg skulle bare hente riva, og nå finner jeg ikke igjen gressklipperen! Den sto og gikk bak kapellet. Vil du hjelpe meg å lete?',
        'Jeg skal hjelpe deg!',
        () => stage('per', 'search'),
        true,
      )
    }
  }
  function takeBerries() {
    stage('bear', 'carrying')
    cue('berries')
    note('En neve blåbær! Gå tilbake til bjørnen.')
  }
  function giveBerries() {
    actors.feed(pos)
    if (s.daily?.bear) show('bear', 'En fornøyd bjørn!', 'Takk for blåbærene! Du får 20 mynter.', 'Hurra!')
    if (pack.payBear) pack.payBear(story)
    else stage('bear', 'fed')
    cue('bear')
    note('Bjørnen er mett. Veien til Vera er åpen!')
  }
  function takeMower() {
    stage('per', 'found')
    cue('wood')
    note('Du fant klipperen! Styr som vanlig og kjør tilbake til Per.')
  }
  // Recheck the same offer on press. The mower can move out of reach
  // between seeing its icon and touching the screen.
  function offer(icon, text, detail, perform, hot = false) {
    const prompt = {
      icon,
      text,
      detail,
      hot,
      run() {
        if (blockedByUI() || story.open || current !== prompt || nearby() !== prompt) return
        current = null
        perform()
      },
    }
    return prompt
  }
  const pickBerries = offer('berries', 'Plukk blåbær', 'En neve til bjørnen', takeBerries)
  const feedBear = offer('berries', 'Gi blåbær', 'Mat bjørnen', giveBerries, true)
  const ask = offer('bear', 'Hva vil bjørnen?', 'Veien til Vera · E', askBear)
  const pickup = offer('mower', 'Hent gressklipperen', 'Kjør tilbake til Per · E', takeMower)
  const talk = offer('per', 'Snakk med Per', 'Kirketjener · E', askPer)
  const atPer = {
    idle: talk,
    later: talk,
    search: talk,
    found: offer('mower', 'Vis klipperen til Per', 'Lever tilbake · E', askPer, true),
    done: offer('lawn', 'Spør om plenjobben', 'Hos Per · E', askPer),
    finished: offer('pay', 'Hent 20 mynter', 'Lønn fra Per · E', askPer, true),
  }
  for (const prompt of Object.values(atPer)) prompt.speaker = per
  function nearby() {
    if (s.bear === 'search' && (spots(s, 'bear') ?? patches).some((p) => distance(pos, p) < 2.1)) return pickBerries
    if ((s.bear !== 'fed' || available(s, 'bear')) && distance(pos, guard) < 5.35) return s.bear === 'carrying' ? feedBear : ask
    if (s.per === 'search' && distance(pos, actors.location) < 2.7) return pickup
    if (distance(pos, per) < perRange) return available(s, 'per') ? talk : atPer[s.per] ?? null
    return null
  }
  function blocks(x, z) {
    if (!s.daily?.bear && s.bear !== 'fed' && valley(x, z) <= 1) return true
    if (s.bear !== 'fed' && guard !== bear && (x - guard[0]) ** 2 + (z - guard[1]) ** 2 < 1.65 ** 2)
      return true
    return (x - per[0]) ** 2 + (z - per[1]) ** 2 < 0.48 ** 2
  }
  let hint = null,
    guideTime = 0
  function update(time, dt, camera, playing, hero, moving) {
    if (guard !== bear && available(s, 'bear')) {
      guard = bear
      actors.place(guard, pos)
    }
    if (playing && !s.daily?.bear && s.bear !== 'fed') {
      // Keep one bear anchored at the encounter while the player talks or steps back.
      // Crossing the rim somewhere else brings the same bear to that approach.
      let at = guard
      const d = distance(pos, guard)
      if (guard !== bear && (distance(pos, bear) < 5.35 || d > 28)) at = bear
      if (valley(...pos) <= 1.032 && distance(pos, at) >= 5.35) at = intercept(pos, free)
      if (at !== guard) {
        guard = at
        actors.place(guard, pos)
      }
    }
    const drive = hero && driving(s, pos)
    actors.update(time, dt, pos, camera, drive ? hero.root.rotation.y : null)
    if (drive) hero.push(actors.machine)
    if (grass.update(time, pos, playing && drive ? actors.location : null)) {
      s.lawn = []
      release()
      stage('per', 'finished')
      cue('milestone')
      note('Plenen er ferdig! Gå tilbake til Per for å få lønn.')
    }
    if (s.per === 'mowing' && mownPercent(s.lawn.length) >= 80 && time >= guideTime) {
      hint = grass.nearest(drive ? actors.location : pos)
      guideTime = time + 0.35
    }
    local?.update(time, dt, camera, playing, hero, moving)
    current = playing ? nearby() : null
    if (!playing) return
    if (s.bear === 'waiting' && distance(pos, guard) < 5.35) askBear()
    // Leave time to read the chapel name before Per asks his question.
    nearPer = s.per === 'idle' && distance(pos, per) < perRange ? nearPer + dt : 0
    if (nearPer > 2.75) askPer()
  }
  function guide() {
    if (s.bear !== 'fed' && (pos[0] > 1140 || distance(pos, woods) < 55)) {
      if (s.bear === 'carrying')
        return { point: guard, title: 'En neve blåbær', label: 'Tilbake til bjørnen' }
      if (s.bear === 'search') {
        return {
          point: distance(pos, woods) > 9 && !(spots(s, 'bear') ?? patches).some((p) => distance(pos, p) < 17) ? woods : null,
          title: 'Finn blåbær',
          label: 'Let mellom vannene',
        }
      }
    }
    if (distance(pos, per) < 45 && s.per === 'mowing') {
      const percent = mownPercent(s.lawn.length)
      const near = onLawn(pos, 3)
      return {
        point: !near ? lawnCenter : percent >= 80 ? hint : null,
        title: 'Pers plen · ' + percent + ' %',
        label: !near ? 'Til plenen' : percent >= 80 ? 'Siste gresstuster' : 'Klipp i striper',
        progress: percent,
      }
    }
    const closer = local?.guide(distance(pos, per))
    if (closer) return closer
    if (distance(pos, per) < 88 && s.per === 'finished')
      return { point: per, title: 'Ferdig klippet!', label: 'Hent lønn hos Per' }
    if (distance(pos, per) < 88 || distance(pos, spots(s, 'per')?.[0] ?? mower) < 24) {
      if (s.per === 'search') {
        const signal = motorSignal(pos, 0, s, actors.location)
        const label = !signal
          ? 'Let mot ' + (s.daily?.per ? bearing(per, actors.location) : 'nordøst')
          : signal.distance < 5
            ? 'Like i nærheten!'
            : signal.distance < 11
              ? 'Tydelig motordur'
              : 'Svak motordur'
        return { point: null, title: 'Pers gressklipper', label }
      }
      if (s.per === 'found')
        return { point: per, title: 'Gressklipper funnet', label: 'Tilbake til Per' }
    }
    return local?.guide() ?? null
  }
  function reset(id) {
    local?.reset(id)
    current = null
    if (!id || id === 'bear') {
      guard = bear
      actors.reset()
    }
    if (id && id !== 'per') return
    nearPer = 0
    grass.reset()
    hint = null
    guideTime = 0
  }
  return {
    update,
    get prompt() {
      return story.open ? null : (current ?? local?.prompt ?? null)
    },
    local,
    wash: local?.wash,
    blocks: (x, z) => blocks(x, z) || !!local?.blocks(x, z),
    get center() {
      return local?.cutting ? bjornCenter : lawnCenter
    },
    get cutting() {
      return (s.per === 'mowing' && driving(s, pos)) || !!local?.cutting
    },
    mowerPosition: actors.location,
    get driving() {
      return driving(s, pos) || !!local?.driving
    },
    get speed() {
      return this.cutting ? mowerSpeed : 4.35
    },
    guide,
    reset,
    get paused() {
      return story.open || !!local?.wash.open || !!$('repair').open || !!$('grill').open
    },
    get eating() {
      return actors.eating
    },
  }
}
