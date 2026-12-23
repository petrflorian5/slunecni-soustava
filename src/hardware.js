import * as T from 'three'
import {
  V,
  pi,
  clamp,
  geometry as geo,
  bar,
  random,
  drawMap,
  model,
  url,
} from './core'
import { group, cyl, box, steel, engine } from './launch'
const black = 0x181818,
  gold = 0xa36520,
  white = 0xe6e1d9
// Bake repeated fittings and trusses into one draw call per material.
export function batch(root) {
  const bins = new Map()
  for (let item of root.children.slice()) {
    if (
      !item.isMesh ||
      !item.material.isMeshStandardMaterial ||
      item.material.map ||
      item.isInstancedMesh
    )
      continue
    let key =
      item.geometry.type +
      JSON.stringify(item.geometry.parameters) +
      item.material.color.getHex()
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key).push(item)
  }
  for (let list of bins.values())
    if (list.length > 2) {
      let m = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      )
      list.forEach((v, j) => {
        v.updateMatrix()
        m.setMatrixAt(j, v.matrix)
        v.removeFromParent()
      })
      m.castShadow = m.receiveShadow = true
      root.add(m)
    }
}
export function skin(i, cone = false) {
  const rng = random(i + 81)
  let t = drawMap(2048, 1024, (c, w, h) => {
    c.fillStyle = cone ? '#bfbeb6' : i ? '#dddcd5' : '#aaa7a0'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 16; j++) {
      let x = j * 128
      c.fillStyle = j % 2 ? '#ffffff19' : '#51494022'
      c.fillRect(x, 0, 124, h)
      c.strokeStyle = '#363536'
      c.lineWidth = 2
      c.strokeRect(x, 0, 128, h)
      for (let y = 0; y < 1024; y += 19) {
        c.fillStyle = '#484846'
        c.fillRect(x + 6, y, 4, 4)
        c.fillStyle = '#fefefe'
        c.fillRect(x + 5, y, 3, 2)
      }
      if (!cone && j % 4 < 2) {
        c.fillStyle = '#ecebe5'
        c.fillRect(x + 10, 490, 114, 436)
        c.fillStyle = '#9a9b97'
        for (let k = 0; k < 110; k += 5) c.fillRect(x + 12 + k, 497, 1, 415)
      }
    }
    for (let j = 0; j < 130000; j++) {
      c.fillStyle = rng() > 0.5 ? '#07070012' : '#ffffff21'
      c.fillRect(rng() * w, rng() * h, 2, rng() * 22)
    }
    for (let j = 0; j < 4; j++) {
      let x = j * 512 + 213
      c.fillStyle = '#1a2028'
      c.font = 'bold 34px Arial'
      c.fillText(i ? 'ORION' : 'USA', x, cone ? 685 : 365)
      if (!cone) {
        c.fillStyle = '#273e78'
        c.fillRect(x, 393, 80, 55)
        c.fillStyle = 'white'
        c.font = 'bold 24px Arial'
        c.fillText(i ? 'esa' : 'NASA', x + 6, 432)
      }
    }
  })
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 6
  return new T.MeshStandardMaterial({
    map: t,
    bumpMap: t,
    bumpScale: 0.0018,
    metalness: cone ? 0.51 : 0.32,
    roughness: 0.48,
  })
}
let cells
export function wings(g) {
  if (!cells) {
    let m = drawMap(512, 512, (c, w, h) => {
      c.fillStyle = '#b9b9b9'
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 16; j++)
        for (let k = 0; k < 24; k++) {
          c.fillStyle = j % 3 ? '#29354f' : '#213655'
          c.fillRect(j * 32 + 1, k * 21 + 4, 30, 20)
          c.fillStyle = '#b3b7bf'
          c.fillRect(j * 32 + 6, k * 21 + 4, 1, 19)
        }
    })
    m.colorSpace = T.SRGBColorSpace
    m.anisotropy = 8
    cells = new T.MeshStandardMaterial({
      map: m,
      roughness: 0.25,
      metalness: 0.18,
    })
  }
  let list = []
  for (let j = 0; j < 4; j++) {
    let arm = group(g)
    arm.rotation.y = (j + 0.5) * pi * 0.5
    let pivot = group(arm, 2.1, 0, 0)
    list.push(pivot)
    bar(pivot, V(), V(7.05, 0, 0), 0.059, steel)
    for (let k = 0; k < 3; k++) {
      let x = 1.96 + k * 1.95
      box(pivot, 1.93, 0.105, 2.08, x, 0, 0, steel)
      box(pivot, 1.87, 0.114, 2, x, 0, 0, cells)
    }
  }
  return list
}
export async function craft(orion) {
  let g = new T.Group(),
    cm = group(g, 0, 1.84),
    sm = group(g)
  const r = orion ? 2.16 : 1.955
  if (!orion) {
    let hull = await model('columbia', 3.92, null)
    cm.add(hull)
    cm.userData.hull = hull
  } else {
    cyl(cm, 0.98, 2.5, 2.96, 1.57, skin(true, true))
    for (let a of [-0.65, -0.31, 0.31, 0.65]) {
      let q = group(cm)
      q.rotation.y = a
      let w = group(q, 0, 1.96, 1.565)
      w.rotation.x = -0.475
      box(w, 0.485, 0.512, 0.073, 0, 0, 0, steel)
      box(w, 0.385, 0.407, 0.084, 0, 0, 0.03, 0x0b1626)
    }
    cyl(cm, 0.86, 1.01, 0.22, 3.13, steel)
    cyl(cm, 0.82, 0.83, 0.15, 3.27, black)
    for (let j = 0; j < 36; j++)
      geo(
        cm,
        new T.SphereGeometry(0.041, 6, 6),
        steel,
        0.92 * Math.sin((j * pi) / 18),
        3.22,
        0.92 * Math.cos((j * pi) / 18),
      )
  }
  cyl(cm, orion ? 2.505 : r, orion ? 2.45 : r - 0.013, 0.145, 0, 0x342927)
  cyl(sm, r, r, orion ? 3.72 : 4.08, orion ? -0.08 : -0.21, skin(orion))
  for (let y of [1.79, 1.52, -1.89, -1.55, -0.58])
    cyl(sm, r + 0.032, r + 0.032, 0.076, y, steel)
  for (let j = 0; j < 4; j++) {
    let q = group(sm)
    q.rotation.y = j * pi * 0.5 + 0.32
    box(q, 0.42, 0.42, 0.42, 0, 0.82, r + 0.12, gold)
    for (let k = 0; k < 4; k++) {
      let cone = geo(
        q,
        new T.CylinderGeometry(0.13, 0.046, 0.255, 18),
        black,
        0,
        0.82,
        r + 0.18,
      )
      cone.rotation.z = (k * pi) / 2
      cone.translateY(0.28)
    }
    bar(q, V(0.24, -1.85, r), V(0.24, 1.6, r), 0.048, steel)
  }
  if (orion) {
    g.userData.wings = wings(group(sm, 0, -1.26))
    for (let j = 0; j < 8; j++)
      engine(
        sm,
        1.52 * Math.cos((pi * j) / 4),
        -2.44,
        1.52 * Math.sin((pi * j) / 4),
        0.15,
      )
  } else {
    let dish = group(sm, 1.94, -2.36, 0.1)
    dish.rotation.z = -1.24
    bar(dish, V(), V(0, 1.74, 0), 0.055, steel)
    for (let x of [-0.37, 0.37])
      for (let z of [-0.37, 0.37]) {
        let m = geo(
          dish,
          new T.SphereGeometry(0.48, 24, 16, 0, pi * 2, pi * 0.5, pi * 0.5),
          new T.MeshStandardMaterial({ color: 0xbdb6a9, side: T.DoubleSide }),
          x,
          1.47,
          z,
        )
        m.scale.y = 0.39
        bar(dish, V(x, 1.29, z), V(x, 1.74, z), 0.015, black)
      }
  }
  engine(sm, 0, orion ? -3.15 : -4.41, 0, orion ? 0.62 : 1.23)
  batch(cm)
  batch(sm)
  g.userData.cm = cm
  g.userData.sm = sm
  return g
}
export function gantry(pad, i) {
  const gray = 0x8e9097,
    c = i ? gray : 0x9f351e,
    rail = 0xc98920
  const arms = []
  for (let x of [-5, 5])
    for (let z of [-5, 5]) bar(pad, V(x, 0, z), V(x, 112, z), 0.47, c)
  for (let h = 2; h < 112; h += 5.5) {
    box(pad, 11, 0.42, 11, 0, h, 0, c)
    box(pad, 4.6, 4.9, 5.6, 1.45, h + 2.6, -0.3, h % 11 === 2 ? gray : 0x525150)
    for (let j = 0; j < 3; j++)
      bar(
        pad,
        V(-5.4, h + 0.4 + j * 0.34, -5.4),
        V(-5.4, h + 0.4 + j * 0.34, 5.4),
        0.054,
        rail,
      )
    for (let j = 0; j < 4; j++) {
      let x = -4 + j * 2
      box(
        pad,
        1.42,
        0.8,
        1.37,
        x,
        h + 0.61,
        3.6,
        j % 2 === 0 ? 0x747676 : 0x544e47,
      )
      if (j < 3) bar(pad, V(x, h, 5.22), V(x, h + 1.18, 5.22), 0.05, rail)
    }
    for (let s of [-5, 5]) {
      bar(pad, V(s, h, -5), V(s, h + 5.5, 5), 0.17, c)
      bar(pad, V(s, h, 5), V(s, h + 5.5, -5), 0.17, c)
      bar(pad, V(-5, h, s), V(5, h + 5.5, s), 0.17, c)
      bar(pad, V(-5, h, s), V(5, h + 1.1, s), 0.06, rail)
    }
  }
  for (let j = 0; j < 6; j++)
    bar(pad, V(5.38, 1, j - 3), V(5.38, 111, j - 3), 0.12 + j * 0.026, steel)
  for (let h of i
    ? [13, 33, 50, 67, 75, 83, 91]
    : [10, 31, 42, 59, 68, 76, 86, 96, 101]) {
    let arm = group(pad, -5, h, 2)
    arms.push(arm)
    box(arm, 9.6, 0.68, 2.25, -4.8, 0, 0, h > 90 ? white : c)
    for (let z of [-1, 1]) {
      bar(arm, V(0, 1, z), V(-9.45, 1, z), 0.058, rail)
      bar(arm, V(0, 4, z), V(-9.45, 0, z), 0.077, steel)
      for (let x = 0; x < 10; x += 2)
        bar(arm, V(-x, 0, z), V(-x, 1, z), 0.049, white)
    }
    batch(arm)
  }
  box(pad, 54, 6, 42, -16, -3, 0, 0x42454a)
  for (let k = 0; k < 18; k++)
    box(pad, 0.42, 5.8, 42.28, -41 + k * 2.85, -3, 0, 0x75797c)
  box(pad, 11, 4, 11, 0, 114, 0, c)
  if (!i) {
    box(pad, 38, 1, 1.9, -6, 118, 0, rail)
    bar(pad, V(-24, 118, 0), V(1, 124, 0), 0.077, steel)
  }
  for (let x of [-2, 2]) bar(pad, V(x, 116, 2), V(x, 126, 2), 0.079, steel)
  if (i) {
    const peaks = [
      [-113, -42],
      [105, -65],
      [0, 126],
    ]
    for (let [j, [x, z]] of peaks.entries()) {
      const [x2, z2] = peaks[(j + 1) % 3]
      for (let k = 0; k < 8; k++) {
        function point(t) {
          return V(
            x + (x2 - x) * t - 16,
            178 - 16 * t * (1 - t),
            z + (z2 - z) * t,
          )
        }
        bar(pad, point(k / 8), point((k + 1) / 8), 0.065, steel)
      }
      bar(pad, V(x - 16, 145, z), V(1.9 * x - 16, 0, 1.9 * z), 0.062, steel)
    }
  }
  if (i)
    for (let [x, z] of [
      [-113, -42],
      [105, -65],
      [0, 126],
    ]) {
      let mast = group(pad, x - 16, 0, z)
      for (let j = 0; j < 3; j++) {
        let a = (j * 2 * pi) / 3,
          b = ((j + 1) * 2 * pi) / 3
        let dx = 6 * Math.sin(a),
          dz = 6 * Math.cos(a)
        bar(mast, V(dx, 0, dz), V(dx, 150, dz), 0.27, white)
        for (let k = 0; k < 149; k += 10)
          bar(
            mast,
            V(dx, k, dz),
            V(6 * Math.sin(b), k + 10, 6 * Math.cos(b)),
            0.112,
            white,
          )
      }
      for (let h of [25, 75, 125, 149]) {
        cyl(mast, 6.45, 6.45, 0.65, h, 0x71706a)
        cyl(mast, 4.15, 6, 0.86, h - 0.74, steel)
      }
      bar(mast, V(0, 145, 0), V(0, 178, 0), 1.25, white)
      batch(mast)
    }
  batch(pad)
  return arms
}
export function aerial(g, i) {
  let loader = new T.TextureLoader()
  function plane(k, size, h, x, z) {
    let tex = loader.load(url(k + '.webp'), () => window.app?.refresh())
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    let m = geo(
      g,
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({ map: tex }),
      x,
      h,
      z,
    )
    m.rotation.x = -pi / 2
  }
  plane(i ? 'padB' : 'padA', 3221, -2, 0, 0)
  plane('cape', 51531, -3, i ? 1055 : -586, i ? 801 : -1288)
  for (let [x, z] of [
    [85, 64],
    [-72, -91],
    [148, -156],
    [212, -26],
  ]) {
    cyl(g, 8, 8, 16, 6, white, x, z)
    for (let h of [0.3, 4, 8, 12, 14])
      cyl(g, 8.07, 8.07, 0.15, h, 0x8a8683, x, z)
    for (let d of [-1, 1])
      bar(
        g,
        V(x + d * 0.57, 0, z + 8.1),
        V(x + d * 0.57, 15, z + 8.1),
        0.093,
        steel,
      )
    for (let h = 1; h <= 15; h += 0.6)
      bar(g, V(x - 0.57, h, z + 8.1), V(x + 0.57, h, z + 8.1), 0.052, steel)
    bar(g, V(x, 1, z), V(x, 1, 0), 0.55, steel)
    geo(g, new T.SphereGeometry(8, 24, 16), white, x, 14, z).scale.y = 0.38
  }
  let base = geo(g, new T.CylinderGeometry(56, 83, 6, 4), 0x8b8882, 0, 0.25, 0)
  base.scale.z = 0.87
  base.rotation.y = pi / 4
  // Cable trays and service walkways at the edge of the pad.
  for (let x of [-37, 37]) {
    for (let z of [-19, 0, 19]) {
      box(g, 1, 3.2, 16, x, 4.8, z, 0x534f49)
      for (let y of [5, 5.9, 6.8])
        bar(g, V(x, y, z - 8), V(x, y, z + 8), 0.11, 0xe0b05a)
    }
  }
  batch(g)
  for (let j = 0; j < 2; j++) {
    let tank = group(g, j ? 124 : -130, 0, j ? -48 : 78)
    geo(tank, new T.SphereGeometry(11, 28, 21), white, 0, 10, 0)
    for (let x of [-6, 6])
      for (let z of [-6, 6]) bar(tank, V(x, -2, z), V(x, 11, z), 0.42, steel)
  }
}
