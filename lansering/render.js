const ratio=cfg.portrait?9/16:16/9
const W=cfg.width, H=Math.round(W/ratio)
const filmCamera=new T.PerspectiveCamera(42,ratio,.06,240)
const out=document.createElement('canvas')
out.width=W;out.height=H
const ink=out.getContext('2d',{alpha:false})
let randomState = 327
Math.random = ()=>{ randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296 }
const gl=renderer.getContext()
console.log('Renderer',gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL))
renderer.setDrawingBufferSize(W,H,1)
renderer.shadowMap.enabled=sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
const hemi=scene.children.find(x=>x.isHemisphereLight)
const backdrop=new T.Mesh(new T.SphereGeometry(207,48,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float dusk;varying vec3 dir;
 void main(){vec3 v=normalize(dir);
 float f=smoothstep(-.07,.47,v.y);
 vec3 c=mix(mix(vec3(.59,.84,.95),vec3(.055,.47,.87),f),mix(vec3(1.,.62,.31),vec3(.24,.34,.64),f),dusk);
 float r=length(v-normalize(vec3(-.54,.055,-.84)));
 c+=vec3(1.,.68,.15)*dusk*(.58*exp(-5.*r)+1.-smoothstep(.049,.052,r));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}))
backdrop.renderOrder=-100
scene.add(backdrop)
// Soft contact shading on the ground below the actors, conforming to local slopes.
const ovals=Array.from({length:4},()=>{
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
 vertexShader:`varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec2 tex;void main(){float r=length(tex-vec2(.5)); gl_FragColor=vec4(.11,.13,.14,.33*(1.-smoothstep(.08,.49,r)));}`})
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1,10,10).rotateX(-Math.PI/2),mat)
 scene.add(mesh);mesh.frustumCulled=false
 return mesh
})
function shadeUnder(index,x,z,rx,rz){
 const m=ovals[index];m.visible=true
 const p=m.geometry.attributes.position
 for(let j=0;j<p.count;j++){
   const u=x+rx*(j%11-5)/5,v=z+rz*(Math.floor(j/11)-5)/5
   p.setXYZ(j,u,surface(u,v)+.019,v)
 }
 p.needsUpdate=true
}
let state
const started=Date.now()
function loadShot(id){
 if(fish.active)fish.stop()
 for (const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
 randomState=7
 state={fed:false,slash:false}
 const a=shot(id,0,0,shots.find(s=>s[0]===id)[1])
 const bag={goldIntro:true,coins:[54,63,207,324],sheep:[11],diamond:true}
 if(id==='bear') bag.bear='carrying'
 if(id==='mow') bag.per='mowing'
 if(id==='ricky') bag.jobs={sunniva:{stage:'active',found:[]}}
 swapTrial({pos:a.pos,yaw:Math.PI-a.face,bag,visited:[]})
 if(id==='cast')fish.nearby(pos,.015).run()
 now=0
 updateFish(-1.7)
 scene.fog.near=a.dusk?20:54;scene.fog.far=a.dusk?135:163
 scene.fog.color.setHex(a.dusk?0xffcd9b:0xbde3f4)
 backdrop.material.uniforms.dusk.value=+!!a.dusk
 hemi.color.setHex(a.dusk?0xffdccf:0xfff8f1)
 hemi.groundColor.setHex(a.dusk?0xdfc3cb:0xc4d3eb)
 hemi.intensity=a.dusk?1.62:1.92
 sun.color.setHex(a.dusk?0xffb259:0xffebc8)
 sun.intensity=a.dusk?2.75:2.24
 const span=a.visible?19:36
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:120})
 sun.shadow.camera.updateProjectionMatrix()
 terrain.fade.clear()
 updateScenery(...a.pos,false)
}
function take(id,t,d,dt,draw){
 const u=t/d, a=shot(id,u,t,d)
 const [x,z]=a.pos
 pos.splice(0,2,x,z)
 now=2+t
 const bob=Math.sin(now*2)*.045
 const floor=a.sailing?bob+carDeck:surface(x,z)
 hero.root.position.set(x,floor+.025,z)
 hero.root.rotation.y=a.face
 hero.root.scale.setScalar(a.sailing?.72:1)
 if(a.sailing)hero.root.translateZ(-4.94)
 hero.root.visible=a.visible
 const camera=id==='cast'?fish.view(dt,ratio):filmCamera
 if(id==='cast'){
   if(cfg.portrait){
     camera.fov=61
     camera.updateProjectionMatrix()
     camera.translateZ(.91-.53*u)
     camera.translateX(.29)
   }else camera.translateZ(.49-.44*u)
 }
 if(id!=='cast'){
 camera.fov=a.fov
 camera.updateProjectionMatrix()
 camera.position.set(...a.eye)
 camera.lookAt(...a.aim)
 }
 camera.updateMatrixWorld()
 backdrop.position.copy(camera.position)
 if(a.dusk)sun.position.set(x-29,floor+12,z-10)
 else sun.position.set(x-15,floor+25,z+12)
 sun.target.position.set(x,floor,z)
 if(a.sailing){
   boat.position.set(x,bob,z)
   boat.rotation.y=a.face
   boat.setCrossing(a.sailing)
 }else{
   const [bx,bz]=home(false)
   boat.position.set(bx,bob,bz);boat.rotation.y=0;boat.setCrossing(0)
 }
 waterMat.uniforms.ferryPose.value.set(boat.position.x,boat.position.z,Math.sin(boat.rotation.y),Math.cos(boat.rotation.y))
 waterMat.uniforms.wake.value=a.sailing?.96:0
 waterMat.uniforms.time.value=now
 cascade(now,pos)
 terrain.steam(now,x,z)
 markers.forEach(m=>m.visible=false)
 if(id==='fish'){
   window.jumpAt={x:910,z:-209,dx:1,dz:0,kind:3}
   updateFish(t*.99,pos,camera)
 }
 if(id==='mine'){
   mine.update(now,pos,camera)
   if(!state.slash){
     const req=mine.prompt()
     if(!req)throw Error('No gold')
     hero.begin(req.rock,req.run,0,req.strike,req.contact(pos))
     state.slash=true
   }
 }
 hero.update(now,dt,a.walk,false,a.rate)
 tasks.update(now,dt,camera,id==='mow'||id==='bear',hero)
 if(id==='bear'&&!state.fed&&t>=1.12&&tasks.prompt?.icon==='berries'){
   tasks.prompt.run();state.fed=true
 }
 pack.update(now,pos,camera,!!a.collect,hero.busy)
 fruit.update(pos,now,false)
 if(id!=='mine')mine.update(now,pos,camera)
 if(!draw)return
 for(const o of ovals)o.visible=false
 if(a.visible&&!a.sailing&&id!=='mine')shadeUnder(0,x,z,.69,.57)
 if(id==='sheep')shadeUnder(1,-668,330,.87,.93)
 if(id==='ricky'||id==='sunniva'){
  const dog=scene.getObjectByName('Ricky')
  if(dog?.visible)shadeUnder(1,dog.position.x,dog.position.z,.64,.84)
  if(id==='sunniva')shadeUnder(2,-124.3,126,.67,.55)
 }
 if(id==='bear'){
  const b=scene.getObjectByName('Bear')
  if(b?.visible)shadeUnder(3,b.position.x,b.position.z,1.77,1.18)
 }
 terrain.prepareView(camera)
 drawWorld(renderer,camera,pos)
 ink.drawImage(canvas,0,0,W,H)
 ink.save()
 ink.scale(W/(cfg.portrait?1080:1920),H/(cfg.portrait?1920:1080))
 design(ink,id,u,t,d)
 ink.restore()
}
async function snap(name){
 const blob=Uint8Array.fromBase64(out.toDataURL("image/jpeg",.97).split(",")[1])
 await window.capture.save(name+'.jpg',blob.buffer)
}
const proof=cfg.mode!=='movie'
const choice=cfg.list&&cfg.list!=='alle'?cfg.list.split(','):shots.map(s=>s[0])
const sheet=document.createElement('canvas')
const tileW=cfg.portrait?198:400,tileH=cfg.portrait?352:225,rows=cfg.portrait?4:5
sheet.width=3*tileW;sheet.height=tileH*Math.min(choice.length,rows)
const sheetC=sheet.getContext('2d')
const summary=async(page)=>{
 const blob=Uint8Array.fromBase64(sheet.toDataURL("image/jpeg",.92).split(",")[1])
 await window.capture.save('sheet'+page+'.jpg',blob.buffer)
 sheetC.clearRect(0,0,sheet.width,sheet.height)
}
let offset=0,row=0
for(const [id,d] of shots){
 if(choice.includes(id)){
  loadShot(id)
  const n=d*cfg.fps
  let k=0
  const frames=[.04,.50,.96].map(f=>Math.floor(n*f))
  for(let i=0;i<n;i++){
   const draw=!proof||i===frames[k]
   take(id,i/cfg.fps,d,1/cfg.fps,draw)
   if(draw){
     if(!proof)await snap(String(offset+i).padStart(5,'0'))
     else{
       sheetC.drawImage(out,tileW*k,tileH*(row%rows),tileW,tileH)
       await snap(id+k)
       k++
     }
   }
  }
  console.log(id,(Date.now()-started)/1000,state.fed?'berries':'',pack.s.coins.length)
  row++
  if(proof && (row%rows===0||row===choice.length))await summary(Math.ceil(row/rows))
 }
 offset+=d*cfg.fps
}
window.capture.done()