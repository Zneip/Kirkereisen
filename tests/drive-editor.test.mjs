import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../cloud/worker.mjs'
import { gameUrl, serviceUrl } from '../src/game-origins.js'
import { originalPlan, inspectPlan, mechanism, boardIndex } from '../src/drive-plans.js'
import { driveStore } from '../src/drive-store.js'
import { openDrive, readDrive } from '../src/drive-state.js'
import { runDrive } from '../src/drivetrain.js'
import { workshop } from '../src/workshop.js'

const origin = new URL(gameUrl).origin
async function server() {
  const files = new Map()
  const allow = {limit:()=>({success:true})}
  const env = {
    ADMIN_PIN:'123456', ADMIN_SIGNING_KEY:'test', ADMIN_ATTEMPTS:allow, REQUESTS:allow,
    SAVES:{
      async get(key) {
        const v=files.get(key)
        return v && {httpEtag:v.tag,json:async()=>JSON.parse(v.data)}
      },
      async put(key,data,{onlyIf}) {
        const current=files.get(key)
        if (current ? current.tag!==onlyIf.get('If-Match') : onlyIf.get('If-None-Match')!=='*') return null
        files.set(key,{tag:crypto.randomUUID(),data})
        return true
      },
    },
  }
  async function send(url,opts) {
    const res=await worker.fetch(new Request(url,{...opts,headers:{...opts.headers,Origin:origin}}),env)
    if (!res.ok) throw Object.assign(Error(),{status:res.status})
    return res.json()
  }
  const post=(path,body)=>send(serviceUrl+path,{method:'POST',body:JSON.stringify(body)})
  const {token}=await post('/admin',{op:'login',pin:env.ADMIN_PIN})
  return {send,post,files,token}
}
function trim(id,round) {
  const source=originalPlan(id,round)
  const {solution}=inspectPlan(id,round,source)
  assert.ok(solution)
  return {
    pins:source.pins.filter(([index])=>solution.some(p=>p.length===2 && p[1]===index)),
    parts:source.parts.filter(i=>solution.some(p=>p[0]===i)),
  }
}

test('Bare innlogget Admin lagrer spillbare brett, med versjonskontroll og separat fasit', async()=>{
  const {send,post,files,token}=await server()
  const store=driveStore('selmar',0,send,origin)
  assert.deepEqual(await store.load(),{rev:null,plan:null})
  const plan=trim('selmar',0)
  await assert.rejects(store.save(crypto.randomUUID(),null,plan),{status:401})
  await assert.rejects(store.save(token,null,{...plan,parts:[]}),{status:422})
  await assert.rejects(store.save(token,null,{...plan,pins:[[2,0,19]]}),{status:422})
  await assert.rejects(store.save(token,null,{...plan,parts:[0,0,5]}),{status:422})
  await assert.rejects(post('/drives',{id:'selmar',index:41}),{status:400})
  await assert.rejects(post('/drives',{id:'other',index:1}),{status:400})
  await post('/drives',{id:'selmar',index:0,op:'saveDrive',token,plan})
  assert.equal(files.size,1)
  const attempts=await Promise.allSettled([store.save(token,null,plan),store.save(token,null,plan)])
  assert.equal(attempts.filter(p=>p.status==='fulfilled').length,1)
  assert.equal(attempts.find(p=>p.status==='rejected').reason.status,409)
  const record=await store.load()
  assert.deepEqual(record.plan,plan)
  assert.equal((await post('/drives',{id:'selmar',index:0})).solution,undefined)
  const stored=JSON.parse(files.get('workshop/v1/selmar/0').data)
  assert.deepEqual(record,stored)
  assert.equal(runDrive(mechanism('selmar',0,plan),stored.solution).status,'ok')
  const changed=await store.save(token,record.rev,originalPlan('selmar',0))
  assert.notEqual(record.rev,changed.rev)
  await assert.rejects(store.save(token,record.rev,plan),{status:409})
  assert.deepEqual((await store.load()).plan,originalPlan('selmar',0))
})

