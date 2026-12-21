const {app,BrowserWindow}=require('electron')
const path=require('path'),fs=require('fs'),assert=require('assert/strict')
const {createServer}=require('node:http')
const {once}=require('node:events')
const {createHash}=require('node:crypto')
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
app.setPath('userData',path.resolve('cache/testdownload'))
app.commandLine.appendSwitch('force-device-scale-factor','1')
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:390,height:844,frame:false,show:false,useContentSize:true,webPreferences:{partition:'local-proof',sandbox:true,contextIsolation:true,backgroundThrottling:false}})
 const web=win.webContents
 const dir=path.resolve('cache/nedlasting')
 assert.equal(digest('nedlasting.html'),digest(path.join(dir,'index.html')),'Kopier nedlasting.html til cache/nedlasting/index.html først')
 const server=createServer((req,res)=>{
   const route=req.url.split('?')[0]
   if(route==='/preview'){
     res.setHeader('Content-Type','text/html')
     return res.end('<iframe sandbox="allow-scripts allow-forms allow-popups allow-same-origin" src="/?preview=test#test"></iframe>')
   }
   const name=route==='/'?'index.html':route.slice(1)
   const type={'.mp4':'video/mp4','.html':'text/html','.jpg':'image/jpeg'}[path.extname(name)]
   if(!type || !fs.readdirSync(dir).includes(name))return res.writeHead(404).end()
   const file=path.join(dir,name)
   res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(file).size})
   fs.createReadStream(file).pipe(res)
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/'
 web.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(req,cb)=>cb({cancel:!req.url.startsWith(url)}))
 await win.loadURL(url)
 const read=(js,...args)=>web.executeJavaScript('('+js.toString()+')(...'+JSON.stringify(args)+')')
 const dims=()=>read(()=>[document.documentElement.clientWidth,document.body.scrollWidth,document.querySelector('.downloads a').getBoundingClientRect().bottom,innerHeight])
 const links=await read(()=>[...document.links].map(a=>[a.getAttribute('href'),a.download]))
 assert.equal(links.length,3)
 assert.ok(await read(()=>document.querySelector('#preview-guide').hidden && !document.querySelector('#files').hidden))
 const scratch=fs.mkdtempSync(path.resolve('cache/downloads-'))
 for(const [href,save] of links){
  assert.equal(href,save)
  assert.match(save,/^Kirkereisen-lansering-(9x16|1080p|720p)\.mp4$/)
  const original=path.join(dir,href),copy=path.join(scratch,save)
  assert.ok(fs.statSync(original).size>14000000)
  const download=new Promise(resolve=>web.session.once('will-download',(_,item)=>{
    item.setSavePath(copy)
    item.once('done',(_,state)=>resolve(state))
  }))
  await read(file=>document.querySelector('a[download="'+file+'"]').click(),save)
  assert.equal(await download,'completed')
  assert.equal(digest(copy),digest(original))
  assert.ok(await read(file=>document.querySelector('#status').textContent.includes(file),save))
  console.log('Nedlasting verifisert:',save)
  fs.unlinkSync(copy)
 }
 fs.rmdirSync(scratch)
 fs.mkdirSync('proofs/portrait',{recursive:true})
 for(const [w,h] of [[390,844],[320,568],[844,390],[1280,800]]){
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
 await win.loadURL(url+'preview')
 const preview=await read(()=>{
   const doc=document.querySelector('iframe').contentDocument
   return [doc.getElementById('site-url').value,doc.getElementById('preview-guide').hidden,doc.querySelector('.downloads a').getClientRects().length]
 })
 assert.deepEqual(preview,[url,false,0])
 console.log('Forhåndsvisning viser adresse uten parametere og skjuler nedlastingsknappene')
 server.close()
 app.exit(0)
}).catch(e=>{console.error(e.message);app.exit(1)})
setTimeout(()=>app.exit(2),24000)
