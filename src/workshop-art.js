import { span, beltTolerance } from './drivetrain.js'

const tau = Math.PI*2
const teeth = r => r/3
const metal = r => ({30:'#8bc9c4',42:'#e49360',54:'#ffc35e'}[r] || '#99b3b6')
const ring = (r,fill,stroke='#0a262c',w=2) => `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const at = ([x,y],s) => `<g transform="translate(${x} ${y})">${s}</g>`
const label = (x,y,text,size=16,fill='#fff6cb') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" fill="${fill}" text-anchor="middle">${text}</text>`
const bolt = ring(6,'#415351','#102127')+'<path stroke="#b2b7a1" stroke-width="2" d="M-3 2L3 -2"/>'
const gold = '#ffda72'
const gearCache = new Map()
function gear(r, fixed=false) {
  const key = fixed ? -r : r
  if (gearCache.has(key)) return gearCache.get(key)
  const n = teeth(r), pts = [], color = fixed ? '#b5c8c8' : metal(r)
  for (let i=0;i<n;i++) for (const [a,b] of [[-.5,-4],[-.32,-4],[-.17,4],[.17,4],[.32,-4]]) {
    const t = (i+a)*tau/n
    pts.push([(r+b)*Math.cos(t),(r+b)*Math.sin(t)].map(x=>x.toFixed(1)).join(','))
  }
  const edge = `<polygon points="${pts.join(' ')}" stroke-linejoin="round" stroke-width="1.6"/>`
  let s = `<g transform="translate(0 4)" fill="#12252c" stroke="#071e27">${edge}</g>
    <g fill="${color}" stroke="#132d35">${edge}</g>`
  s+=ring(r-7,'#0002','#fff8',2)+ring(r-10,'#304448','#193136',1.8)
  if (r>=40) for (let a=0;a<360;a+=60)
    s+=`<g transform="rotate(${a})"><path d="M13 -5L${r-9} -7V7L13 5Z" fill="${color}"/><circle cx="${r-15}" r="2.5" fill="#263639"/></g>`
  s+=ring(18,color)+ring(13,'#2e4446','#102326')+ring(9,'#839793','#e7e3c8')
  s+=`<path d="M-5 0L-2 -5H3L6 0L3 5H-2Z" fill="#142e31"/><circle cx="${r-6}" r="3.5" fill="#fff4b9" stroke="#29494e"/>`
  gearCache.set(key,s)
  return s
}

export function partIcon(r, rank) {
  const dx = 8 + 29*rank
  return `<svg viewBox="-63 -63 126 126" aria-hidden="true">${r>0 ? gear(r) :
    `<g transform="rotate(-24)"><rect x="${-dx-17}" y="-19" width="${2*dx+34}" height="38" rx="19" fill="none" stroke="#192c34" stroke-width="14"/><rect x="${-dx-17}" y="-19" width="${2*dx+34}" height="38" rx="19" fill="none" stroke="#b96630" stroke-width="5" stroke-dasharray="8 3"/></g>`}</svg>`
}

const turning = (drawing, rpm, start=0) => `<g transform="rotate(${start})">${drawing}${rpm ?
  `<animateTransform attributeName="transform" type="rotate" from="${start}" to="${start+360*Math.sign(rpm)}" dur="${3/Math.abs(rpm)}s" repeatCount="indefinite"/>`:''}</g>`
const arrow = sign => `<g transform="scale(${Math.sign(sign)} 1)">
  <path d="M-23 -14A27 27 0 0 1 22 -15" stroke="#12262c" stroke-width="11" fill="none"/>
  <path d="M-23 -14A27 27 0 0 1 22 -15" stroke="${gold}" stroke-width="5.5" fill="none"/>
  <path d="M29 -4L9 -12L28 -23Z" fill="${gold}" stroke="#132d35" stroke-width="2"/></g>`

