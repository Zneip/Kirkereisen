import { distance } from './world.js'
import { wood } from './timber.js'
import { deliverFish, jobById } from './jobs.js'
import { quote } from './market.js'
import { spring, stone, pilgrim, hearth } from './sul.js'

const story = 'Ifølge sagnet drakk Olav Haraldsson av kilden på vei til Stiklestad i 1030. Følget hans hadde tråkket ned åkeren til Torgeir Flekk. Da bonden klaget, red Olav rundt åkeren og lovet at kornet skulle stå enda finere om ei uke. Slik gikk det, forteller sagnet. Bautaen ble reist i 1954.'
const bank = [863, 266]
const lit = stage => stage === 'found' || stage === 'finished' || stage === 'paid'

export function campfire(model, { s, save }, { $, note, cue, release }, pos, show) {
  const well = model('Olskjelda', spring), marker = model('OlavStone', stone)
  const seat = model('Seat', pilgrim), ring = model('Hearth', hearth)
  const flame = model('Flame', hearth), roast = model('GrillFish', hearth)
  marker.rotation.y = -0.65
  const grill = $('grill'), turn = $('turnFish'), status = $('grillStatus')
  const task = () => s.jobs.pilgrim
  const near = () => distance(pos, hearth) < 3.25
  const bySpring = () => distance(pos, stone) < 3 || distance(pos, spring) < 2.6
  let start, frame, side, burnt
  // One clock drives both the indicator and the button, even on a slow phone.
  function heat() {
    return (performance.now() - start) / 4900
  }
  function tick() {
    if (!grill.open) return
    const h = heat()
    $('grillNeedle').style.left = Math.min(100, h * 100) + '%'
    if (h > .83) {
      burnt = true
      status.textContent = 'For varmt! Prøv igjen med samme fisk.'
      turn.textContent = 'Prøv igjen'
    } else frame = requestAnimationFrame(tick)
  }
  function cook(next) {
    if (frame != null) cancelAnimationFrame(frame)
    side = next
    burnt = false
    $('grillSide').textContent = 'Side ' + side + ' av 2'
    $('grillCatch').style.transform = side === 2 ? 'scaleY(-1)' : ''
    status.textContent = side === 1 ? 'Snu fisken når pila er i det grønne feltet.' : 'Fint! Ta fisken av når pila er på grønt igjen.'
    turn.textContent = side === 1 ? 'Snu fisken' : 'Ta av grillen'
    start = performance.now()
    tick()
  }
  function close() {
    if (grill.open) grill.close()
    if (frame != null) cancelAnimationFrame(frame)
  }
  $('leaveGrill').onclick = close
  turn.onclick = () => {
    if (!grill.open || !near() || task()?.stage !== 'found') return
    if (burnt) return cook(1)
    const h = heat()
    if (h > .83) return tick()
    if (h < .55) {
      status.textContent = 'Litt tidlig! Vent til pila er i det grønne feltet.'
      return
    }
    if (side === 1) {
      cue('wood')
      return cook(2)
    }
    close()
    if (!deliverFish(s, 1)) return
    task().stage = 'finished'
    save()
    cue('milestone')
    note('Fisken er klar! Server den til Einar.')
  }
  function light() {
    if (!near() || task()?.stage !== 'active') return
    if (wood(s) < 3) return note('Hogg tre trær i skogen. Du har ' + wood(s) + ' av 3.')
    s.campLogs = (s.campLogs ?? 0) + 3
    task().stage = 'found'
    save()
    cue('wood')
    note(quote(s).count ? 'Bålet brenner! Grill en fisk fra kurven.' : 'Bålet brenner! Fisk i Inna like vest for kilden.')
  }
  function startGrill() {
    if (!near() || task()?.stage !== 'found' || grill.open) return
    if (!quote(s).count) return note('Fang en fisk i Inna. Følg pila til elvebredden.')
    release()
    grill.showModal()
    cook(1)
  }
  function prompt() {
    if (bySpring()) return {
      icon: 'local', model: 'OlavStone', text: 'Les om Olskjelda', detail: 'Sagnet fra Sul · E',
      run() {
        if (!bySpring()) return
        show(jobById.pilgrim, 'Kornet som reiste seg', story, 'Lukk')
        $('errandFrom').textContent = 'Olskjelda · Sul'
      },
    }
    if (!near()) return
    if (task()?.stage === 'active') return {
      icon: 'local', model: 'Flame', text: 'Tenn bålet',
      detail: Math.min(wood(s), 3) + ' / 3 vedkubber · E', run: light,
    }
    if (task()?.stage === 'found') return {
      icon: 'local', model: 'GrillFish', text: quote(s).count ? 'Grill fisken' : 'Finn en fisk',
      detail: quote(s).count ? 'Én fra kurven · E' : 'Fisk i Inna · E', run: startGrill,
    }
  }
  function update(time) {
    const visible = Math.abs(pos[0] - 872) < 68 && Math.abs(pos[1] - 265) < 68
    seat.visible = well.visible = marker.visible = ring.visible = visible
    const stage = task()?.stage
    flame.visible = visible && lit(stage)
    roast.visible = visible && stage === 'finished'
    if (flame.visible) {
      flame.scale.y = .92 + .11 * Math.sin(11 * time) + .06 * Math.cos(27 * time)
      flame.rotation.y = time * .8
    }
  }
  function faceFire(actor, time) {
    const warm = lit(task()?.stage)
    actor.rotation.y = Math.atan2(hearth[0] - pilgrim[0], hearth[1] - pilgrim[1])
    actor.rotation.z = warm ? .008 * Math.sin(time * 2) : .032 * Math.sin(time * 41)
    actor.rotation.x = warm ? 0 : .065
  }
  function guide(stage) {
    if (stage === 'finished') return pilgrim
    if (stage === 'active' && wood(s) < 3) return null
    return stage === 'found' && !quote(s).count ? bank : hearth
  }
  return { update, prompt, faceFire, guide, close }
}
