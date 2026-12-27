import { boardIndex, mechanism, inspectPlan, originalPlan, validPlan } from './drive-plans.js'
import { runDrive } from './drivetrain.js'
import { boardArt, partIcon } from './workshop-art.js'

export function driveEditor({$, id, round, record, store, token, leave}) {
  const original = originalPlan(id, round)
  const initial = record.plan ?? original
  const panel = $('repair'), board = $('workbench')
  let plan = initial, m, check, part, pin, preview = false, saving = false, confirmExit = false
  const history = []
  const dirty = () => JSON.stringify(initial) !== JSON.stringify(plan)
  const used = i => check.solution?.some(p => p[0]===i)
  const notice = msg => { $('mechanicHint').textContent = msg }
  const clear = () => { pin = part = null; confirmExit = false }
  const working = () => preview && check.solution
  function renderBoard(moving=false) {
    const layout = !moving && working() || []
    const live = layout.length > 0
    board.innerHTML = boardArt(m,layout,runDrive(m,layout),live,part,moving?null:pin,null,false,true)
  }
  function render(msg) {
    renderBoard()
    const belts = [...new Set(m.parts.filter(r=>r<0))].sort((a,b)=>b-a)
    $('parts').innerHTML = m.parts.map((r,i) => {
      const rank = belts.length < 2 ? 1 : belts.indexOf(r)/(belts.length-1)
      return `<button data-part="${i}" aria-label="${r>0?'Tannhjul':'Reim'} ${i+1}" aria-pressed="${part===i}" class="${working() && used(i)?'inUse':''}">${partIcon(r,rank)}</button>`
    }).join('')
    const chosen = part!=null || pin!=null
    $('driveRemove').hidden = !chosen
    $('driveRemove').textContent = 'Fjern'
    $('driveUndo').disabled = !history.length || saving
    $('driveClear').textContent = 'Original'
    $('driveClear').disabled = saving || JSON.stringify(plan)===JSON.stringify(original)
    $('driveSolution').textContent = working() ? 'Skjul løsning' : 'Vis løsning'
    $('driveSolution').disabled = saving || !check.solution
    $('driveTrim').disabled = saving || !check.solution || (check.solution.length===plan.parts.length &&
      check.solution.filter(p=>p.length===2).length===plan.pins.length)
    $('driveSave').disabled = saving || !dirty() || !check.solution
    $('driveSave').textContent = saving ? 'Lagrer …' : store.online ? 'Lagre for alle' : 'Lagre lokalt'
    $('driveRemove').disabled = $('repairClose').disabled = saving
    panel.setAttribute('data-invalid', String(!!check.error))
    notice(msg || check.error || (chosen ? 'Trykk «Fjern» for å ta bort det du har valgt.' :
      working() ? 'Delene i bruk er dempet. De lyse delene kan fjernes.' :
      'Dra en aksling. Trykk på en aksling eller del for å fjerne den.'))
  }
  function change(next, undo=false) {
    if (!undo && JSON.stringify(plan)!==JSON.stringify(next)) {
      history.push(plan)
      if (history.length>80) history.shift()
    }
    clear()
    plan = next
    m = mechanism(id,round,plan)
    check = inspectPlan(id,round,plan)
    render()
  }
  function select(t) {
    if (saving) return
    clear()
    if (t.pin!=null && t.pin<m.fixed.length) return render('Motoren og utgangen har faste plasser.')
    pin = t.pin
    part = t.part
    render()
  }
  function position(d,p) {
    const [x,y] = m.points[d.t.pin]
    return [Math.round(x+p.px-d.start.px),Math.round(y+p.py-d.start.py)]
  }
  function move(d,p) {
    if (saving || d.t.pin==null || d.t.pin<m.fixed.length) return
    if (!d.moved) {
      d.moved = true
      clear()
      renderBoard(true)
      d.node = board.querySelector?.('[data-pin="'+d.t.pin+'"]')
      d.node?.setAttribute('data-hover','')
    }
    d.node?.setAttribute('transform','translate('+position(d,p)+')')
  }
  function drop(d,p) {
    if (saving) return
    if (!d.moved) return select(d.t)
    const index = d.t.pin-m.fixed.length
    const pins = plan.pins.slice()
    pins[index] = [pins[index][0],...position(d,p)]
    const next = {...plan,pins}
    if (!validPlan(id,round,next)) return render('Velg et ledig sted litt lenger fra kanten og andre akslinger.')
    change(next)
  }
  function remove() {
    if (part!=null) change({...plan,parts:plan.parts.filter((_,i)=>i!==part)})
    else if (pin!=null) change({...plan,pins:plan.pins.filter((_,i)=>i!==pin-m.fixed.length)})
  }
  function trim() {
    if (!check.solution) return
    const pins = new Set(check.solution.filter(p=>p.length===2).map(p=>p[1]))
    change({
      pins:plan.pins.filter((_,i)=>pins.has(i+m.fixed.length)),
      parts:plan.parts.filter((_,i)=>used(i)),
    })
  }
  async function save() {
    if (saving || !dirty() || !check.solution) return
    saving = true
    render('Lagrer brettet …')
    try {
      const updated = await store.save(token, record.rev, plan)
      leave(updated, store.online ? 'Lagret for alle. Brettet er klart til prøving.' : 'Lagret i denne nettleseren.')
    } catch (e) {
      saving = false
      render(e.status===401 ? 'Adminøkten er utløpt. Åpne Admin på nytt.' :
        e.status===409 ? 'Brettet er endret et annet sted. Lukk og åpne det igjen.' :
        e.status===422 ? 'Serveren fant ingen entydig løsning.' : 'Lagringen mislyktes. Prøv igjen.')
    }
  }
  function close() {
    if (saving) return
    if (dirty() && !confirmExit) {
      confirmExit = true
      return notice('Ulagrede endringer. Trykk × igjen for å forkaste dem.')
    }
    leave()
  }
  panel.setAttribute('data-editor','true')
  $('repairTitle').textContent = id==='kaare'?'Rediger PM1':'Rediger Selmar'
  if (round>=5) {
    const i=boardIndex(id,round)-5
    $('repairLevel').textContent='Nivå 6 · '+(1+i%18)+(i>=18?' speilvendt':'')
  }
  for (const key of ['driveTrim','driveSave','driveSolution']) $(key).hidden = false
  for (const key of ['driveEdit','driveDials','driveTest','mechanicFinish','driveHint']) $(key).hidden = true
  change(plan,true)
  return {move,drop,select,remove,save,close,trim,
    cancel:()=>render(),
    undo:()=>{if(history.length) change(history.pop(),true)},
    reset:()=>change(original),
    solve:()=>{clear(); preview=!preview; render()},
  }
}