// Opposing tooth tips must meet a gap. A belt transmits speed through a
// pulley, so the gear on its other end can start at any phase.
function phases(m, drive) {
  const result = []
  function visit(i, phase) {
    result[i] = phase
    for (const [j, ratio] of drive.links[i]) if (ratio < 0 && result[j] == null) {
      const [x,y] = m.points[i], [a,b] = m.points[j]
      const dir = Math.atan2(b-y,a-x)*360/tau
      visit(j, dir + 180 - 180/teeth(drive.radii[j]) + ratio*(phase-dir))
    }
  }
  for (const i of drive.radii.keys()) if (result[i] == null) visit(i,0)
  return result
}

function foundation(m, running, speed) {
  const base = m.paper ? '#203d50' : '#183e36'
  let s = `<defs>
    <linearGradient id="machLight" x2="0" y2="1"><stop stop-color="#ffffff12"/><stop offset=".5" stop-color="#ffffff00"/><stop offset="1" stop-color="#041d2877"/></linearGradient>
    <pattern id="machDots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.4" fill="#9ac3ae38"/></pattern>
    <pattern id="hazard" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(36)"><rect width="10" height="20" fill="#e6ac42"/></pattern>
    </defs>
    <rect x="-210" y="-100" width="1220" height="500" fill="${base}"/>
    <rect x="-210" y="-100" width="1220" height="500" fill="url(#machDots)"/>
    <rect x="6" y="6" width="788" height="288" fill="url(#machLight)" rx="17" stroke="#03192288" stroke-width="3"/>
    <rect x="9" y="9" width="782" height="282" fill="none" rx="15" stroke="#ffffff30" stroke-width="2"/>`
  for (const x of [22,778]) for (const y of [22,278]) s+=at([x,y],bolt)
  const [x,y] = m.points[0], top = y<150
  const tone = m.paper?'#90acb7':'#ad683b'
  s+=`<path d="M0 ${y-12}H${x}M0 ${y+12}H${x}" stroke="#0a2225" stroke-width="13"/>
    <path d="M0 ${y-14}H${x}M0 ${y+10}H${x}" stroke="${tone}" stroke-width="7"/>`
  if (m.paper) {
    s+=`<rect x="705" y="23" width="65" height="254" rx="6" fill="#152a35" stroke="#628590" stroke-width="3"/>
      <rect x="711" y="29" width="53" height="12" fill="url(#hazard)"/>
      <rect x="711" y="259" width="53" height="12" fill="url(#hazard)"/>
      <path d="M718 50H757V248H718Z" fill="#f6eee0"/>
      <path d="M737 49V251" stroke="#a7b3b2" stroke-width="30" stroke-dasharray="2 10">
      ${running?'<animate attributeName="stroke-dashoffset" from="0" to="-48" dur="1s" repeatCount="indefinite"/>':''}</path>`
    for (const [i,[a,b]] of m.points.slice(1,3).entries()) {
      s+=`<path d="M${a} ${b}H738" stroke="#0f2731" stroke-width="29"/><path d="M${a} ${b}H738" stroke="#688894" stroke-width="19"/>`
      s+=at([737,b],turning(ring(26,'#788d96')+ring(20,'#253a47','#aec2c5',3)+
        '<path d="M-16 0H16M0 16V-16" stroke="#bdc9c5" stroke-width="6"/>'+bolt, speed[i+1]))
    }
  } else {
    const [a,b] = m.points[1]
    const pipe = top ? 224 : 73
    s+=`<path d="M-3 ${pipe}H52Q65 ${pipe} 65 ${pipe+(top?-17:17)}V${y}" stroke="#0b2121" stroke-width="23" fill="none"/>
      <path d="M-3 ${pipe}H52Q65 ${pipe} 65 ${pipe+(top?-17:17)}V${y}" stroke="#be7942" stroke-width="16" fill="none"/>
      <path d="M-3 ${pipe-3}H52" stroke="#ffd98c" stroke-width="3"/>
      <rect x="20" y="${pipe-14}" width="13" height="28" rx="2" fill="#ecb66e" stroke="#31281c" stroke-width="3"/>`
    let wheel = ring(78,'#0c2729','#0d2726',5)+ring(72,'#142e2c','#ad7043',8)
    for (let k=0;k<6;k++) wheel+=`<path transform="rotate(${60*k})" d="M18 0H71" stroke="#c28451" stroke-width="10"/>`
    wheel+=ring(75,'none','#f9c974',2)+at([71,0],bolt)
    s+=at([a,b],turning(wheel,speed[1]))
    for(let i=0;i<32;i++) s+=`<circle cx="${21+i*23}" cy="${i%2?285:15}" r="${i%5+2}" fill="#bd713e" opacity=".23"/>`
  }
  s+=at([x,y],ring(m.fixed[0]+13, tone,'#091e23',4)+ring(m.fixed[0]+9,'#102323','#dfb379',2))
  return s
}

