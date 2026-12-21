import * as T from 'three'

// Stable per position. Adding foliage must not advance the placement sequence used
// to identify felled trees, signs and riverbanks in existing saves.
export function variation(x, z) {
  let n = Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function vegetation(mesh) {
  const crown = new T.IcosahedronGeometry(1, 0)
  const bud = new T.OctahedronGeometry(1)
  const bark = new T.CylinderGeometry(0.62, 1, 1, 5, 1, true)
  const twig = new T.CylinderGeometry(0.52, 1, 1, 4, 1, true)
  const spike = new T.ConeGeometry(1, 1, 4, 1, true)
  const up = new T.Vector3(0, 1, 0)
  function blob(g, color, x, y, z, w, h = w, d = w, geometry = crown) {
    const m = mesh(g, geometry, color, x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  function branch(g, color, x, y, z, a, b, c, r) {
    const delta = new T.Vector3(a - x, b - y, c - z)
    const m = blob(
      g,
      color,
      (x + a) / 2,
      (y + b) / 2,
      (z + c) / 2,
      r,
      delta.length(),
      r,
      r < 0.13 ? twig : bark,
    )
    m.quaternion.setFromUnitVectors(up, delta.normalize())
  }
  // Light birches, tall narrow aspens and lower rowans with red berry clusters.
  function tree(g, i) {
    const birch = i === 0,
      aspen = i === 1
    const wood = birch ? 0xece1bd : aspen ? 0x90755a : 0x764229
    const palette = [
      [0x61963a, 0x91bf40, 0xb4d653],
      [0x38825a, 0x68a948, 0x99c74b],
      [0x417f39, 0x779e30, 0xa0bc42],
      [0x296338, 0x569d32, 0x8bc23b],
    ][i]
    const lean = aspen ? 0.04 : 0.145
    branch(g, wood, 0, -0.28, 0, lean, 2.42, 0, 0.16)
    if (birch) {
      for (let j = 0; j < 5; j++) {
        const a = j * 2.36
        blob(
          g,
          0x584f45,
          0.028 + 0.015 * j + Math.cos(a) * 0.131,
          0.26 + 0.215 * j,
          Math.sin(a) * 0.124,
          0.083,
          0.036,
          0.044,
          bud,
        ).rotation.y = -a
      }
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.094 + 0.32,
        r = aspen ? 0.31 : 0.56
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r
      const y = 1.77 + 0.195 * j
      branch(g, wood, 0.06, 1.01 + j * 0.14, 0, x, y, z, 0.077)
      blob(
        g,
        palette[j === 2 ? 1 : 0],
        x,
        y + 0.104,
        z,
        aspen ? 0.398 : 0.616,
        birch ? 0.736 : 0.572,
        0.51,
      ).rotation.y = a
      if (i === 2)
        for (let k = 0; k < 2; k++) {
          const u = a + (k - 0.5) * 0.168
          blob(
            g,
            k === 1 ? 0xef5e27 : 0xc9391f,
            Math.cos(u) * 0.97,
            y - 0.15 + (k % 2) * 0.105,
            Math.sin(u) * 0.97,
            0.104,
            0.107,
            0.095,
            bud,
          )
        }
    }
    blob(
      g,
      palette[1],
      0.045,
      aspen ? 2.44 : 2.27,
      0,
      aspen ? 0.69 : 0.947,
      aspen ? 0.978 : 0.738,
      0.804,
    ).rotation.y = 1
    blob(g, palette[2], lean, aspen ? 3.02 : 2.71, -0.044, 0.594, aspen ? 0.798 : 0.585, 0.59)
  }

  // Two rings of alternating branch tips give the spruce an uneven skirt.
  function tier(radius, height, phase) {
    const vertices = []
    const n = 14
    function point(i) {
      const a = (i * 2 * Math.PI) / n + phase
      const r = radius * (i % 2 ? 0.75 : 1 + 0.065 * Math.sin(i * 2.35))
      return [Math.cos(a) * r, i % 2 ? 0.206 : 0.064 * Math.sin(i * 4 + phase), Math.sin(a) * r]
    }
    for (let i = 0; i < n; i++) {
      const p = point(i),
        q = point(i + 1)
      vertices.push(...q, ...p, 0, height, 0, ...p, ...q, 0, 0.23, 0)
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geom.computeVertexNormals()
    return geom
  }
  function spruce(g, i) {
    if (!i) {
      branch(g, 0x6a4028, 0, -0.32, 0, 0, 4.2, 0, 0.233)
      for (const [j, [radius, base, h, color]] of [
        [1.57, 1.21, 2.21, 0x215e4d],
        [1.344, 2.15, 2.32, 0x267358],
        [1.051, 3.115, 2.306, 0x318361],
        [0.73, 4.18, 2.1, 0x499768],
      ].entries())
        mesh(g, tier(radius, h, j * 0.69), color, 0, base, 0)
      return
    }
    // Pine retains a long section of bare reddish trunk below a broken crown.
    branch(g, 0x8d4c2e, 0, -0.32, 0, 0.057, 3.32, 0, 0.232)
    branch(g, 0xc6703c, 0.057, 3.29, 0, -0.15, 5.202, 0.108, 0.143)
    for (let j = 0; j < 5; j++) {
      const a = j * 2.43,
        x = Math.cos(a) * 0.803,
        z = Math.sin(a) * 0.803,
        y = 3.19 + j * 0.358
      branch(g, 0x965130, 0, y - 0.681, 0, x, y, z, 0.115)
      blob(g, j < 2 ? 0x286545 : 0x438450, x, y + 0.092, z, 0.872, 0.518, 0.762).rotation.y = a
    }
    blob(g, 0x6a9e53, -0.119, 5.126, 0.052, 1.059, 0.68, 0.98)
  }
  function shrub(g, i) {
    const [leaf, light, flower] = [
      [0x397943, 0x7ca936, 0xffb2ad],
      [0x628c37, 0xa6bb3b, 0xfff1cf],
      [0x387c56, 0x6b9a44, 0],
    ][i]
    blob(g, leaf, 0, 0.305, 0.04, 0.61, 0.522, 0.55)
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4,
        x = 0.43 * Math.cos(a),
        z = 0.36 * Math.sin(a)
      const y = 0.196 + 0.105 * j
      blob(g, j % 2 ? light : leaf, x, y, z, 0.435, 0.339, 0.392).rotation.y = a
      if (flower)
        for (let k = 0; k < 2; k++) {
          blob(
            g,
            flower,
            x * 1.46 + k * 0.085,
            y + 0.201 + k * 0.111,
            z * 1.43,
            0.078,
            0.071,
            0.073,
            bud,
          )
        }
    }
  }
  // A single cup of five petals per daisy. Paired faces remain visible overhead and from below.
  function daisy() {
    const flat = []
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5,
        x = Math.cos(a),
        z = Math.sin(a)
      const p = [x * 0.96 - z * 0.49, 0.23, z * 0.96 + x * 0.49],
        q = [x * 0.96 + z * 0.49, 0.23, z * 0.96 - x * 0.49]
      flat.push(0, 0, 0, ...p, ...q, 0, 0, 0, ...q, ...p)
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(flat, 3))
    geom.computeVertexNormals()
    return geom
  }
  const petals = daisy()
  function wildflowers(g, i) {
    const color = [0xfff7da, 0xffba28, 0x9397ed, 0xe87796][i]
    for (let j = 0; j < 4; j++) {
      const a = j * 2.41,
        x = Math.cos(a) * 0.116 * j,
        z = Math.sin(a) * 0.128 * j
      const h = [0.44, 0.34, 0.391, 0.246][j]
      branch(g, 0x4e812e, x, -0.085, z, x, h, z, 0.026)
      const blade = blob(g, j % 2 ? 0x70a137 : 0x4d8c42, x + 0.053, 0.108, z, 0.066, 0.379, 0.064, spike)
      blade.rotation.z = -0.56
      blade.rotation.x = Math.cos(a)
      if (i < 2) {
        blob(g, color, x, h, z, 0.126, 0.089, 0.126, petals).rotation.set(0.37 * Math.cos(a), a, 0.51)
        blob(g, i ? 0xd16a19 : 0xffbc25, x, h + 0.017, z, 0.061, 0.051, 0.061, bud)
      } else {
        for (let k = 0; k < 3; k++) {
          const r = 0.098 - 0.017 * k
          blob(
            g,
            k === 2 ? (i === 2 ? 0xd8c1ff : 0xffb9a5) : color,
            x,
            h + k * 0.088,
            z,
            r,
            0.101,
            r,
            bud,
          )
        }
      }
    }
  }
  return { tree, spruce, shrub, wildflowers }
}
