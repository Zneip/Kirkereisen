import * as T from 'three'
import { bank, bearing, channel, node, waterLevel } from './hydrology.js'
import { upperReach } from './verdalen.js'
import { ground } from './world.js'

// Keep the river below the road cuts, even beside a bridge in a steep valley.
export function levelAt(x, z) {
  const i = node(x, z)
  const h = waterLevel(i)
  return Math.min(ground(x, z) - 0.03, channel(i) === 3 ? Math.max(h, upperReach(x, z)) : h)
}
function shoreVertex(a, b) {
  if (a.d < 0) return shoreVertex(b, a)
  const t = a.d / (a.d - b.d)
  const x = a.x + (b.x - a.x) * t,
    z = a.z + (b.z - a.z) * t,
    y = a.y + (b.y - a.y) * t
  return { x, z, y, d: 0, wy: Math.min(a.wy, y - 0.03), kind: a.kind, vx: a.vx, vz: a.vz }
}
// At a bank a dry vertex has no water level. Sample the same clipped
// triangle fan that is drawn, especially for ponds high above the fjord.
function clippedHeight(x, z, triangle) {
  const vertices = triangle.map(([a, b]) => ({
    x: a,
    z: b,
    y: ground(a, b),
    wy: levelAt(a, b),
    d: bank(node(a, b)),
  }))
  const pool = []
  for (let i = 0; i < 3; i++) {
    const p = vertices[i],
      q = vertices[(i + 1) % 3]
    if (p.d > 0) pool.push(p)
    if (p.d > 0 !== q.d > 0) pool.push(shoreVertex(p, q))
  }
  for (let i = 2; i < pool.length; i++) {
    const a = pool[0],
      b = pool[i - 1],
      c = pool[i]
    const bx = b.x - a.x,
      bz = b.z - a.z,
      cx = c.x - a.x,
      cz = c.z - a.z
    const det = bx * cz - cx * bz
    const u = ((x - a.x) * cz - (z - a.z) * cx) / det
    const v = ((z - a.z) * bx - (x - a.x) * bz) / det
    if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001) return (1 - u - v) * a.wy + u * b.wy + v * c.wy
  }
}
export function waterHeight(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z),
    u = x - a,
    v = z - b
  if (
    !channel(node(a, b)) ||
    !channel(node(a + 1, b)) ||
    !channel(node(a, b + 1)) ||
    !channel(node(a + 1, b + 1))
  ) {
    const y = clippedHeight(
      x,
      z,
      u + v <= 1
        ? [
            [a, b],
            [a, b + 1],
            [a + 1, b],
          ]
        : [
            [a, b + 1],
            [a + 1, b + 1],
            [a + 1, b],
          ],
    )
    if (y !== undefined) return y
  }
  return u + v <= 1
    ? (1 - u - v) * levelAt(a, b) + u * levelAt(a + 1, b) + v * levelAt(a, b + 1)
    : (u + v - 1) * levelAt(a + 1, b + 1) + (1 - u) * levelAt(a, b + 1) + (1 - v) * levelAt(a + 1, b)
}