function plates(m) {
  const plate = (x,y,w,text) => at([x,y],
    `<rect x="${-w/2}" y="-12" width="${w}" height="24" rx="6" fill="#10272c" stroke="#fff4"/>`+label(0,6,text))
  return '<g pointer-events="none">'+plate(75,m.points[0][1]<150?273:27,80,'MOTOR')+
    (m.paper ? plate(657,21,85,'VALSER') : plate(705,m.points[1][1]<150?273:27,116,'SVINGHJUL'))+'</g>'
}

// The drag preview shares the board's coordinate system, including letterboxing.
const beltGuide = `<g id="beltGuide" pointer-events="none" aria-hidden="true" visibility="hidden">
  <circle r="25" fill="#0d2c2b55" stroke="#ffdf83" stroke-width="3"/>
  <rect id="beltLoop" x="-14" y="-14" width="28" height="28" rx="14" fill="none"/>
  <use href="#beltLoop" stroke="currentColor" stroke-width="7" stroke-dasharray="8 5"/>
  <circle id="beltTip" r="7" fill="currentColor" stroke="#10272c" stroke-width="2"/>
</g>`

export function boardArt(m, layout, drive, running, selected, from, hint, jam, editing=false) {
  const phase=phases(m,drive), speed=running && !jam ? drive.speed : []
  const faults=running ? drive.pins : []
  let base=foundation(m,drive.status==='ok' && running,speed), wheels='', belts='', handles='', fx=''
  for (const [a,xy] of m.points.entries()) {
    const p=layout.find(p=>p.length===2 && p[1]===a), r=drive.radii[a]
    const focus = (p && p[0]===selected) || a===from || hint?.pins.includes(a)
    const bad = faults.includes(a)
    const light=focus ? '#ffec84' : bad ? '#ff784e' : speed[a] ? '#69eeb0' : null
    if (r) wheels+=at(xy,turning(gear(r,!p),speed[a],phase[a]))
    const axle = r ? '' : ring(19,'#081f24','#122b2e',3)+ring(15,'#677d79','#a4b7a8')+
      ring(11,'#243c40','#172c31')+ring(7,'#c2c9b3','#e9e1c7')+'<path d="M-3 -3L3 3" stroke="#253c40" stroke-width="3"/>'
    if (!editing && !r) wheels+=at(xy,axle)
    if (light) fx+=at(xy,ring(r ? (focus? r-4:15):22,'none',light,4))
    if (a<m.fixed.length) fx+=at(xy,arrow(a?m.targets[a-1]:1))
    if (jam && bad) fx+=at(xy,`<g stroke="#ffbd37" stroke-width="4" stroke-linecap="round">
      ${Array.from({length:10},(_,i)=>`<path d="M${r+4} 0h${i%2?9:17}" transform="rotate(${i*36})"/>`).join('')}
      <animateTransform attributeName="transform" type="scale" from=".55" to="1.35" dur=".26s" repeatCount="3"/>
      <animate attributeName="opacity" from="1" to="0" dur=".26s" repeatCount="3" fill="freeze"/></g>`)
    const name = a===0?'Motor':a<m.fixed.length ? (m.paper?'Valse '+a:'Svinghjul') : (p?'Hjul':'Ledig aksling')+' '+a
    handles+=`<g transform="translate(${xy})" data-pin="${a}" role="button" tabindex="0" aria-label="${name}">${editing ? axle : ''}${ring(34,'transparent','transparent')}</g>`
  }
  for (const [i,a,b] of layout) if (b!=null) {
    const d=span(m,a,b), [x,y]=m.points[a], [u,v]=m.points[b]
    const slack=Math.max(0,-m.parts[i]-d-beltTolerance), dip=slack?Math.min(52,slack+15):0
    const path=`M0 -14Q${d/2} ${-14+dip/2} ${d} -14a14 14 0 0 1 0 28Q${d/2} ${14+dip} 0 14a14 14 0 0 1 0 -28Z`
    const color=selected===i ? gold : slack && running ? '#fc7645':'#c18145'
    belts+=`<g transform="translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*360/tau})" fill="none" data-belt="${i}" tabindex="0" role="button" aria-label="Montert reim">
      <path d="${path}" stroke="#0b171d" stroke-width="12"/>
      <path d="${path}" stroke="${color}" stroke-width="6" stroke-dasharray="8 5">
      ${speed[a]||speed[b] ? `<animate attributeName="stroke-dashoffset" to="${Math.sign(speed[a]||speed[b])*-52}" dur="${(slack?.32:1.77)/Math.abs(speed[a]||speed[b])}s" repeatCount="indefinite"/>`:''}</path>
      <path d="${path}" stroke="transparent" stroke-width="32" cursor="pointer"/></g>`
  }
  return `<svg viewBox="0 0 800 300" aria-label="Drivverk"><g class="${jam?'jolt':''}">${base}${wheels}${belts}${fx}${plates(m)}${handles}</g>${beltGuide}</svg>`
}

