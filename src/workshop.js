import { runDrive, gearAt, detach, hasBelt, mountError, solutions } from './drivetrain.js'
import { openDrive } from './drive-state.js'
import { boardArt, partIcon, dials } from './workshop-art.js'
import { workshopStyle } from './workshop-style.js'

const messages = {
  gap: 'Kraften stopper underveis. Se etter det siste hjulet som går rundt.',
  jam: 'Hjulene kiler seg fast. Prøv et mindre hjul eller en annen aksling.',
  cross: 'Reimene krysser hverandre og låser seg. Flytt en av dem.',
  lock: 'To drivveier trekker mot hverandre. Bryt sløyfen.',
  reverse: 'Feil vei! Tannhjul snur retningen. Reimer beholder den.',
  fast: 'For fort! La et mindre hjul drive et større.',
  slow: 'For sakte! La et større hjul drive et mindre.',
  slip: 'Reima slurer. Bruk en kortere reim eller øk avstanden.',
  spare: 'Ta av hjul som ikke trengs for å drive maskinen.',
  loop: 'Du har en ekstra sløyfe. Fjern en forbindelse.',
  occupied: 'Akslingen er opptatt. Ta av hjulet eller velg en annen.',
  ends: 'Reima må ligge rundt to forskjellige hjul.',
  pulley: 'Det er bare plass til én reim på hvert hjul.',
  short: 'Reima er for kort til å nå frem.',
  unavailable: 'Velg en del fra skuffen.',
}
function partName(r,rank) {
  if (r>0) return ({30:'Lite',42:'Mellomstort',54:'Stort'})[r]+' tannhjul'
  return (rank===1?'Lang':rank===0?'Kort':rank<0.5?'Mellomkort':'Mellomlang')+' reim'
}
function same(m, p, q) {
  return m.parts[p[0]] === m.parts[q[0]] && p.length===q.length &&
    (p[1]===q[1] && p[2]===q[2] || p[1]===q[2] && p[2]===q[1])
}