// Paint a small seamless tile in memory. Two staggered sampling phases
// advect the same ripples along a varying current without stretching them.
function noiseTile() {
  let seed = 4823
  const values = new Uint8Array(256 * 256)
  for (let j = 0; j < values.length; j++) values[j] = (seed = (seed * 16807) % 2147483647) % 256
  const t = new T.DataTexture(values, 256, 256, T.RedFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

export function waterMaterial() {
  return new T.ShaderMaterial({
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      time: { value: 0 },
      dayTint: { value: new T.Color(0xffffff) },
      grain: { value: noiseTile() },
      takeoff: { value: new T.Vector4(0, 0, 4, 0) },
      landing: { value: new T.Vector4(0, 0, 4, 0) },
      shoal: { value: Array.from({ length: 5 }, () => new T.Vector4()) },
      fishOpacity: { value: new T.Vector3() },
      extraFish: { value: new T.Vector2() },
      ferryPose: { value: new T.Vector4(0, 0, 0, 1) },
      hullScale: { value: 1 },
      wake: { value: 0 },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec4 river;
      varying vec4 reach;
      varying vec3 world;
      void main(){
        reach=river;
        world=position;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D grain;
      uniform vec3 dayTint;
      uniform vec4 takeoff,landing;
      float rings(vec2 p,vec4 eventData){
        float age=eventData.z;
        if(age<0. || age>1.8)return 0.;
        float r=distance(p,eventData.xy);
        float crest=r-eventData.w*(.12+1.36*age-.25*age*age);
        float band=1.-smoothstep(.016,.076,min(abs(crest),abs(crest+.27)));
        return band*(1.-smoothstep(.02,1.77,age))*smoothstep(.0,.215,r);
      }
      uniform float time;
      uniform vec4 shoal[5];
      uniform vec2 extraFish;
      uniform vec3 fishOpacity;
      uniform vec4 ferryPose;
      uniform float hullScale;
      uniform float wake;
      varying vec4 reach;
      varying vec3 world;
      // Local coordinates in body lengths, nose pointing right. Keep the
      // tail beat, fins and soft edges inside the water, below surface glints.
      float silhouette(vec2 p, vec4 pose, float wave, float phase) {
        vec2 d=p-pose.xy;
        float x=dot(d,pose.zw);
        float y=dot(d,vec2(-pose.w,pose.z));
        if(abs(x)>.57 || abs(y)>.34) return 0.;
        float tail=smoothstep(-.1,.52,-x);
        y+=.038*(wave-.5)+.105*tail*sin(phase+x*6.);
        y=abs(y);
        float u=(x-.075)/.416;
        float width=(.122+.038*u)*sqrt(max(0.,1.-u*u));
        float body=min(width-y,.416-abs(x-.075));
        float fins=min(.197-y,.064-abs(x-.16+y*.73));
        float fork=min((-.24-x)*.59-y,x+.42+y*.67);
        float edge=max(body,max(fork,fins));
        return smoothstep(-.035,.024,edge);
      }
      float n(vec2 p){return texture2D(grain,p/256.).r;}
      float ripple(vec2 p,vec2 v){
        return .46*n(p)+.27*(n(p+v)+n(p-v));
      }
      void main(){
        vec2 p=world.xz;
        float stream=clamp(reach.w-2.,0.,1.);
        vec2 drift=mix(vec2(.27,.06),reach.xy,stream);
        vec2 along=normalize(drift+vec2(.001));
        float shelf=1.-smoothstep(.0,2.75,reach.z);
        float slow=n(p*.33+time*.028);
        float stones=n(p*4.)*.65+n(p*2.1)*.35;
        float a=fract(time*.39);
        float b=fract(a+.5);
        vec2 q=p*vec2(2.,3.6)+.32*vec2(slow,n(p*.81));
        vec2 d=drift*vec2(2.,3.6)*(1.4+stream*1.85);
        float wave=mix(ripple(q-d*a,along*.86),ripple(q-d*b,along*.86),abs(2.*a-1.));
        float rim=1.-smoothstep(.00,.16+.09*wave,reach.z);
        vec3 deep=mix(vec3(.014,.202,.325),vec3(.008,.232,.255),stream);
        vec3 water=mix(deep,vec3(.078,.49,.422),shelf*(.56+.5*stones));
        water+=vec3(.028,.055,.077)*(slow-.45)+vec3(.047,.111,.107)*(wave-.5);
        float grazing=1.-max(0.,normalize(cameraPosition-world).y);
        water=mix(water,vec3(.32,.72,.8),.36*grazing*grazing);
        float shadow=0.;
        for(int i=0;i<3;i++){
          if(fishOpacity[i]>0.) {
            float mask=silhouette(p,shoal[i],wave,time*(8.+float(i))+float(i)*2.4);
            shadow=max(shadow,mask*fishOpacity[i]);
          }
        }
        if(extraFish.x>0.) shadow=max(shadow,silhouette(p,shoal[3],wave,time*9.7)*extraFish.x);
        if(extraFish.y>0.) shadow=max(shadow,silhouette(p,shoal[4],wave,time*11.4)*extraFish.y);
        water=mix(water,vec3(.003,.035,.049),shadow*smoothstep(.0,.12,reach.z));
        float glint=smoothstep(.698,.796,wave)*(.35+.65*slow);
        float foam=rim*smoothstep(.29,.7,slow+.4*(wave-.5));
        water=mix(water,vec3(.75,.97,.92),min(.93,glint*.81+foam*.82));
        float ring=rings(p,takeoff)+rings(p,landing);
        water=mix(water,vec3(.87,1.,.98),.93*min(1.,ring));
        // Project the water into ship coordinates. Break the two bow waves
        // and the propeller wash with the same ripples as the fjord.
        vec2 offset=(p-ferryPose.xy)/hullScale;
        if(dot(offset,offset)<576.){
          float aft=dot(offset,ferryPose.zw);
          float across=abs(dot(offset,vec2(ferryPose.w,-ferryPose.z)));
          #ifdef KAYAK
          float beam=2.12*max(.0,1.-.021*aft*aft);
          float edge=max(across-beam,abs(aft)-6.12);
          #else
          float edge=max(across-1.88,abs(aft)-6.12);
          #endif
          water*=.58+.42*smoothstep(.0,.75,edge+.24*(wave-.5));
          if(wake>0. && aft>-6.7){
            float trail=aft+6.5;
            #ifdef KAYAK
            float swell=across-.48-.34*trail+.42*(wave-.5);
            #else
            float swell=across-1.65-.195*trail+.42*(wave-.5);
            #endif
            float crest=(1.-smoothstep(.035,.12+.027*trail,abs(swell)))
              *smoothstep(.0,.87,trail)*(1.-smoothstep(1.,16.,trail));
            float wash=smoothstep(5.95,6.45,aft)*(1.-smoothstep(6.6,19.,aft))
              *(1.-smoothstep(.42,1.04+.106*aft,across+.69*(slow-.5)));
            float spray=(1.-smoothstep(.0,.46,abs(edge)))*smoothstep(2.,6.,abs(aft));
            float churn=smoothstep(.28,.76,wave+.45*(slow-.47));
            water=mix(water,vec3(.72,.97,1.),wake*min(.95,(crest+wash+spray)*(.13+.77*churn)));
          }
        }
        gl_FragColor=vec4(water*dayTint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
}

// Cut wet triangles at the zero contour. The new outer vertices are shared
// by the grass, the stone lip, the vertical wet bank and the water surface.
export function waterTile(scene, mat, land, indices, colors, paint) {
  const points = [],
    attrs = [],
    faces = []
  const nodes = new Map(),
    intersections = new Map()
  function edge(a, b) {
    if (a.d < 0) return edge(b, a)
    const key = a.i * 3000000 + b.i
    if (intersections.has(key)) return intersections.get(key)
    const e = shoreVertex(a, b)
    intersections.set(key, e)
    return e
  }
  function vertex(x, z) {
    const i = node(x, z)
    if (nodes.has(i)) return nodes.get(i)
    const angle = bearing(i)
    const p = {
      i,
      x,
      z,
      y: ground(x, z),
      d: bank(i),
      kind: channel(i),
      wy: levelAt(x, z),
      vx: Math.cos(angle),
      vz: Math.sin(angle),
    }
    nodes.set(i, p)
    return p
  }
  function wet(p) {
    if (p.waterIndex !== undefined) return p.waterIndex
    const i = (p.waterIndex = points.length / 3)
    points.push(p.x, p.wy, p.z)
    attrs.push(p.vx, p.vz, p.d, p.kind)
    return i
  }
  function solid(p, y, c) {
    const i = land.length / 3
    land.push(p.x, y, p.z)
    colors.push(c.r, c.g, c.b)
    return i
  }
  const lip = new T.Color(0xc5af85),
    rock = new T.Color(0x96846e),
    damp = new T.Color(0x587678)
  function dry(p) {
    if (p.landIndex !== undefined) return p.landIndex
    const color = paint(p.x, p.z)
    if (p.d > -0.55) color.lerp(lip, 0.96 + 1.75 * p.d)
    return (p.landIndex = solid(p, p.y, color))
  }
  function polygon(poly, add, list) {
    const a = add(poly[0])
    let prev = add(poly[1])
    for (let i = 2; i < poly.length; i++) {
      const b = add(poly[i])
      list.push(a, prev, b)
      prev = b
    }
  }
  function split(a, b, c) {
    const pool = [],
      turf = [],
      rim = []
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      ;(p.d > 0 ? pool : turf).push(p)
      if (p.d > 0 !== q.d > 0) {
        const e = edge(p, q)
        pool.push(e)
        turf.push(e)
        rim.push(e)
      }
    }
    if (pool.length) polygon(pool, wet, faces)
    if (turf.length) polygon(turf, dry, indices)
    if (rim.length) {
      const [s, t] = rim
      const u = (s.top ??= solid(s, s.y, rock)),
        v = (t.top ??= solid(t, t.y, rock)),
        l = (s.bottom ??= solid(s, s.wy, damp)),
        r = (t.bottom ??= solid(t, t.wy, damp))
      indices.push(u, v, l, l, v, r, l, v, u, r, v, l)
    }
  }
  function cell(x, z) {
    const mid = node(x + 1, z + 1)
    const stride = node(x, z + 1) - node(x, z)
    const k = channel(mid)
    let uniform = true
    for (let j = -1; j <= 1 && uniform; j++)
      for (let i = -1; i <= 1; i++) {
        const idx = mid + i + j * stride
        if (channel(idx) !== k || (k && bank(idx) < 2.98)) {
          uniform = false
          break
        }
      }
    if (uniform && !k) return false
    if (uniform && k !== 3) {
      const a = wet(vertex(x, z)),
        b = wet(vertex(x + 2, z)),
        c = wet(vertex(x, z + 2)),
        d = wet(vertex(x + 2, z + 2))
      faces.push(a, c, b, c, d, b)
    } else {
      const ring = []
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) ring.push(vertex(x + i, z + j))
      for (const n of [0, 1, 3, 4]) {
        split(ring[n], ring[n + 3], ring[n + 1])
        split(ring[n + 3], ring[n + 4], ring[n + 1])
      }
    }
    return true
  }
  function finish() {
    if (!faces.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('river', new T.Float32BufferAttribute(attrs, 4))
    g.setIndex(faces)
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'Vann'
    scene.add(mesh)
  }
  return { cell, finish }
}
