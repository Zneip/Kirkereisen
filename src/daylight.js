import * as T from 'three'

export const daylightSeconds = 15 * 60
export const cycleSeconds = daylightSeconds + 5 * 60
export const readTime = (n) => (Number.isFinite(n) && n >= 0 && n < cycleSeconds ? n : 0)
export function phase(t) {
  if (t >= 1160) return 'Morgengry'
  if (t >= daylightSeconds) return 'Natt'
  if (t >= 840) return 'Kveld'
  if (t >= 720) return 'Solnedgang'
  return t < 100 ? 'Morgen' : 'Dag'
}

// Time, zenith, horizon, skylight, sunlight, water, diffuse and direct
// intensities, sun elevation, star visibility. Night keeps diffuse light
// on every face so the valley, paths and fishing spots stay legible.
const keys = [
  [0, 0x72c3f2, 0xffe1b1, 0xfff2e3, 0xffda9c, 0xffebdd, 1.92, 2.15, 0.39, 0],
  [120, 0x50b7ee, 0xafe0ed, 0xfff6e5, 0xffefd6, 0xffffff, 1.92, 2.25, 0.82, 0],
  [680, 0x50b7ee, 0xafe0ed, 0xfff6e5, 0xffefd6, 0xffffff, 1.92, 2.25, 0.82, 0],
  [787, 0x558acb, 0xffc58a, 0xffe7da, 0xffbc73, 0xffd2b6, 1.77, 2.43, 0.22, 0],
  [838, 0x514180, 0xff997a, 0xffc5bc, 0xff8c49, 0xd292ac, 1.62, 2.12, 0.055, 0.05],
  [870, 0x2e326b, 0xc584a5, 0xbebcea, 0xffad87, 0xab8ec5, 1.53, 0.92, -0.08, 0.4],
  [900, 0x101b45, 0x617eac, 0xa8c6ff, 0xaccbff, 0x779ada, 1.44, 0.95, -0.28, 1],
  [1120, 0x101b45, 0x617eac, 0xa8c6ff, 0xaccbff, 0x779ada, 1.44, 0.95, -0.28, 1],
  [1160, 0x343f77, 0xd499a6, 0xebc8db, 0xffb687, 0xc69abd, 1.63, 1.18, 0.04, 0.16],
  [1200, 0x72c3f2, 0xffe1b1, 0xfff2e3, 0xffda9c, 0xffebdd, 1.92, 2.15, 0.39, 0],
].map((row) => row.map((v, i) => (i > 0 && i < 6 ? new T.Color(v) : v)))

function skyDome(horizon, light) {
  const material = new T.ShaderMaterial({
    depthWrite: false,
    side: T.BackSide,
    uniforms: {
      horizon: { value: horizon },
      topColor: { value: new T.Color() },
      disc: { value: light },
      stars: { value: 0 },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      uniform vec3 topColor, horizon, disc;
      uniform float stars;
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        float h = smoothstep(-.05,.55,d.y);
        vec3 col = mix(horizon,topColor,sqrt(h));
        float r = length(d-disc);
        float glow = exp(-r*4.) * (1.-smoothstep(.05,.8,disc.y)) * (1.-stars);
        col += vec3(1.,.39,.11)*glow*.72;
        col = mix(col,vec3(1.,.95,.72),1.-smoothstep(.044,.048,r));
        if (stars > .01 && d.y > .01) {
          vec2 p = d.xz/(1.+d.y)*132.;
          float seed = fract(sin(dot(floor(p),vec2(12.9898,78.233))) * 43758.5453);
          float spot = 1.-smoothstep(.015,.17,length(fract(p)-.5));
          col += stars * h * spot * smoothstep(.965,.999,seed);
          float moon = length(d-normalize(vec3(-.53,.38,-.76)));
          col += stars*vec3(.79,.88,1.)*(.16*exp(-14.*moon)+1.-smoothstep(.039,.043,moon));
        }
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 16), material)
  mesh.frustumCulled = false
  mesh.renderOrder = 100
  return mesh
}

export function daylight(scene, sun, ambient, water, onMorning) {
  const direction = new T.Vector3()
  const sky = skyDome(scene.fog.color, direction)
  scene.add(sky)
  let time = 0
  function update(dt, [x, z], floor, camera) {
    const elapsed = time + dt
    time = elapsed % cycleSeconds
    if (elapsed >= cycleSeconds) onMorning?.(Math.floor(elapsed / cycleSeconds))
    const i = keys.findIndex((row) => row[0] > time)
    const a = keys[i - 1],
      b = keys[i]
    const f = T.MathUtils.smoothstep(time, a[0], b[0])
    const mix = (k) => T.MathUtils.lerp(a[k], b[k], f)
    const blend = (out, k) => out.lerpColors(a[k], b[k], f)
    const u = sky.material.uniforms
    sky.visible = camera.isPerspectiveCamera
    blend(u.topColor.value, 1)
    scene.background.copy(blend(scene.fog.color, 2))
    blend(ambient.color, 3)
    blend(sun.color, 4)
    blend(water.uniforms.dayTint.value, 5)
    ambient.intensity = mix(6)
    sun.intensity = mix(7)
    u.stars.value = mix(9)
    const bearing = (time <= 900 ? time / 900 : 1 + (time - 900) / 300) * Math.PI
    const altitude = mix(8)
    direction.set(
      Math.cos(bearing) * Math.cos(altitude),
      Math.sin(altitude),
      Math.sin(bearing) * Math.cos(altitude),
    )
    sun.target.position.set(x, floor, z)
    sun.position.copy(direction)
    sun.position.y = Math.max(0.26, altitude)
    sun.position.lerp(moonlight, mix(9)).setLength(33).add(sun.target.position)
  }
  const moonlight = new T.Vector3(-0.53, 0.65, -0.76)
  return {
    update,
    get time() {
      return time
    },
    restore(value) {
      time = readTime(value)
    },
    morning() {
      time = 0
      onMorning?.(1)
    },
  }
}
