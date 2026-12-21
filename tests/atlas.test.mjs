import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shops } from '../src/market.js'
import { mapView, clusters, targetFor, shopPositions, popupPosition } from '../src/atlas.js'
import {
  destinations as sites,
  ground,
  roadMesh,
  roads,
  surface,
  start,
  landing,
  segments,
} from '../src/world.js'

test('Valg ved kartpunktet holder seg innenfor mobilskjermen og unna kartverktøyene', () => {
  for (const [w, h, safe, tools] of [
    [568, 266, 8, 88], [667, 321, 12, 44], [844, 336, 47, 44], [1366, 640, 14, 46],
  ]) {
    const bounds = { left: safe, top: 7, right: w - safe - tools - 8, bottom: h - 26 }
    for (const [width, height] of [[222,109], [272,119], [316,130]]) {
      for (const x of [1, 28, 0.36*w, w/2, w-110, w-10])
        for (const y of [0, 25, h/2, h-22, h])
          for (const marker of ['pin','inverted','site']) {
            const p = popupPosition([x,y], width, height, bounds, marker)
            assert.ok(p.x >= bounds.left && p.x+width <= bounds.right)
            assert.ok(p.y >= bounds.top && p.y+height <= bounds.bottom)
            const vertical = p.side === 'above' || p.side === 'below'
            assert.ok(p.tip >= 18 && p.tip <= (vertical ? width : height)-18)
            if (vertical && x >= p.x+18 && x <= p.x+width-18)
              assert.equal(p.x+p.tip, x)
          }
    }
  }
  const frame = { left: 14, top: 7, right: 784, bottom: 305 }
  const side = (x, y) => popupPosition([x, y], 272, 119, frame).side
  assert.equal(side(310, 25), 'below')
  assert.equal(side(310, 255), 'above')
  assert.equal(side(15, 150), 'right')
  assert.equal(side(740, 150), 'below')
  assert.equal(side(778, 150), 'left')
  assert.equal(popupPosition([695, 140], 272, 119, { ...frame, bottom: 270 }).side, 'left')
})

test('Alle mål passer i kartet. Zoom holder punktet under fingrene fast, også etter ny størrelse', () => {
  for (const [width, height] of [
    [568, 202],
    [844, 273],
    [1024, 380],
    [1366, 640],
  ]) {
    const view = mapView()
    view.resize(width, height, 12, height < 220 ? 112 : 65)
    for (const s of sites) {
      const [x, y] = view.screen([s.x, s.z])
      assert.ok(x >= 23 && x <= width - 60 && y >= 23 && y <= height - 23, s.name)
    }
    const before = view.screen(start)
    view.zoom(2.3, before)
    assert.ok(Math.hypot(...view.screen(start).map((v, i) => v - before[i])) < 1e-7)
    view.zoom(1, before, [before[0] + 44, before[1] - 23])
    for (const point of [
      [0, 0],
      [width - 1, height - 1],
      [146.75, 109.1],
    ]) {
      const [x, y] = view.screen(view.world(point))
      assert.ok(Math.hypot(x - point[0], y - point[1]) < 1e-7)
    }
    view.zoom(1000)
    assert.ok(view.atMax)
    assert.equal(clusters(view.scale).length, 21)
    view.reset()
    assert.ok(view.atMin)
  }
})
test('Kartet gir seks egne trykkfelt også på små skjermer og ved full zoom', () => {
  for (const [width, height, right] of [
    [568, 192, 119],
    [667, 201, 115],
    [844, 273, 60],
    [1024, 334, 66],
    [1440, 678, 70],
  ]) {
    const view = mapView()
    view.resize(width, height, 12, right)
    for (const target of [null, ...shops]) {
      if (target) view.center([target.x, target.z], 6)
      const centers = clusters(view.scale).map((pts) =>
        view.screen(pts.reduce(([x, z], s) => [x + s.x / pts.length, z + s.z / pts.length], [0, 0])),
      )
      const doors = shops.map((s) => view.screen([s.x, s.z]))
      const points = shopPositions(doors, centers, width - right, height, Math.min(width / 2, 370), 20)
      if (target) assert.ok(points[shops.indexOf(target)])
      else assert.ok(points.every(Boolean))
      for (const point of points) {
        if (!point) continue
        const [x, y] = point
        assert.ok(x >= 23 && x <= width - right - 23 && y >= 23 && y <= height - 23)
        for (const [a, b] of centers) assert.ok(Math.hypot(x - a, y - b) >= 45.99)
        centers.push(point)
      }
    }
  }
})