test('Alle 82 brett kan forenkles og åpnes på en annen enhet, også i neste syklus',async()=>{
  const {send,token,files}=await server()
  for(const id of ['selmar','kaare']) for(let i=0;i<41;i++) {
    const store=driveStore(id,i,send,origin)
    assert.equal((await store.load()).rev,null)
    const plan=trim(id,i)
    const saved=await store.save(token,null,plan)
    const round=i<5?i:i+36
    assert.equal(boardIndex(id,round),i)
    const read=await driveStore(id,round,send,origin).load()
    assert.deepEqual(read,saved)
    const row={},run=round?{level:round-1}:null
    const m=openDrive(id,row,run,read.plan)
    assert.deepEqual(row.drive.layout,[])
    assert.equal(runDrive(m,read.solution).status,'ok')
    row.drive.layout=read.solution
    const again=readDrive(id,JSON.parse(JSON.stringify(row.drive)))
    assert.equal(runDrive(openDrive(id,{drive:again},run),again.layout).status,'ok')
  }
  assert.equal(files.size,83)
})

test('Sletting av aksling og reservedel forskyver ikke lagrede fester eller reimer',()=>{
  const row={}
  openDrive('selmar',row)
  row.drive.layout=[[2,3],[3,2],[1,4],[0,0,4]]
  row.drive.misses=3
  const m=openDrive('selmar',row,null,trim('selmar',0))
  assert.deepEqual(row.drive.layout,[[2,2],[1,3],[0,0,3]])
  assert.equal(row.drive.misses,3)
  assert.equal(runDrive(m,row.drive.layout).status,'ok')
  openDrive('selmar',row,null,null)
  assert.deepEqual(row.drive.layout,[[3,2],[1,4],[0,0,4]])
})

class Control extends EventTarget {
  style={}
  setAttribute(k,v){this[k]=v}
  showModal(){this.open=true}
  close(){this.open=false}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:800,height:300}}
}
test('Admin redigerer, angrer og lagrer. Neste vanlige spiller ser det nye brettet uten fasitknapp',async t=>{
  const {send,token}=await server()
  for (const [key,value] of Object.entries({
    location:new URL(gameUrl),fetch:async(url,opts)=>Response.json(await send(url,opts)),
  })) {
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  const ui=new Map()
  const $=k=>{if(!ui.has(k))ui.set(k,new Control());return ui.get(k)}
  const repair=workshop({$,cue(){}})
  const panel=$('repair')
  const settle=()=>new Promise(resolve=>setImmediate(resolve))
  const click=k=>$(k).onclick()
  const tap=dataset=>panel.onclick({detail:0,target:{closest:()=>({dataset})}})
  const job={id:'selmar'}
  const original={}
  repair(job,original,()=>{},()=>{},null,{token})
  await settle()
  click('driveEdit')
  assert.equal(panel['data-editor'],'true')
  click('driveSolution')
  assert.match($('workbench').innerHTML,/animateTransform/)
  const ev=(clientX,clientY)=>({pointerId:9,clientX,clientY,button:0,preventDefault(){}})
  panel.onpointerdown({...ev(497,141),target:{closest:()=>({dataset:{pin:'3'}})}})
  panel.onpointermove(ev(290,80))
  panel.onpointerup(ev(290,80))
  assert.equal($('driveSave').disabled,false)
  tap({part:'0'})
  click('driveRemove')
  assert.ok($('driveSave').disabled)
  click('driveUndo')
  tap({part:'2'})
  click('driveRemove')
  await click('driveSave')
  assert.equal(panel['data-editor'],'false')
  assert.match($('mechanicHint').textContent,/Lagret for alle/)
  repair.close()
  const row={}
  repair(job,row,()=>{},()=>{})
  await settle()
  assert.deepEqual(row.drive.plan.pins[1],[3,290,80])
  assert.deepEqual(row.drive.plan.parts,[0,1,3])
  assert.ok($('driveSolution').hidden && $('driveEdit').hidden)
  click('driveSolution')
  assert.deepEqual(row.drive.layout,[])
})
