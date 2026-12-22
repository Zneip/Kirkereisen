import * as T from 'three'
import { waterHeight } from './water.js'
import { falls } from './verdalen.js'

// A stepped chute and two narrower streams break over the same rock shelf.
// The longitudinal texture coordinate measures travel time, so streaks
// accelerate over the lip and slow down as they reach the plunge pool.
export function waterfall(scene, samples) {
  const group = new T.Group()
  group.name = 'Skjækerfossen'
  const clock = { value: 0 }
  const water = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { clock },
    vertexShader: `
     varying vec2 flow;
     varying float light;
     attribute float foam;
     void main() {
       flow=uv;
       light=foam;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `
     varying vec2 flow;
     varying float light;
     uniform float clock;
     float hash(vec2 p) {return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
     float noise(vec2 p){
       vec2 i=floor(p), f=fract(p);
       f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
     }
     void main(){
       float t=flow.y-clock;
       vec2 p=vec2(flow.x*4.+.31*sin(12.*flow.y+flow.x*3.),t*4.);
       float ripple=noise(p)+.46*noise(p*vec2(2.8,1.5))+.18*noise(p*vec2(5.,4.));
       float s=clamp(light+.56*(ripple-.7),0.,1.);
       vec3 c=mix(vec3(.055,.45,.53),vec3(.57,.9,.95),smoothstep(.05,.78,s));
       c=mix(c,vec3(1.),smoothstep(.60,1.,s));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`,
  })
  const pos = [],
    uv = [],
    foam = [],
    idx = []
  function chute(seed, rows) {
    const cols = 16
    let t = seed
    for (let r = 0; r < rows.length; r++) {
      const [x, y, z, w, shine] = rows[r]
      if (r)
        t +=
          Math.hypot(z - rows[r - 1][2], y - rows[r - 1][1]) /
          (5.1 + Math.max(0, rows[r - 1][1] - y) * 3.8)
      for (let j = 0; j <= cols; j++) {
        const i = pos.length / 3
        const u = j / cols - 0.5
        const fold = Math.cos(j * 2.64 + seed + 0.6 * r) * 0.07
        pos.push(x + u * w, y + fold - u * u * 0.33, z + fold * 1.5 - u * u * 0.39)
        uv.push((j / cols) * rows[0][3] + seed, t)
        foam.push(shine + fold)
        if (j && r) idx.push(i - cols - 2, i - cols - 1, i, i - cols - 2, i, i - 1)
      }
    }
  }
  chute(0, [
    [916.1, 11.01, -222, 3.2, 0.1],
    [914.2, 11.085, -219, 3.26, 0.2],
    [913.4, 11.04, -217.2, 3.18, 0.25],
    [913.21, 10.98, -216.6, 3.25, 0.54],
    [913.1, 10.68, -215.99, 3.45, 0.77],
    [913.03, 9.04, -215.03, 3.61, 0.92],
    [913.03, 8.84, -214.37, 3.94, 0.78],
    [912.85, 8.43, -213.61, 4.17, 0.48],
    [912.84, 6.84, -212.21, 4.82, 0.95],
    [912.75, 6.62, -211.63, 5.12, 0.73],
    [912.51, 6.12, -210.67, 5.36, 0.29],
  ])
  chute(7, [
    [915.13, 10.91, -216.9, 1, 0.36],
    [915.68, 10.1, -216.1, 0.92, 0.74],
    [915.69, 9.08, -215.1, 1.63, 0.96],
    [915.52, 8.46, -214.06, 1.28, 0.47],
    [915.02, 8.31, -213.3, 1.52, 0.78],
    [915.01, 6.69, -212.21, 1.76, 0.93],
    [914.92, 6.27, -210.87, 1.99, 0.44],
  ])
  chute(16, [
    [912.53, 10.96, -216.7, 0.9, 0.39],
    [911.55, 10.47, -215.94, 0.68, 0.85],
    [911.25, 8.88, -214.71, 0.68, 0.84],
    [910.81, 8.36, -213.87, 0.53, 0.72],
    [910.58, 6.68, -212.5, 0.99, 0.98],
    [910.79, 6.12, -211, 1.45, 0.43],
  ])
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geom.setAttribute('foam', new T.Float32BufferAttribute(foam, 1))
  geom.setIndex(idx)
  group.add(new T.Mesh(geom, water))
  const dummy = new T.Object3D()
  const rock = new T.DodecahedronGeometry(1, 0)
  const ledge = new T.InstancedMesh(rock, new T.MeshStandardMaterial({ flatShading: true }), 64)
  ledge.count = 0
  function block(x, y, z, w, h, d, color, tilt = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(0.15, Math.sin(z * 7 + x) * 0.63, tilt)
    dummy.updateMatrix()
    ledge.setMatrixAt(ledge.count, dummy.matrix)
    ledge.setColorAt(ledge.count++, new T.Color(color))
  }
  block(913.9, 7.73, -217.52, 3.74, 3.29, 3.13, 0x41414e)
  block(913.3, 6.51, -214.58, 3.65, 2.27, 2.24, 0x4a4650)
  const slate = [0x55505a, 0x494650, 0x393b49, 0x696062, 0x60595c]
  for (let i = 0; i < 10; i++)
    for (const side of [-1, 1]) {
      const x = 913.59 + side * (2.96 + 0.47 * Math.sin(i * 2.7))
      const z = -219.87 + i * 0.91
      const h = 1 + 3 * Math.exp(-0.089 * (i - 3.01) ** 2)
      block(x, 6.47, z, 1.64, h + 0.52, 1.53, slate[i % 5], side * 0.18)
      block(x + side * 1.04, 6.38, z + 0.42, 1.13, h * 0.86, 1.4, slate[(i + 2) % 5], side * 0.24)
      if (i < 8) block(x + side * 0.75, 6.65 + h * 0.83, z, 1, 0.54, 1.09, i % 2 ? 0x67853c : 0x7f9943)
    }
  block(914.91, 8.59, -215, 0.63, 1.41, 0.99, slate[1], 0.22)
  block(914.38, 7.31, -213.42, 0.56, 1.31, 0.81, slate[2], 0.21)
  block(911.41, 7.2, -213.63, 0.43, 1.67, 0.81, slate[3], -0.26)
  block(912.39, 6.4, -212.2, 0.47, 0.74, 0.69, slate[4])
  ledge.receiveShadow = true
  group.add(ledge)
  // Droplets follow ballistic arcs and dissolve into flat patches of foam.
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xf2ffff }),
    96,
  )
  spray.frustumCulled = false
  group.add(spray)
  const jets = Array.from({ length: 96 }, (_, i) => {
    const x = 910.62 + 4.83 * ((i * 0.381966) % 1),
      z = -211.87 + 0.17 * Math.cos(i * 3)
    return {
      x,
      z,
      y: waterHeight(x, z + 0.8),
      rate: 1.14 + 0.28 * Math.sin(i),
      speed: 1.65 + 0.83 * Math.cos(i * 2.6),
      size: 0.077 + 0.035 * Math.sin(i * 2.34),
    }
  })
  samples?.add(group)
  return (time, [x, z]) => {
    const dist = Math.hypot(x - falls[0], z - falls[1])
    if (dist > 95) {
      if (group.parent) group.removeFromParent()
      return
    }
    if (!group.parent) scene.add(group)
    clock.value = time % 3600
    spray.visible = dist < 38
    if (!spray.visible) return
    jets.forEach(({ x, y, z, rate, speed, size }, i) => {
      const t = (time * rate + i * 0.32) % 1
      const drift = speed * t
      const mist = i % 3 !== 0
      const h = mist ? 0.27 + speed * t - 4.9 * t * t : 0
      const s = size * (mist ? 1 : 3.2) * (1 - t * t)
      dummy.position.set(x + 0.21 * Math.sin(i) * t, y + Math.max(0.073, h), z + drift)
      dummy.scale.set(s * (h > 0 ? 1 : 1.72), s * (h > 0 ? 1 : 0.49), s * (h > 0 ? 1 : 2.18))
      dummy.rotation.set(0, i, 0)
      dummy.updateMatrix()
      spray.setMatrixAt(i, dummy.matrix)
    })
    spray.instanceMatrix.needsUpdate = true
  }
}
