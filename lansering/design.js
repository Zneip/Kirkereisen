// Title treatment and wayfinding marks in a 1920 × 1080 safe frame.
function design(c,id,u,t,d){
 const cream='#fff9e8', gold='#ffda72', deep='#103d3a'
 const frameWidth=cfg.portrait?1080:1920
 function wash(gr){ c.fillStyle=gr;c.fillRect(0,0,frameWidth,cfg.portrait?1920:1080) }
 function shade(x,y,reach,alpha,col='6,37,41'){
   const gr=c.createRadialGradient(x,y,0,x,y,reach)
   gr.addColorStop(0,'rgba('+col+','+alpha+')')
   gr.addColorStop(.51,'rgba('+col+','+(alpha*.78)+')')
   gr.addColorStop(1,'rgba('+col+',0)');wash(gr)
 }
 function glow(b=13){c.shadowColor='#041d28a0';c.shadowOffsetY=4*W/frameWidth;c.shadowBlur=b*W/frameWidth}
 function letters(s,x,y,size,color,bold=false,spacing=0,font='Georgia',align='left'){
   c.save();c.letterSpacing=spacing+'px';c.textAlign=align;c.fillStyle=color
   c.font=(bold?'bold ':'')+size+'px "'+font+'"';c.fillText(s,x,y);c.restore()
 }
 function star(x,y,r,col){
   c.save();c.translate(x,y);c.fillStyle=col;c.beginPath()
   c.moveTo(0,-r*1.2)
   for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,r*(i%2?1.2:.85),0);c.rotate(Math.PI/2)}
   c.fill();c.restore()
 }
 function label(s,x,y,opacity){
   c.save();c.globalAlpha*=opacity
   if(!cfg.portrait)shade(30,1140,975,.84)
   c.translate(x,y+(1-opacity)*20);glow()
   c.fillStyle=gold
   c.beginPath();c.moveTo(0,28);c.bezierCurveTo(-8,17,-23,1,-23,-11)
   c.arc(0,-11,23,Math.PI,2*Math.PI)
   c.bezierCurveTo(23,1,8,17,0,28);c.fill()
   c.save();c.shadowColor='transparent';c.beginPath();c.arc(0,-11,9,0,Math.PI*2);c.fillStyle=deep;c.fill();c.restore()
   letters(s,45,19,59,cream,true,-1.6);c.restore()
 }
 function rule(x,y,n){
    c.lineWidth=3.5;c.strokeStyle=gold;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+n,y);c.stroke()
 }
 function logo(x,y,q){
   c.save();c.translate(x,y);c.scale(q,q)
   c.fillStyle=gold;c.strokeStyle=gold;c.lineWidth=6;c.lineCap='round'
   c.beginPath();c.moveTo(0,-71);c.lineTo(0,-43);c.moveTo(-11,-60);c.lineTo(11,-60);c.stroke()
   c.beginPath();c.moveTo(-41,37);c.lineTo(-41,-6);c.lineTo(-13,-25);c.lineTo(0,-49)
   c.lineTo(13,-25);c.lineTo(41,-6);c.lineTo(41,37);c.lineTo(14,37);c.lineTo(14,12)
   c.arc(0,12,14,0,-Math.PI,true);c.lineTo(-14,37);c.closePath();c.fill()
   c.save();c.shadowColor='transparent';c.beginPath();c.arc(0,-14,5,0,Math.PI*2);c.fillStyle=deep;c.fill();c.restore()
   for(const dir of [-1,1]){
      c.save();c.scale(dir,1)
      c.lineWidth=3.7
      c.beginPath();c.moveTo(60,25);c.bezierCurveTo(104,0,145,52,192,16);c.stroke()
      star(211,4,13,gold);c.restore()
   }
   c.restore()
 }
 const edge=cfg.portrait?c.createRadialGradient(540,890,440,540,890,1250):c.createRadialGradient(960,485,385,960,485,1195)
 edge.addColorStop(0,'rgba(17,39,44,0)');edge.addColorStop(1,'rgba(7,28,37,.20)');wash(edge)
 if(cfg.portrait) portraitArt(c,id,t,d,{glow,letters,star,rule,label,logo,wash,cream,gold})
 else if(id==='fjord'){
   const q=smooth(t,.17,.76)*(1-smooth(t,d-.77,d-.33))
   c.save();c.globalAlpha=q
   shade(35,1020,1230,.93)
   c.translate(113,916+26*(1-q));glow(20)
   star(18,-157,18,gold);rule(56,-157,78)
   letters('FRA FROSTA TIL VERA',160,-145,33,gold,true,6.5,'Segoe UI')
   letters('Kirkereisen',0,0,127,cream,true,-4)
   c.restore()
   c.fillStyle='rgba(9,37,41,'+(1-smooth(t,0,.46))+')';c.fillRect(0,0,1920,1080)
 }
 const loc={levanger:'Levanger kirke',frosta:'Frosta kirke',stiklestad:'Stiklestad kirke'}
 if(!cfg.portrait && loc[id])label(loc[id],132,944,smooth(t,.04,.31)*(1-smooth(t,d-.31,d-.04)))
 if(id==='town'&&t>1.01&&t<2.12){
   const q=t-1.01, p=smooth(q,0,.15)*(1-smooth(q,.72,1.1))
   c.save();c.globalAlpha=p;cfg.portrait?c.translate(532,615-q*114):c.translate(993,311-q*104)
   const k=.75+p*.25+.1*Math.sin(q*16)*Math.exp(-q*3)
   c.scale(k,k);glow(12);c.fillStyle='#e89b18'
   c.beginPath();c.arc(-46,0,42,0,2*Math.PI);c.fill()
   c.shadowColor='transparent';c.lineWidth=6;c.fillStyle=gold;c.strokeStyle='#ffef9a'
   c.beginPath();c.arc(-46,0,36,0,2*Math.PI);c.fill();c.stroke()
   c.fillStyle='#975214';c.fillRect(-51,-24,10,49);c.fillRect(-64,-12,36,9)
   glow();c.strokeStyle=deep;c.lineJoin='round';c.lineWidth=8;c.font='bold 71px "Segoe UI"'
   c.strokeText('+1',7,23);c.fillStyle=cream;c.fillText('+1',7,23)
   star(106,16-38*q,12,gold);star(-110,20-18*q,16,cream)
   c.restore()
 }
 if(!cfg.portrait && id==='sunset'){
   const a=smooth(t,.08,1.22), b=smooth(t,.6,1.32), f=smooth(t,1.29,1.96)
   c.save();c.globalAlpha=a
   const bg=c.createLinearGradient(0,200,1570,40)
   bg.addColorStop(0,'rgba(5,42,46,.94)');bg.addColorStop(.48,'rgba(8,45,45,.83)')
   bg.addColorStop(.74,'rgba(10,41,43,.40)');bg.addColorStop(1,'rgba(10,41,43,0)')
   wash(bg);shade(524,574,822,.38)
   c.translate(617,506+20*(1-a));glow(18)
   logo(0,-183,.86+.14*a)
   letters('Kirkereisen',0,0,168,cream,true,-6,'Georgia','center')
   c.globalAlpha=b
   letters('14 kirker. Tre kommuner. Ett stort eventyr.',0,94,45,cream,false,0,'Georgia','center')
   c.globalAlpha=f
   letters('SPILL NÅ',0,222,28,gold,true,6,'Segoe UI','center')
   rule(-178,211,63);rule(115,211,63)
   letters('reise.kirkepass.no',0,299,61,cream,true,-1,'Segoe UI','center')
   star(471,-118,16+5*Math.sin(t*3),gold)
   c.restore()
   c.fillStyle='rgba(6,32,34,'+smooth(t,d-.52,d-.02)+')';c.fillRect(0,0,1920,1080)
 }
}