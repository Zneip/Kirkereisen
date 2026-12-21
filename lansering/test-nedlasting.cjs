const {app,BrowserWindow}=require('electron')
const path=require('path'),fs=require('fs'),assert=require('assert/strict')
app.setPath('userData',path.resolve('cache/testdownload'))
app.commandLine.appendSwitch('force-device-scale-factor','1')
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:390,height:844,frame:false,show:false,useContentSize:true,webPreferences:{partition:'local-proof',sandbox:true,contextIsolation:true,backgroundThrottling:false}})
 const web=win.webContents
 web.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,cb)=>cb({cancel:true}))
 await win.loadFile(path.resolve('cache/nedlasting/index.html'))
 const read=(js,...args)=>web.executeJavaScript('('+js.toString()+')(...'+JSON.stringify(args)+')')
 const dims=()=>read(()=>[document.documentElement.clientWidth,document.body.scrollWidth,document.querySelector('.downloads a').getBoundingClientRect().bottom,innerHeight])
 const links=await read(()=>[...document.links].map(a=>[a.getAttribute('href'),a.download]))
 assert.equal(links.length,3)
 for(const [href,save] of links){
  assert.equal(href,save)
  assert.ok(fs.statSync(path.join('cache/nedlasting',href)).size>14000000)
 }
 for(const [w,h] of [[390,844],[320,568],[844,390]]){
  win.setContentSize(w,h)
  await new Promise(r=>setTimeout(r,290))
  const layout=await dims()
  console.log('Layout:',layout)
  assert.equal(layout[0],layout[1])
  const img=await web.capturePage()
  fs.writeFileSync('proofs/portrait/side-'+w+'.jpg',img.toJPEG(90))
 }
 for(const i of [0,1,0]){
   const result=await read(async i=>{
     const p=document.querySelector('video')
     const button=document.querySelectorAll('button')[i]
     if(button.getAttribute('aria-pressed')!=='true')button.click()
     const ready=new Promise((resolve,reject)=>{p.onloadedmetadata=resolve;p.onerror=()=>reject(Error(p.error.message))})
     p.load();await ready
     return [p.videoWidth,p.videoHeight,p.duration,button.getAttribute('aria-pressed')]
   },i)
   console.log('Player',result)
   assert.deepEqual(result,i===0?[1080,1920,40,'true']:[1280,720,40,'true'])
 }
 app.exit(0)
}).catch(e=>{console.error(e.message);app.exit(1)})
setTimeout(()=>app.exit(2),24000)