test('Mål på andre siden av fjorden viser veien til rett ferjekai', () => {
  assert.equal(targetFor(sites[2], start).label, 'Ferje til Ytterøy')
  assert.equal(targetFor(sites[2], landing(1)).label, 'Ytterøy kirke')
  assert.equal(targetFor(sites[0], landing(1)).label, 'Ferje til Levanger')
  const [x, z] = landing(1)
  const point = { x, z, name: 'Kartpunkt', custom: true }
  assert.equal(targetFor(point, start).label, 'Ferje til Ytterøy')
  assert.deepEqual(targetFor(point, landing(1)), { point: [x, z], label: 'Kartpunkt' })
  assert.equal(targetFor({ ...point, x: start[0], z: start[1] }, landing(1)).label, 'Ferje til Levanger')
})
test('Alle veibaner er flate på tvers, med jevn stigning, delte skjøter og fri klaring til terrenget', () => {
  let samples = 0
  for (const { rows } of roadMesh.strips) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i]
      const dx = b.x - a.x,
        dz = b.z - a.z
      assert.ok(Math.abs(b.y - a.y) <= 0.181 * Math.hypot(dx, dz))
      for (const edge of ['left', 'right']) {
        assert.equal(a[edge].y, a.y)
        assert.ok((b[edge].x - a[edge].x) * dx + (b[edge].z - a[edge].z) * dz > 0)
        assert.ok(Math.abs(surface(b[edge].x, b[edge].z) - b.y) < 0.001)
      }
      for (const [u, v, w] of [
        [a.left, a.right, b.left],
        [a.right, b.right, b.left],
      ]) {
        for (let j = 0; j <= 6; j++)
          for (let k = 0; k <= 6 - j; k++) {
            const [x, y, z] = ['x', 'y', 'z'].map(
              (key) => u[key] + ((v[key] - u[key]) * j) / 6 + ((w[key] - u[key]) * k) / 6,
            )
            assert.ok(y - ground(x, z) > 0.02)
            samples++
          }
      }
    }
  }
  assert.ok(samples > 400000)
  for (const s of segments)
    for (let i = 0; i <= s.length; i += 0.12) {
      assert.ok(Number.isFinite(roadMesh.deck(s.x + (i * s.dx) / s.length, s.z + (i * s.dz) / s.length)))
    }
})

test('Begge svingene ved Markabygd og Åsen henger sammen også der ruta går fram og tilbake', () => {
  for (const [x, z1, z2] of [
    [-48, 298, 302],
    [-336, 366, 370],
  ]) {
    const nearby = (z) =>
      roadMesh.strips.filter(({ rows }) => rows.some((p) => Math.hypot(p.x - x, p.z - z) < 1))
    const first = nearby(z1),
      second = nearby(z2)
    assert.equal(first.length, 1)
    assert.equal(second.length, 1)
    assert.equal(first[0], second[0])
    for (const z of [z1, z2]) checkPavement(x, z, 0.6)
  }
})

function checkPavement(x, z, radius) {
  // A centerline test alone misses triangular gaps on the outside of a bend.
  for (let i = 0; i < 48; i++) {
    const angle = (i * Math.PI) / 24
    const u = x + Math.cos(angle) * radius,
      v = z + Math.sin(angle) * radius
    const y = roadMesh.deck(u, v)
    assert.ok(Number.isFinite(y) && y - ground(u, v) > 0.02, 'Hull ved ' + x + ', ' + z)
    assert.ok(Math.abs(surface(u, v) - y) < 0.001)
  }
}

test('Alle gjennomgående veipunkter har sammenhengende dekke og begge veikantene svinger gradvis', () => {
  const neighbors = new Map()
  for (const path of roads)
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        key = p.join()
      if (!neighbors.has(key)) neighbors.set(key, { p, branches: new Set() })
      for (const q of [path[i - 1], path[i + 1]])
        if (q && q.join() !== key) neighbors.get(key).branches.add(q.join())
    }
  for (const { p, branches } of neighbors.values()) if (branches.size >= 2) checkPavement(...p, 0.32)
  for (const { rows } of roadMesh.strips)
    for (const edge of ['left', 'right']) {
      for (let i = 2; i < rows.length; i++) {
        const a = rows[i - 2][edge],
          b = rows[i - 1][edge],
          c = rows[i][edge]
        const turn = Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x)
        assert.ok(Math.cos(turn) >= Math.cos(Math.PI / 24) - 1e-8)
      }
    }
})

test('Yttersiden av skarpe svinger og kryss har samme ganghøyde helt ut til buen', () => {
  assert.ok(roadMesh.joins.length > 0)
  for (const { center, rim } of roadMesh.joins) {
    for (let i = 1; i < rim.length; i++) {
      const a = rim[i - 1],
        b = rim[i]
      for (const p of [a, b, { x: (center.x + a.x + b.x) / 3, z: (center.z + a.z + b.z) / 3 }]) {
        assert.ok(Math.abs(roadMesh.deck(p.x, p.z) - center.y) < 1e-6)
        assert.ok(center.y - ground(p.x, p.z) > 0.02)
      }
    }
  }
})
