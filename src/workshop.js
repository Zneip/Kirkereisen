import { beltReach, runDrive, gearAt, detach, hasBelt, mountError, solutions } from './drivetrain.js'
import { driveEditor } from './drive-editor.js'
import { driveStore } from './drive-store.js'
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
  let editor, session
  let belts
  const rank = r => belts.length < 2 ? 1 : belts.indexOf(r)/(belts.length-1)
  const name = i => partName(m.parts[i],rank(m.parts[i]))
  function instructions() {
    if (m.paper && m.level===1 && !state.layout.length) return 'Dra et hjul til en aksling. Velg ei reim og trykk på to hjul.'
    if (m.paper) return 'Driv begge valsene i pilenes retning. Få nåla på grønt.'
    if (m.governor) return 'Følg pila på svinghjulet. Nåla skal stå på grønt.'
    if (state.layout.length) return 'Få svinghjulet til å følge pila. Det er deler til overs.'
    return 'Dra hjul til akslingene. Hold reima over ett hjul og dra videre.'
  }
  function clearChoice() {
    chosen=from=null
    hint=null
  }
  function draw(message) {
    if (drag) cancelDrag()
    result=runDrive(m,state.layout)
    jam=running && ['jam','lock','cross'].includes(result.status) && result.pins.some(i=>result.speed[i])
    const won=running && result.status==='ok'
    board.innerHTML=boardArt(m,state.layout,result,running,chosen,from,hint,jam)
    $('driveDials').innerHTML=dials(m,result,running,jam)
    tray.innerHTML=m.parts.map((r,i) =>
      `<button data-part="${i}" aria-label="${name(i)}" aria-pressed="${chosen===i}" class="${hint?.part===i?'tip':''}" ${mounted(i)?'disabled':''}>${partIcon(r,rank(r))}</button>`).join('')
    $('driveEdit').hidden=!session.admin || !session.record
    $('driveSolution').hidden=!session.admin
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
    if (editor) return editor.select(t)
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
  function pointer(x,y) {
    const box=board.getBoundingClientRect(), scale=Math.min(box.width/800,box.height/300)
    const px=400+(x-box.left-box.width/2)/scale, py=150+(y-box.top-box.height/2)/scale
    let pin, d=Math.max(34,23/scale)
    for (const [i,[cx,cy]] of m.points.entries()) {
      const gap=Math.hypot(px-cx,py-cy)
      if (gap<d) {pin=i;d=gap}
    }
    return {pin,px,py}
  }
  function stopWaiting(d) {
    if (!d.wait) return
    clearTimeout(d.wait.timer)
    d.wait.node?.removeAttribute('data-wait')
    d.wait=null
  }
  function cancelDrag() {
    if (!drag) return
    stopWaiting(drag)
    drag.hiddenBelt?.removeAttribute('visibility')
    if (drag.anchor!=null) $('beltGuide').setAttribute('visibility','hidden')
    if (drag.message!=null) $('mechanicHint').textContent=drag.message
    board.querySelector?.('[data-hover]')?.removeAttribute('data-hover')
    drag=null
    ghost.hidden=true
  }
  function tell(text) {
    const node=$('mechanicHint')
    if (node.textContent!==text) node.textContent=text
  }
  function freePulley(d,a) {
    return a!=null && gearAt(m,state.layout,a) &&
      (!hasBelt(state.layout,a) || d.original?.slice(1).includes(a))
  }
  function stretch(d,{pin:a,px,py}) {
    const [x,y]=m.points[d.anchor]
    const snap=freePulley(d,a) && a!==d.anchor
    const [u,v]=snap ? m.points[a] : [px,py]
    const distance=Math.hypot(u-x,v-y), max=beltReach(m,d.part)
    const length=Math.min(distance,max), short=distance>max
    const guide=$('beltGuide')
    guide.setAttribute('transform',`translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})`)
    guide.setAttribute('data-state',short?'short':snap?'ready':'pull')
    $('beltLoop').setAttribute('width',length+28)
    $('beltTip').setAttribute('cx',length)
    guide.setAttribute('visibility','visible')
    ghost.hidden=true
    tell(short ? messages.short : snap ? 'Slipp for å feste reima.' :
      a!=null && a!==d.anchor ? gearAt(m,state.layout,a) ? messages.pulley : 'Her mangler det et hjul.' :
      'Reima er festet. Dra videre til det andre hjulet.')
  }
  function pullBelt(d,point,x,y) {
    const a=point.pin
    if (d.anchor!=null) return stretch(d,point)
    // Allow small finger movements, but don't latch while passing a wheel.
    if (d.wait && d.wait.pin===a && Math.hypot(x-d.wait.x,y-d.wait.y)<8) return
    stopWaiting(d)
    if (!freePulley(d,a)) {
      tell(a==null ? 'Hold reima kort over første hjul, og dra videre.' :
        gearAt(m,state.layout,a) ? messages.pulley : 'Her mangler det et hjul.')
      return
    }
    const node=board.querySelector?.('[data-pin="'+a+'"]')
    node?.setAttribute('data-wait','')
    tell('Hold litt i ro for å feste reima.')
    const timer=setTimeout(()=>{
      if (drag!==d || !panel.open || d.wait?.timer!==timer) return
      stopWaiting(d)
      d.anchor=a
      cue('gearFit')
      stretch(d,point)
    },180)
    d.wait={timer,node,pin:a,x,y}
  }
  panel.onpointerdown=e=>{
    const t=target(e.target)
    if (!t || drag || e.button!==0 || !panel.open || session?.loading || (!editor && t.part!=null && mounted(t.part))) return
    e.preventDefault()
    panel.setPointerCapture(e.pointerId)
    if (editor) {
      drag={t,edit:true,id:e.pointerId,x:e.clientX,y:e.clientY,start:pointer(e.clientX,e.clientY)}
      return
    }
    const onWheel=m.parts[chosen]<0 && !mounted(chosen) && t.pin!=null && gearAt(m,state.layout,t.pin)
    const part=onWheel ? chosen : t.part ?? t.belt ?? wheel(t.pin)
    drag={t,part,id:e.pointerId,x:e.clientX,y:e.clientY}
    if (onWheel && freePulley(drag,t.pin)) drag.anchor=t.pin
    if (t.belt!=null) {
      // Move the nearer end, retaining the old installation until a valid drop.
      drag.original=mounted(part)
      const [,a,b]=drag.original, {px,py}=pointer(drag.x,drag.y)
      const gap=([x,y])=>Math.hypot(px-x,py-y)
      drag.anchor=gap(m.points[a])>gap(m.points[b]) ? a : b
    }
  }
  panel.onpointermove=e=>{
    if (!drag || e.pointerId!==drag.id) return
    if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return
    if (drag.edit) return editor.move(drag,pointer(e.clientX,e.clientY))
    if (drag.part==null) return
    if (!drag.moved) {
      drag.moved=true
      if (m.parts[drag.part]<0) {
        drag.message=$('mechanicHint').textContent
        if (drag.original) {
          drag.hiddenBelt=board.querySelector?.('[data-belt="'+drag.part+'"]')
          drag.hiddenBelt?.setAttribute('visibility','hidden')
        }
      }
      ghost.hidden=false
      ghost.innerHTML=partIcon(m.parts[drag.part],rank(m.parts[drag.part]))
    }
    ghost.style.left=e.clientX+'px'
    ghost.style.top=e.clientY+'px'
    const point=pointer(e.clientX,e.clientY), a=point.pin
    if (m.parts[drag.part]<0) pullBelt(drag,point,e.clientX,e.clientY)
    board.querySelector?.('[data-hover]')?.removeAttribute('data-hover')
    board.querySelector?.('[data-pin="'+a+'"]')?.setAttribute('data-hover','')
  }
  panel.onpointerup=e=>{
    if (!drag || e.pointerId!==drag.id) return
    const d=drag
    cancelDrag()
    if (d.edit) return editor.drop(d,pointer(e.clientX,e.clientY))
    if (!d.moved) return tap(d.t)
    const {pin:a,px,py}=pointer(e.clientX,e.clientY)
    if (d.anchor!=null && !d.original) {
      running=false
      clearChoice()
      chosen=d.part
      from=d.anchor
      if (a!=null && a!==from) return pin(a)
      const [x,y]=m.points[from]
      return draw(Math.hypot(px-x,py-y)>beltReach(m,chosen) ? messages.short : 'Velg det andre hjulet for reima.')
    }

    if (a==null) {
      const box=tray.getBoundingClientRect()
      if (mounted(d.part) && e.clientY>=box.top && e.clientY<=box.bottom) return takeOff(d.part)
      return draw('Slipp delen på en aksling eller trykk for å plassere den.')
    }
    running=false
    if (d.original) return a===d.anchor ? draw() : fit([d.part,d.anchor,a])
    if (m.parts[d.part]>0) return fit([d.part,a])
    select(d.part)
    pin(a)
  }
  panel.onpointercancel=panel.onlostpointercapture=e=>{
    if (drag && e.pointerId===drag.id) {
      cancelDrag()
      editor?.cancel()
    }
  }
  panel.onclick=e=>{
    const t=target(e.target)
    if (t && e.detail===0 && panel.open && !session?.loading) tap(t)
  }
  panel.onkeydown=e=>{
    const t=target(e.target)
    if (!session?.loading && t && (e.key==='Enter' || e.key===' ')) {
      e.preventDefault()
      if(!e.repeat) tap(t)
    }
  }
  panel.oncontextmenu=e=>e.preventDefault()
  $('driveTest').onclick=()=>{
    if (!panel.open || editor || session.loading) return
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
  $('driveRemove').onclick=()=>editor ? editor.remove() : takeOff(chosen)
  $('driveClear').onclick=()=>editor ? editor.reset() : commit([], 'Alle deler er i skuffen. Du kan angre.')
  $('driveUndo').onclick=()=>{if (editor) return editor.undo(); if (history.length) commit(history.pop(), 'Siste trekk angret.',true)}
  $('driveHint').onclick=()=>{
    if (!panel.open || editor || session.loading || state.misses<3) return
    running=false
    clearChoice()
    answer??=solutions(m,1)[0]
    if (!answer) return draw('Brettet må lastes inn på nytt.')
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
  $('driveSolution').onclick=()=>{
    if (!session?.admin || session.loading) return
    if (editor) return editor.solve()
    answer??=solutions(m,1)[0]
    if (!answer) return draw('Fant ingen løsning.')
    commit(answer.map(p=>p.slice()),'Løsningen er montert. Trykk på start eller angre.')
  }
  $('driveEdit').onclick=()=>{
    const s=session
    if (!s?.admin || !s.record || editor || !panel.open) return
    cancelDrag()
    running=false
    editor=driveEditor({$, id:s.job.id, round:m.round, store:s.store, record:s.record, token:s.admin.token,
      leave:(record,msg)=>{
        if (session!==s || !panel.open) return
        cancelDrag()
        if (record) delete s.row.drive
        prepare(s,record || s.record,msg)
      },
    })
  }
  $('driveTrim').onclick=()=>editor?.trim()
  $('driveSave').onclick=()=>editor?.save()
  panel.addEventListener('cancel',e=>{
    if (editor) { e.preventDefault(); editor.close() }
  })
  function close() {
    cancelDrag()
    running=false
    session=editor=null
    if (panel.open) panel.close()
  }
  $('repairClose').onclick=()=>editor ? editor.close() : close()
  panel.addEventListener('close',()=>{ if (!panel.open) {running=false;cancelDrag();session=editor=null} })
  $('mechanicFinish').onclick=()=>{
    if (!panel.open || !running || runDrive(m,state.layout).status!=='ok') return
    close()
    done()
  }
  function prepare(s,record,msg) {
    editor=null
    s.record=record
    s.loading=false
    panel.setAttribute('data-editor','false')
    panel.setAttribute('data-invalid','false')
    for (const k of ['driveTrim','driveSave']) $(k).hidden=true
    for (const k of ['driveClear','driveRemove','driveSolution','repairClose','driveTest']) $(k).disabled=false
    $('driveClear').textContent='Nullstill'
    $('driveRemove').textContent='Ta av'
    $('driveSolution').textContent='Vis løsning'
    $('driveDials').hidden=false
    m=openDrive(s.job.id,s.row,s.run,record?.plan)
    belts=[...new Set(m.parts.filter(r=>r<0))].sort((a,b)=>b-a)
    state=s.row.drive
    history=[]
    answer=record?.solution
    running=false
    clearChoice()
    panel.setAttribute('data-paper',String(m.paper))
    panel.setAttribute('data-trial',String(!!s.admin))
    $('repairTitle').textContent=m.paper?'Papirmaskin 1':'Selmars drivverk'
    $('repairLevel').textContent = s.admin ? 'Brett ' + (m.round + 1) : 'Nivå ' + m.level
    draw(msg)
  }
  function open(job, row, onSave, onDone, run, admin) {
    if (panel.open) return
    if (!panel.querySelector?.('style')) panel.insertAdjacentHTML?.('afterbegin',workshopStyle)
    cancelDrag()
    done=onDone
    save=onSave
    const store=driveStore(job.id, run ? run.level+1 : 0)
    const s=session={job,row,run,admin,store}
    const data=store.load()
    if (!store.online) prepare(s,data)
    else {
      prepare({...s, row:{}},null,'Henter brettet …')
      s.loading=true
      for (const k of ['driveTest','driveClear','driveSolution']) $(k).disabled=true
      data.then(record=>{
        if (session===s && panel.open) prepare(s,record)
      }).catch(()=>{
        if (session===s && panel.open) prepare(s,null,'Frakoblet. Viser lagret brett uten redigering.')
      })
    }
    panel.showModal()
  }
  open.close=close
  open.speed=()=>panel.open && running && !jam ? 0.63 + Math.min(1, Math.abs(result.speed[1])*0.43) : 0
  return open
}
