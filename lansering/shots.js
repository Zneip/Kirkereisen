// Each lens gets an independent local clock. Distances are in world units.
const shots = [
  ['fjord',4], ['town',3], ['levanger',3], ['frosta',2], ['stiklestad',2],
  ['sunniva',2], ['ricky',2], ['mow',2], ['falls',2], ['cast',1.5], ['fish',1.5],
  ['mine',2], ['bear',3], ['sheep',2], ['peak',2], ['sunset',6]
]
const lerp=(a,b,t)=>a+(b-a)*t
const smooth=(x,a=0,b=1)=>T.MathUtils.smoothstep(x,a,b)
function shot(id,u,t,d){
 const a={face:Math.PI,visible:true,fov:42,walk:false,rate:1}
 const cam=(x,y,z,X,Y,Z,fov=42)=>{a.eye=[x,y,z];a.aim=[X,Y,Z];a.fov=fov}
 const place=(x,z,face=Math.PI,walk=false)=>{
   a.pos=[x,z];a.face=face;a.walk=walk;return surface(x,z)
 }
 const orbit=(x,y,z,r,h,theta,look=0,fov=42)=>cam(x+r*Math.sin(theta),y+h,z+r*Math.cos(theta),x,y+look,z,fov)
 if (id==='fjord'){
   const phase=.076+.084*u
   const [x,z,theta]=ferryPosition(phase)
   place(x,z,theta)
   a.sailing=phase
   const r=30-9*u, angle=-2.36-.48*u
   cam(x+r*Math.sin(angle),11-6*u,z+r*Math.cos(angle),x+8.0+1.22*u,2.4+1.04*u,z+3,40)
 }else if(id==='town'){
   const z=30-11*u,x=-3.3+.37*Math.sin(Math.PI*u)
   const y=place(x,z,Math.PI,true)
   cam(x-3.45+4.1*u,y+1.36+1.45*u,z+4.7+1.4*u,x+.47,y+1.24,z-1.6,43)
   a.collect=true
 }else if(['levanger','frosta','stiklestad','sunset','alstadhaug','tautra-ruin'].includes(id)){
   const {x,buildingZ:z}=sites.find(s=>s.id===(id==='sunset'?'levanger':id))
   const y=place(x,z)
   a.visible=false
   if(id==='levanger')orbit(x,y,z,31-4*u,18-5*u,-.9+.65*u,6.7,39)
   if(id==='frosta')orbit(x,y,z,21-2*u,7+4*u,-.40+.61*u,4.53,39)
   if(id==='stiklestad')orbit(x,y,z,18-2*u,9-4*u,.82-.47*u,3.85,40)
   if(id==='alstadhaug')orbit(x,y,z,20-2*u,9-3*u,2.4-.64*u,3.45,39)
   if(id==='tautra-ruin')orbit(x,y,z,23-3*u,13-5*u,-.8+.61*u,2.5,38)
   if(id==='sunset'){
     a.dusk=true
     cam(x+21-6*u,y+10+6*u,z+29+12*u,x-18-1.9*u,y+4+1.4*u,z+1,38)
   }
 }else if (id==='sunniva'){
   const y=place(-125.15,128.87,2.85)
   cam(-130.54+1.03*u,y+1.52+.26*u,130.99-.28*u,-124.68,y+1.43,126.99,33)
 }else if(id==='ricky'){
   const z=143.2+t*4.5,x=-118
   const y=place(x,z,0,true)
   cam(x+2.1-1.75*u,y+.84+u*.32,z+6.6,x+1,y+.99,z+.5,33)
 }else if(id==='mow'){
   const z=-131.5-5.3*u,x=272.2
   const y=place(x,z,Math.PI,true); a.rate=.72
   cam(x+5.62-.77*u,y+3.9-1.72*u,z-3.75+3.4*u,x,y+.93,z-.9,37)
 }else if(id==='falls'){
   const y=place(907,-205.25,2.5)
   cam(903.6+1.8*u,10-1.4*u,-199.15+u,911.7,8.52,-209.85,38)
 }else if(id==='cast'){
   place(907,-205.25,2.5);a.visible=false
 }else if(id==='fish'){
   place(907,-205.25,2.5);a.visible=false
   cam(908.67+1.8*u,7.88+.21*u,-206.28,910,7.09+.64*Math.sin(Math.PI*u),-209,49)
 }else if(id==='mine'){
   const y=place(906.12,-177.62,1.57)
   cam(905.3+1.2*u,y+1.52+.63*u,-173.72-.17*u,906.99,y+1.08,-177.62,40)
 }else if(id==='bear'){
   const y=place(1187.95,-126.85,1.65)
   const v=smooth(u,.42,1)
   cam(1185.6+3.4*u,y+2.1+.5*u,-121.95-.36*u,1190.1+1.3*v,y+1.53,-127.05-2.7*v,39+5*u)
 }else if(id==='sheep'){
   const y=place(-668,326.8,0); a.visible=false
   cam(-670.55+2.36*u,12.47-.52*u,326.38+.28*u,-668,11.54,330,29)
 }else if(id==='peak'){
   const y=place(622.42,346.12,2.8)
   orbit(621.65,y,345.82,6.4+3.9*u,1.98+2.6*u,2.25+.59*u,1.4,37)
 }
 if(cfg.portrait) portraitLens(id,u,t,a,cam,orbit)
 return a
}