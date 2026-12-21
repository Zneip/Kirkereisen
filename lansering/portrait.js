// Recompose each scene for a phone. Keep the original actor paths, motion and edit points.
function portraitLens(id,u,t,a,cam,orbit){
 const [x,z]=a.pos, y=surface(x,z)
 switch(id){
 case 'fjord':{
   const angle=-2.75-.20*u, r=29.4-6*u
   cam(x+r*Math.sin(angle),13.6-5.16*u,z+r*Math.cos(angle),x+2.48-.78*u,5.43+.07*u,z+1.5,55)
   break
 }
 case 'town':
   cam(x-1.62+2*u,y+1.36+1.16*u,z+4.54+.52*u,x+.18,y+1.48,z-.45,50);break
 case 'levanger':
   orbit(x,y,z,30-4.5*u,17-6*u,-.88+.62*u,6.73,54);break
 case 'frosta':
   orbit(x,y,z,23-2*u,8+3*u,-.52+.67*u,4.59,51);break
 case 'stiklestad':
   orbit(x,y,z,22-3*u,11-4*u,.81-.51*u,3.57,54);break
 case 'sunniva':
   cam(-132.06+.87*u,y+2.48-.29*u,132.97-.02*u,-125.12,y+1.35,127.51+.13*u,54);break
 case 'ricky':
   cam(x+3.25-1.77*u,y+1.52-.46*u,z+8.32,x+1.22,y+.99,z+.89,58);break
 case 'mow':
   cam(x+4.65-.87*u,y+3.85-1.28*u,z-5.75+1.58*u,x,y+.89,z-1.18,61);break
 case 'falls':
   cam(902.8+1*u,10.65-1.91*u,-199.86+.73*u,909.18,8.36,-207.93,52);break
 case 'fish':{
   const arc=Math.sin(Math.PI*u)
   cam(908.94+1.66*u,8.02+.13*u,-206.37,908.88+2.46*u,6.96+.96*arc,-209,72);break
 }
 case 'mine':
   cam(904.71+.49*u,y+2.66-.55*u,-173.12-.11*u,906.91,y+1.11,-177.48,68);break
 case 'bear':{
   const turn=smooth(u,.39,.95)
   cam(1181.6+2.42*u,y+3.91-1.32*u,-122.63-.47*u,1189.74+1.26*turn,y+1.33,-127.15-1.03*turn,56);break
 }
 case 'sheep':
   cam(-670.23+2.32*u,12.26-.43*u,326.89+.46*u,-668,11.52,330,58);break
 case 'peak':
   orbit(621.37,y,345.82,7.65+4.55*u,2.37+3.34*u,2.29+.57*u,1.32,55);break
 case 'sunset':
   cam(x+17-6*u,y+13+4*u,z+24+10*u,x-.56,y+1.81,z+.25,57);break
 }
}
function portraitArt(c,id,t,d,{glow,letters,star,rule,label,logo,wash,cream,gold}){
 function fade(y0,y1,alphas){
   const g=c.createLinearGradient(0,y0,0,y1)
   for(const [k,a] of alphas)g.addColorStop(k,'rgba(5,39,41,'+a+')')
   wash(g)
 }
 if(id==='fjord'){
   const a=smooth(t,.05,.57)*(1-smooth(t,d-.70,d-.21))
   c.save();c.globalAlpha=a
   fade(0,780,[[0,.56],[.40,.70],[.66,.41],[1,0]])
   c.translate(522,458+26*(1-a));glow(17)
   star(-318,-154,16,gold);star(318,-154,16,gold)
   letters('FRA FROSTA TIL VERA',0,-142,36,gold,true,5.4,'Segoe UI','center')
   letters('Kirkereisen',0,0,135,cream,true,-4,'Georgia','center')
   c.restore()
   wash('rgba(9,37,41,'+(.79*(1-smooth(t,0,.30)))+')')
 }
 const loc={levanger:'Levanger kirke',frosta:'Frosta kirke',stiklestad:'Stiklestad kirke'}
 if(loc[id]){
   const f=smooth(t,.02,.25)*(1-smooth(t,d-.31,d-.02))
   c.save();c.globalAlpha=f
   fade(985,1800,[[0,0],[.50,.72],[1,.09]])
   label(loc[id],114,1350,1)
   c.restore()
 }
 if(id==='sunset'){
   const a=smooth(t,.09,.85),b=smooth(t,.4,1.14),f=smooth(t,1.14,1.79)
   c.save();c.globalAlpha=a
   fade(506,1620,[[0,0],[.23,.26],[.49,.89],[.82,.97],[1,.98]])
   c.translate(511,1067+16*(1-a));glow(14)
   logo(0,-151,.71+.14*a)
   letters('Kirkereisen',0,0,139,cream,true,-4.3,'Georgia','center')
   c.globalAlpha=b
   letters('14 kirker. Tre kommuner.',0,71,48,cream,false,0,'Georgia','center')
   letters('Ett stort eventyr.',0,130,48,cream,false,0,'Georgia','center')
   c.globalAlpha=f
   letters('SPILL NÅ',0,245,31,gold,true,6,'Segoe UI','center')
   rule(-189,233,65);rule(124,233,65)
   letters('reise.kirkepass.no',0,327,66,cream,true,-1,'Segoe UI','center')
   c.restore()
   wash('rgba(6,32,34,'+smooth(t,d-.46,d-.02)+')')
 }
}