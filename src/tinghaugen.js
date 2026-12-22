import * as T from 'three'
import { ting } from './frosta.js'
import { ground } from './world.js'

// A chipped corner, a flat face and a narrowing top like the memorial at Logtun.
// The outer stones have square shoulders and a much smaller taper.
function granite(width, depth, height, taper) {
  const outline = [[-.4,-.5],[.43,-.5],[.5,-.37],[.5,.41],[.38,.5],[-.42,.5],[-.5,.39],[-.5,-.36]]
  const ring = (y, scale) => outline.map(([x,z]) => [x*width*scale,y,z*depth*scale])
  const levels = [ring(-.38,1.04),ring(height*.42,1),ring(height-.055,taper),ring(height,taper*.91)]
  const faces = []
  for (let j=1;j<levels.length;j++) {
    const a = levels[j-1], b = levels[j]
    for (let i=0;i<8;i++) {
      const k = (i+1)%8
      faces.push(...a[i],...b[i],...b[k], ...a[i],...b[k],...a[k])
      if (j===3) faces.push(0,height,0,...b[k],...b[i])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(faces,3))
  g.computeVertexNormals()
  return g
}

export function buildTing(scene, separate, reserve, mesh) {
  const [x,z] = ting, y = ground(x,z)
  const text = new T.Group()
  text.position.set(x,y,z)
  scene.add(text)
  const center = separate(x,z,y,text)
  const angle = .47
  center.rotation.y = text.rotation.y = angle
  mesh(center, granite(1.18,.68,4.7,.72),0xbfb69f,0,0,0)
  reserve(x,z,.63,4.7)
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 384
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#352f25'
      ctx.font = 'bold 61px Georgia'
      ctx.textAlign = 'center'
      const words = ['AT LÖGUM SKAL','LAND VÅRT BYGGJA','EN EIGI AT','ULÖGUM ØYDA']
      words.forEach((s,i) => ctx.fillText(s,256,72+86*i,480))
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      const mark = new T.Mesh(new T.PlaneGeometry(.85,.64), new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
      mark.rotation.x = -.035
      mark.position.set(0,2.55,.327)
      text.add(mark)
    }
  }
  const ring = separate(x,z,y)
  const links = []
  for (let i=0;i<12;i++) {
    const a = (i+.5)*Math.PI/6 + angle
    const dx = 4.75*Math.sin(a), dz = 4.75*Math.cos(a), dy = ground(x+dx,z+dz)-y
    mesh(ring,granite(.62,.47,1.56,.94),i%2 ? 0x8e9291 : 0x999b96,dx,dy,dz).rotation.y = a
    reserve(x+dx,z+dz,.34,1.56)
    links.push(new T.Vector3(dx,dy+1.03,dz))
  }
  // Keep a clear approach from the road and another opening on the far side.
  for (let i=0;i<11;i++) {
    if (i===5) continue
    const a = links[i], b = links[i+1], mid = a.clone().lerp(b,.5)
    mid.y -= .86
    const curve = new T.QuadraticBezierCurve3(a,mid,b)
    mesh(ring,new T.TubeGeometry(curve,12,.035,5,false),0x373733,0,0,0)
  }
  return center
}
