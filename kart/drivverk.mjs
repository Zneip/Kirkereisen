// node kart/drivverk.mjs — generate a small, exhaustively verified catalogue.
// No solutions or part-to-socket mapping are shipped with the boards.
import { writeFileSync } from 'node:fs'
import { solutions, runDrive, span } from '../src/drivetrain.js'
let seed = 726519
const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
const pick = values => values[Math.floor(random() * values.length)]
function shuffle(items) {
  const mixed = []
  for (const item of items) mixed.splice(Math.floor(random() * (mixed.length + 1)),0,item)
  return mixed
}
const sizes = [30,42,54]
const angle = () => pick([-1,1]) * (0.11 + random() * 1.18)
function step([x,y],d,a) {
  return [Math.round(x + d * Math.cos(a)), Math.round(y + d * Math.sin(a))]
}
const distance = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1])
function build(paper, level) {
  const shafts = [5,7,8,10,11,12][level], count = [4,6,7,9,10,11][level]
  const branch = paper && level >= 2
  const motor = [pick([82,94,108]), pick([84,120,155,187,214])]
  const x = paper ? 650 : 692
  const exit = [x, paper ? branch ? 78 : 108 : pick([92,150,208])]
  const fixed = paper ? [pick(sizes),42,42] : [pick(sizes),pick([42,54])]
  const points = paper ? [motor,exit,[x,300-exit[1]]] : [motor,exit]
  const m = { points, fixed, targets: paper ? [1,-1] : [1], governor: paper || level >= 3, parts: [] }
  const end = branch ? [x-84,78] : exit
  const gears = Array.from({length:level + (paper ? 1 : 2) - Number(branch)}, () => pick(sizes))
  const radii = [fixed[0], ...gears, fixed[1]]
  const last = radii.length-1
  const links = Array.from({length:last},(_,i) => i)
  const anchor = pick(links.filter(i => !branch || i !== last-1))
  const others = links.filter(i => Math.abs(anchor-i) > 1 && (!branch || i !== last-1))
  const second = level > 0 && others.length && (level > 2 || !branch) ? pick(others) : -1
  const route = [motor]
  route[last] = end
  const lengths = radii.map((r,i) => i === second ? pick([148,178,206,236,265]) : r + radii[i+1])
  for (let i=0;i<anchor;i++) route[i+1] = step(route[i],lengths[i],angle())
  for (let i=last-1;i>anchor;i--) route[i] = step(route[i+1],lengths[i],Math.PI+angle())
  const reach = Math.round(distance(route[anchor], route[anchor+1]))
  if (reach < 122 || reach > (level ? 385 : 480) || route[anchor][0] > route[anchor+1][0]) return
  if (branch) points.push(end)
  points.push(...route.slice(1,last))
  if (points.some(([x,y]) => x<62 || x>710 || y<60 || y>240)) return
  const mounted = [...fixed,...(branch?[42]:[]),...gears]
  for (let i=0;i<points.length;i++) for (let j=0;j<i;j++)
    if (span(m,i,j)<Math.max(75,mounted[i]+mounted[j]-2)) return
  // Keep working belts clear of intervening hubs.
  for (const i of [anchor,second]) if (i>=0) {
    const [x,y] = route[i], [u,v] = route[i+1]
    for (const p of points) {
      if (p===route[i] || p===route[i+1]) continue
      const t = ((p[0]-x)*(u-x)+(p[1]-y)*(v-y))/((u-x)**2+(v-y)**2)
      if (t>0 && t<1 && distance(p,[x+t*(u-x),y+t*(v-y)]) < 50) return
    }
  }
  const parts = [...gears,-reach]
  if (second >= 0) parts.push(-lengths[second])
  if (branch) parts.push(42,-Math.round(distance(end,points[2])))
  if (parts.some(v=>v < 0 && parts.some(w => w < 0 && v !== w && Math.abs(v-w)<30))) return
  while (parts.length < count) {
    const belt = -pick([130,183,236,301,355])
    parts.push(level && random()<0.34 && parts.every(r=>Math.abs(r-belt)>33) ? belt : pick(sizes))
  }
  if (new Set(parts.filter(n=>n>0)).size < (level>1?3:2)) return
  while (points.length < shafts) {
    let p
    for (let n=0;n<80;n++) {
      const i=Math.floor(random()*points.length)
      const q=step(points[i],(mounted[i] || pick(sizes))+pick(sizes),random()*Math.PI*2)
      if (q[1]<53 || q[1]>247 || q[0]<130 || q[0]>x-36 || points.some(r=>distance(q,r)<78)) continue
      p=q
      break
    }
    if (!p) return
    points.push(p)
  }
  m.parts = shuffle(parts)
  const path = route.map(p=>points.indexOf(p))
  const layout = []
  for (const [i,r] of mounted.entries()) if (i>=fixed.length)
    layout.push([m.parts.findIndex((s,k)=>s===r && !layout.some(([v])=>v===k)),i])
  function belt(a,b) {
    const i=m.parts.findIndex((s,k)=>s===-Math.round(span(m,a,b)) && !layout.some(([v])=>v===k))
    layout.push([i,a,b])
  }
  belt(path[anchor],path[anchor+1])
  if (second>=0) belt(path[second],path[second+1])
  if (branch) belt(3,2)
  const result=runDrive(m,layout)
  if (!['ok','fast','slow','reverse'].includes(result.status)) return
  m.targets = m.targets.map((_,i) => result.speed[i+1])
  if (m.targets.some(s=>!s || Math.abs(s)>2.2 || Math.abs(s)<0.47)) return
  const outcomes = new Set()
  const good=solutions(m,2,outcomes)
  if (good.length!==1 || good[0].length !== layout.length) return
  const extra = Number(outcomes.has('reverse')) + Number(outcomes.has('slow')||outcomes.has('fast'))
  return {m, extra, outcomes}
}
const data = {}
for (const id of ['selmar','kaare']) {
  const rows = data[id] = []
  for (let level=0;level<6;level++) {
    const wanted=level===5 ? 18 : 1
    let attempts=0, scores=[]
    for (let n=0;n<wanted;n++) {
      let best
      const tries=level===0?1:level===5?10:35
      for (let success=0;success<tries && attempts<(n+1)*180000;) {
        attempts++
        const proposal=build(id==='kaare',level)
        if (!proposal) continue
        success++
        if (!best || proposal.extra>best.extra) best=proposal
        if (best.extra===(level>=3 ? 2 : 1)) break
      }
      if (!best) throw Error(id+' '+level+' '+attempts)
      const {points,fixed,parts,targets}=best.m
      scores.push([...best.outcomes].join('/'))
      rows.push([points.slice(0,fixed.length).concat(shuffle(points.slice(fixed.length))),fixed,parts,targets])
    }
    console.log(id,level+1,attempts,scores.join(' '))
  }
}
const lines = Object.entries(data).map(([id,boards]) => '  '+id+': [\n'+boards.map(row=>'    '+JSON.stringify(row)+',').join('\n')+'\n  ],')
writeFileSync('src/drive-boards.js','// Generated by kart/drivverk.mjs. Points, fixed radii, tray and output speeds.\nexport const boards = {\n'+lines.join('\n')+'\n}\n')