export function workshop({ $, cue }) {
  const panel=$('repair'), board=$('workbench'), tray=$('parts'), ghost=$('driveGhost')
  let m, state, save, done, history, chosen, from, hint, answer, drag, running, result, jam
  const mounted = i => state.layout.find(p=>p[0]===i)
  const wheel = a => state.layout.find(p=>p.length===2 && p[1]===a)?.[0]
  let belts
  const rank = r => belts.length < 2 ? 1 : belts.indexOf(r)/(belts.length-1)
  const name = i => partName(m.parts[i],rank(m.parts[i]))
  function instructions() {
    if (m.paper && m.level===1 && !state.layout.length) return 'Dra et hjul til en aksling. Velg ei reim og trykk på to hjul.'
    if (m.paper) return 'Driv begge valsene i pilenes retning. Få nåla på grønt.'
    if (m.governor) return 'Følg pila på svinghjulet. Nåla skal stå på grønt.'
    if (state.layout.length) return 'Få svinghjulet til å følge pila. Det er deler til overs.'
    return 'Dra hjul til akslingene. Velg reima og trykk på to hjul.'
  }
  function clearChoice() {
    chosen=from=null
    hint=null
  }
  function draw(message) {
    result=runDrive(m,state.layout)
    jam=running && ['jam','lock','cross'].includes(result.status) && result.pins.some(i=>result.speed[i])
    const won=running && result.status==='ok'
    board.innerHTML=boardArt(m,state.layout,result,running,chosen,from,hint,jam)
    $('driveDials').innerHTML=dials(m,result,running,jam)
    tray.innerHTML=m.parts.map((r,i) =>
      `<button data-part="${i}" aria-label="${name(i)}" aria-pressed="${chosen===i}" class="${hint?.part===i?'tip':''}" ${mounted(i)?'disabled':''}>${partIcon(r,rank(r))}</button>`).join('')
    $('driveUndo').disabled=!history.length
    $('driveClear').disabled=!state.layout.length
    $('driveRemove').hidden=!mounted(chosen)
    $('driveHint').hidden=state.misses<3 || won
    $('driveTest').hidden=won
    $('driveTest').textContent=running?'Stopp motoren':'Start motoren'
    $('mechanicFinish').hidden=!won
    $('mechanicHint').textContent=message ?? (won ? m.paper ? 'Papiret går jevnt gjennom begge valsene!' : 'Svinghjulet går som det skal!' :
      running ? messages[result.status] : instructions())
  }
  function persist() {
    state.stamp=Math.max(state.stamp+1,Date.now())
    save()
  }
  function commit(layout, message, undo=false) {
    cancelDrag()
    if (!undo) {
      history.push(state.layout)
      if(history.length>60) history.shift()
    }
    state.layout=layout
    running=false
    clearChoice()
    persist()
    draw(message)
  }
  function takeOff(i) {
    if (!mounted(i)) return
    const next=detach(state.layout,i)
    cue('gearFit')
    commit(next, next.length<state.layout.length-1?'Hjul og reim lagt tilbake i skuffen.':'Delen ligger i skuffen igjen.')
  }
  function fit(p) {
    if (mounted(p[0]) && same(m,mounted(p[0]),p)) return draw()
    const layout=detach(state.layout,p[0])
    const error=mountError(m,layout,p)
    if (error) {
      cue('wood')
      return draw(messages[error])
    }
    cue(p.length===3?'beltFit':'gearFit')
    const loose=layout.length<state.layout.length-1
    commit([...layout,p],loose?'Reima er lagt tilbake i skuffen.':
      p.length===3?'Reima er på. Trykk på den for å ta den av.':'Trykk på et montert hjul for å flytte eller ta det av.')
  }
  function select(i) {
    running=false
    clearChoice()
    chosen=i
    draw(mounted(i) ? 'Velg en annen aksling eller trykk «Ta av».' :
      m.parts[i]>0 ? name(i)+' · Velg en ledig aksling.' : name(i)+' · Trykk på to hjul eller dra fra hjul til hjul.')
  }
  function pin(a) {
    running=false
    if (chosen!=null && m.parts[chosen]<0 && !mounted(chosen)) {
      if (!gearAt(m,state.layout,a)) return draw('Sett et tannhjul på akslingen først.')
      if (hasBelt(state.layout,a)) return draw(messages.pulley)
      if (from===a) {
        from=null
        return draw('Velg det første hjulet for reima.')
      }
      if (from==null) {
        from=a
        return draw('Velg det andre hjulet for reima.')
      }
      return fit([chosen,from,a])
    }
    const part=wheel(a)
    if (chosen!=null && m.parts[chosen]>0 && !gearAt(m,state.layout,a)) return fit([chosen,a])
    if (part!=null) {
      if (part===chosen) return takeOff(part)
      return select(part)
    }
    if (a<m.fixed.length) return draw(a===0?'Motoren driver hjulene. Reimer går samme vei.':
      'Pila viser hvilken vei hjulet skal gå. Hjul i inngrep snur retningen.')
    draw('Velg et tannhjul i skuffen først.')
  }
  function tap(t) {
    if (t.part!=null) {
      if (chosen!==t.part) return select(t.part)
      clearChoice()
      draw()
    } else if (t.belt!=null) {
      if (chosen===t.belt) return takeOff(t.belt)
      select(t.belt)
    } else if (t.pin!=null) pin(t.pin)
  }
  function target(el) {
    const node=el?.closest?.('[data-part],[data-belt],[data-pin]')
    if (!node) return null
    for (const key of ['part','pin','belt']) if (node.dataset[key]!=null) return {[key]:Number(node.dataset[key])}
  }
  function nearest(x,y) {
    const box=board.getBoundingClientRect(), scale=Math.min(box.width/800,box.height/300)
    let best, d=Math.max(34*scale,23)
    for (const [i,[cx,cy]] of m.points.entries()) {
      const gap=Math.hypot(x-box.left-box.width/2-(cx-400)*scale,y-box.top-box.height/2-(cy-150)*scale)
      if (gap<d) {best=i;d=gap}
    }
    return best
  }
  function cancelDrag() {
    board.querySelector?.('[data-hover]')?.removeAttribute('data-hover')
    drag=null
    ghost.hidden=true
  }
  panel.onpointerdown=e=>{
    const t=target(e.target)
    if (!t || drag || e.button!==0 || !panel.open || (t.part!=null && mounted(t.part))) return
    e.preventDefault()
    panel.setPointerCapture(e.pointerId)
    const belt=m.parts[chosen]<0 && !mounted(chosen) && t.pin!=null && gearAt(m,state.layout,t.pin)
    const part=belt ? chosen : t.part ?? t.belt ?? wheel(t.pin)
    drag={t,part,belt,id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  panel.onpointermove=e=>{
    if (!drag || e.pointerId!==drag.id || drag.part==null) return
    if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return
    if (!drag.moved) {
      drag.moved=true
      ghost.hidden=false
      ghost.innerHTML=partIcon(m.parts[drag.part],rank(m.parts[drag.part]))
    }
    ghost.style.left=e.clientX+'px'
    ghost.style.top=e.clientY+'px'
    const a=nearest(e.clientX,e.clientY)
    board.querySelector?.('[data-hover]')?.removeAttribute('data-hover')
    board.querySelector?.('[data-pin="'+a+'"]')?.setAttribute('data-hover','')
  }
  panel.onpointerup=e=>{
    if (!drag || e.pointerId!==drag.id) return
    const d=drag
    cancelDrag()
    if (!d.moved) return tap(d.t)
    const a=nearest(e.clientX,e.clientY)
    if (a==null) {
      const box=tray.getBoundingClientRect()
      if (mounted(d.part) && e.clientY>=box.top && e.clientY<=box.bottom) return takeOff(d.part)
      return draw('Slipp delen på en aksling eller trykk for å plassere den.')
    }
    running=false
    if (d.belt) {
      from=d.t.pin
      return pin(a)
    }
    if (d.t.belt!=null && mounted(d.part)) {
      const [,u,v]=mounted(d.part)
      const [x,y]=m.points[a], [x1,y1]=m.points[u], [x2,y2]=m.points[v]
      const other=Math.hypot(x-x1,y-y1)<Math.hypot(x-x2,y-y2)?v:u
      return fit([d.part,other,a])
    }
    if (m.parts[d.part]>0) return fit([d.part,a])
    select(d.part)
    pin(a)
  }
  panel.onpointercancel=panel.onlostpointercapture=e=>{
    if (e.pointerId===drag?.id) cancelDrag()
  }
  panel.onclick=e=>{
    const t=target(e.target)
    if (t && e.detail===0 && panel.open) tap(t)
  }
  panel.onkeydown=e=>{
    const t=target(e.target)
    if (t && (e.key==='Enter' || e.key===' ')) {
      e.preventDefault()
      if(!e.repeat) tap(t)
    }
  }
  panel.oncontextmenu=e=>e.preventDefault()
  $('driveTest').onclick=()=>{
    if (!panel.open) return
    clearChoice()
    running=!running
    draw()
    if (!running) return
    if (result.status==='ok') cue('milestone')
    else {
      cue(jam?'driveJam':'gearFit')
      state.misses=Math.min(3,state.misses+1)
      $('driveHint').hidden=state.misses<3
      persist()
    }
  }
  $('driveRemove').onclick=()=>takeOff(chosen)
  $('driveClear').onclick=()=>commit([], 'Alle deler er i skuffen. Du kan angre.')
  $('driveUndo').onclick=()=>{if (history.length) commit(history.pop(), 'Siste trekk angret.',true)}
  $('driveHint').onclick=()=>{
    if (!panel.open || state.misses<3) return
    running=false
    clearChoice()
    answer??=solutions(m,1)[0]
    const extra=state.layout.find(p=>!answer.some(q=>same(m,p,q)))
    if (extra) {
      chosen=extra[0]
      return draw('Ta av den markerte delen og prøv en annen plassering.')
    }
    const next=answer.find(p=>p.length===2 && !state.layout.some(q=>same(m,p,q))) ??
      answer.find(p=>!state.layout.some(q=>same(m,p,q)))
    if (!next) return draw('Prøv å starte motoren nå.')
    const part=m.parts.findIndex((v,i)=>v===m.parts[next[0]] && !mounted(i))
    hint={part,pins:next.slice(1)}
    chosen=part
    draw(next.length===2 ? 'Sett det markerte hjulet på den lysende akslingen.' : 'Legg den markerte reima rundt de to lysende hjulene.')
  }
  function close() {
    cancelDrag()
    running=false
    if (panel.open) panel.close()
  }
  $('repairClose').onclick=close
  panel.addEventListener('close',()=>{ if (!panel.open) {running=false;cancelDrag()} })
  $('mechanicFinish').onclick=()=>{
    if (!panel.open || !running || runDrive(m,state.layout).status!=='ok') return
    close()
    done()
  }
  function open(job, row, onSave, onDone, run) {
    if (panel.open) return
    if (!panel.querySelector?.('style')) panel.insertAdjacentHTML?.('afterbegin',workshopStyle)
    m=openDrive(job.id,row,run)
    belts=[...new Set(m.parts.filter(r=>r<0))].sort((a,b)=>b-a)
    state=row.drive
    history=[]
    answer=null
    running=false
    clearChoice()
    cancelDrag()
    done=onDone
    save=onSave
    panel.setAttribute('data-paper',String(m.paper))
    $('repairTitle').textContent=m.paper?'Papirmaskin 1':'Selmars drivverk'
    $('repairLevel').textContent='Nivå '+m.level
    draw()
    panel.showModal()
  }
  open.close=close
  open.speed=()=>panel.open && running && !jam ? 0.63 + Math.min(1, Math.abs(result.speed[1])*0.43) : 0
  return open
}