export function dials(m, drive, running, jam) {
  const ok = running && drive.status==='ok'
  const flag = ok ? 2 : !running || ['gap','slip','spare'].includes(drive.status) ? 1 : 0
  const output = ['fast','slow','gap','reverse'].includes(drive.status) ? drive.pins[0] : 1
  const speed = Math.abs(drive.speed[output] / m.targets[output-1])
  const angle = !running || !speed || jam ? -65 : !m.governor ? 0 : Math.min(65, Math.max(-52,(speed-1)*85))
  const marks = []
  for (let i=0;i<=12;i++) marks.push(`<path d="M0 -52V${i%3===0?-40:-46}" transform="rotate(${i*10-60})" stroke="#465452" stroke-width="2"/>`)
  const text = !running ? 'Klar til test' : ok ? 'I drift' : jam ? 'Låst' : drive.status==='reverse' ? 'Feil vei' :
    drive.status==='fast' ? 'For fort' : drive.status==='slow' ? 'For sakte' : drive.status==='slip' ? 'Slurer' : 'Sjekk drift'
  return `<svg viewBox="0 0 160 158" aria-hidden="true"><rect x="3" y="3" width="154" height="94" rx="15" fill="#0b242c" stroke="#728d8c" stroke-width="3"/>
    <rect x="10" y="10" width="140" height="80" rx="10" fill="#f3e3bd"/>
    <g transform="translate(80 75)"><path d="M-14 -55Q0 -60 14 -55" stroke="#329862" stroke-width="9" fill="none"/>
    ${marks.join('')}<path transform="rotate(${angle})" d="M-4 2L0 -56L4 2Z" fill="#b73926"/>${bolt}</g>
    ${label(33,79,'−',19,'#344850')}${label(128,79,'+',17,'#344850')}
    ${['#ff5b48','#ffd45d','#74f6a3'].map((color,i)=>at([43+37*i,116],ring(13,flag===i?color:'#0b2630','#10232b',3)+ring(8,'none',color,1))).join('')}
    ${label(80,152,text,19)}</svg>`
}
