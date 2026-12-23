import * as T from 'three'
import {
  V,
  model,
  bytes,
  url,
  clamp,
  geometry,
  random,
  drawMap,
  bar,
  pi,
} from './core'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
export const local = new T.Scene(),
  sun = new T.DirectionalLight(0xfffaf3, 4),
  camera = new T.PerspectiveCamera(42, 1, 0.02, 3200)
export async function land() {
  let [lm, man] = await Promise.all([model('lm', 7.04), model('suit', 1.9)])
  local.add(lm, man)
  man.position.set(-4.5, 0, 3)
  let dem = await bytes('nac.dem'),
    img = new Image()
  img.src = url('regolith.webp')
  await img.decode()
  let surface = drawMap(1000, 562, (c) => c.drawImage(img, 0, 0))
    .image.getContext('2d')
    .getImageData(0, 0, 1000, 562).data
  let rng = random(),
    noise = new ImprovedNoise(),
    f = (x, z) => noise.noise(x, z, 38.2)
  let foil = drawMap(512, 512, (c, w, h) => {
    let d = c.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      let x = i % w,
        y = (i / w) | 0,
        t = 0
      for (let s = 2; s < 65; s *= 2) t += Math.abs(f(x / s, y / s)) * s ** 0.67
      let u = 35 + 13 * t
      d.data.set([u, u, u, 255], i * 4)
    }
    c.putImageData(d, 0, 0)
  })
  const gold = new T.MeshStandardMaterial({
    color: 0xeb9338,
    metalness: 0.61,
    roughness: 0.27,
    bumpMap: foil,
    bumpScale: 0.37,
    map: foil,
  })
  let env = drawMap(512, 256, (c, w, h) => {
    c.fillStyle = '#77716c'
    c.fillRect(0, h / 2, w, h / 2)
    c.fillStyle = '#ffffff'
    c.fillRect(220, 96, 26, 22)
    c.fillRect(62, 115, 53, 60)
  })
  env.mapping = T.EquirectangularReflectionMapping
  local.environment = env
  local.environmentIntensity = 0.25
  lm.traverse((m) => {
    if (!m.isMesh) return
    let mat = m.material
    if (mat.name.startsWith('blinn1S') || mat.name.startsWith('blinn9S')) {
      m.material = gold
      let g = (m.geometry = m.geometry.index
          ? m.geometry.toNonIndexed()
          : m.geometry),
        p = g.attributes.position,
        uv = []
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        uv.push(x * 1.6 + z * 0.91, y * 1.73 - z * 0.54 + x * 0.43)
      }
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    } else {
      mat.metalness = 0.42
      mat.roughness = 0.54
    }
    if (m.name === 'pPlane2' || m.name === 'pPlane1') m.visible = false
  })
  man.position.set(8.61, height(8.61, 29.93), 29.93)
  // The Smithsonian scan already has the sleeves lowered.
  man.rotation.y = 3.12
  man.rotation.z = 0.104
  man.traverse((m) => {
    if (m.isMesh) {
      m.material.roughness = 0.9
      m.material.metalness = 0.025
      m.material.color.setRGB(1.23, 1.35, 1.53)
    }
  })
  const plss = new T.Group()
  local.add(plss)
  plss.position.copy(man.position)
  plss.rotation.copy(man.rotation)
  let cover = new T.MeshStandardMaterial({
    color: 0xf9f8f6,
    map: foil,
    bumpMap: foil,
    bumpScale: 0.0018,
  })
  const backpack = (w, h, d, x, y, z, mat) =>
    geometry(plss, new T.BoxGeometry(w, h, d), mat, x, y, z)
  backpack(0.46, 0.79, 0.205, 0, 1.205, -0.255, cover)
  backpack(0.444, 0.205, 0.211, 0, 1.716, -0.257, cover)
  for (let y of [0.975, 1.555, 1.664, 1.786]) {
    backpack(0.463, 0.016, 0.218, 0, y, -0.254, 0xe5e3db)
  }
  for (let x of [-0.205, 0.205]) {
    bar(plss, V(x, 0.83, -0.364), V(x, 1.59, -0.364), 0.009, 0xcac8c0)
    for (let i = 0; i < 5; i++)
      backpack(0.026, 0.02, 0.018, x, 0.922 + i * 0.144, -0.37, 0x848078)
  }
  bar(plss, V(-0.16, 1.813, -0.23), V(-0.15, 2.035, -0.217), 0.003, 0xcccccc)
  let label = drawMap(384, 210, (c) => {
    c.fillStyle = '#eeeae1'
    c.fillRect(0, 0, 384, 210)
    c.fillStyle = '#171718'
    c.textAlign = 'center'
    c.font = 'bold 34px Arial'
    c.fillText('OXYGEN', 192, 60)
    c.font = 'bold 24px Arial'
    c.fillText('PURGE SYSTEM', 192, 97)
    for (let i = 0; i < 8; i++)
      c.fillRect(32, 122 + i * 9, 292 - (i % 3) * 15, 4)
  })
  geometry(
    plss,
    new T.PlaneGeometry(0.31, 0.142),
    new T.MeshStandardMaterial({ map: label }),
    0,
    1.721,
    -0.366,
  ).rotation.y = pi
  let flag = drawMap(512, 270, (c) => {
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? 'white' : '#ae1324'
      c.fillRect(0, (270 * i) / 13, 512, 22)
    }
    c.fillStyle = '#112449'
    c.fillRect(0, 0, 210, 146)
    c.fillStyle = 'white'
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 6 - (i % 2); j++)
        c.fillRect(12 + 35 * j + (i % 2) * 17, 6 + i * 16, 7, 7)
  })
  flag.colorSpace = T.SRGBColorSpace
  const fm = new T.MeshStandardMaterial({ map: flag, side: T.DoubleSide }),
    fg = new T.PlaneGeometry(1.47, 0.85, 60, 30)
  for (let i = 0; i < fg.attributes.position.count; i++) {
    let p = fg.attributes.position,
      x = p.getX(i),
      y = p.getY(i)
    p.setZ(i, 0.095 * Math.sin(20 * x + 3 * y) + 0.028 * f(x * 12, y * 5))
  }
  fg.computeVertexNormals()
  bar(local, V(-3.6, -0.5, 3), V(-3.6, 2.4, 3), 0.018, 0xaaaaaa)
  geometry(local, fg, fm, -4.33, 1.96, 3)
  geometry(
    local,
    new T.PlaneGeometry(0.61, 0.32),
    fm,
    1.57,
    1.77,
    1.57,
  ).rotation.y = pi / 4
  let steel = new T.MeshStandardMaterial({
      color: 0xb3aea6,
      metalness: 0.65,
      roughness: 0.36,
    }),
    black = new T.MeshStandardMaterial({ color: 0x151619, roughness: 0.66 })
  let hatch = geometry(
    local,
    new T.BoxGeometry(0.85, 0.76, 0.048),
    steel,
    0.05,
    4.07,
    1.9,
  )
  const plate = drawMap(512, 512, (c) => {
    c.fillStyle = '#9d9c99'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 60000; j++) {
      c.fillStyle = rng() > 0.5 ? '#00000012' : '#ffffff21'
      c.fillRect(rng() * 512, rng() * 512, rng() * 14, 0.8)
    }
    c.strokeStyle = '#282828'
    c.lineWidth = 8
    c.strokeRect(12, 12, 488, 488)
    c.font = 'bold 34px Arial'
    c.fillStyle = 'black'
    c.fillText('EAGLE   •   LM-5', 125, 85)
    c.fillStyle = '#89220a'
    c.fillText('OPEN  ➞', 175, 355)
  })
  geometry(
    local,
    new T.PlaneGeometry(0.81, 0.71),
    new T.MeshStandardMaterial({ map: plate }),
    0.05,
    4.07,
    1.927,
  )
  bar(local, V(-0.09, 4, 1.97), V(0.19, 4, 1.97), 0.028, black)
  for (let s of [-1, 1]) {
    let win = new T.BufferGeometry()
    win.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0.05 + 0.19 * s,
          5.25,
          2.18,
          0.05 + 0.98 * s,
          5.2,
          1.91,
          0.05 + 0.32 * s,
          4.68,
          2.21,
        ],
        3,
      ),
    )
    win.computeVertexNormals()
    geometry(
      local,
      win,
      new T.MeshStandardMaterial({
        color: 0x080c10,
        roughness: 0.08,
        metalness: 0.74,
        side: T.DoubleSide,
      }),
    )
    for (let j = 0; j < 3; j++)
      bar(
        local,
        V().fromBufferAttribute(win.attributes.position, j),
        V().fromBufferAttribute(win.attributes.position, (j + 1) % 3),
        0.023,
        steel,
      )
  }
  let rivets = new T.InstancedMesh(
    new T.SphereGeometry(0.011, 32, 22),
    steel,
    60,
  )
  for (let i = 0; i < 60; i++) {
    let x = (i % 15) * 0.053 - 0.37
    let y = Math.floor(i / 15)
    rivets.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        y < 2 ? x : y === 2 ? -0.34 : 0.44,
        y < 2 ? 3.72 + y * 0.7 : 4.07 + (x - 0.05) * 0.83,
        1.931,
      ),
    )
  }
  local.add(rivets)
  let scratches = drawMap(512, 512, (c) => {
    c.fillStyle = '#b8b8b8'
    c.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 9500; k++) {
      let x = rng() * 512,
        y = rng() * 512,
        h = rng()
      c.strokeStyle = h > 0.5 ? '#fbf8f64f' : '#10101063'
      c.lineWidth = rng() * 1.5
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + rng() * 35, y + 1 + rng() * 1.8)
      c.stroke()
    }
  })
  let washer = new T.MeshStandardMaterial({
    color: 0xb1b1ac,
    roughness: 0.43,
    metalness: 0.65,
    bumpMap: scratches,
    bumpScale: 0.0018,
    map: scratches,
  })
  let pin = new T.MeshStandardMaterial({
    color: 0xe9e6d9,
    roughness: 0.39,
    metalness: 0.59,
    map: scratches,
    bumpMap: scratches,
    bumpScale: 0.00052,
  })
  let ring = new T.InstancedMesh(
    new T.TorusGeometry(0.012, 0.002, 12, 44),
    washer,
    60,
  )
  for (let i = 0; i < 60; i++) {
    let mx = new T.Matrix4()
    rivets.getMatrixAt(i, mx)
    ring.setMatrixAt(i, mx)
  }
  rivets.material = pin
  local.add(ring)
  // EASEP passive seismic experiment. The footprint and equipment layout are estimates.
  let instrument = new T.Group()
  local.add(instrument)
  instrument.position.set(9.95, height(9.95, 29.0) + 0.04, 29.0)
  instrument.rotation.y = 0.28
  const cells = drawMap(384, 256, (c, w, h) => {
    c.fillStyle = '#eeeae5'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 12; j++) {
        c.fillStyle = i % 4 ? '#393e49' : '#545864'
        c.fillRect(i * 23 + 9, j * 20 + 8, 22, 18)
      }
  })
  cells.colorSpace = T.SRGBColorSpace
  let glass = new T.MeshStandardMaterial({
    map: cells,
    metalness: 0.38,
    roughness: 0.31,
    side: T.DoubleSide,
  })
  const box = (w, h, d, x, y, z, mat) =>
    geometry(instrument, new T.BoxGeometry(w, h, d), mat, x, y, z)
  box(0.76, 0.089, 0.51, 0, 0.087, 0, gold)
  box(0.782, 0.022, 0.536, 0, 0.147, 0, steel)
  const copper = new T.MeshStandardMaterial({
    color: 0xc2744c,
    metalness: 0.48,
    roughness: 0.37,
  })
  for (let i = 0; i < 3; i++)
    geometry(
      instrument,
      new T.CylinderGeometry(0.197, 0.197, i === 1 ? 0.26 : 0.03, 32),
      i === 1 ? copper : steel,
      -0.09,
      0.18 + i * 0.143,
      0,
    )
  for (let j = 0; j < 20; j++) {
    let a = (j * pi) / 10,
      x = -0.09 + 0.198 * Math.sin(a),
      z = 0.198 * Math.cos(a)
    bar(instrument, V(x, 0.18, z), V(x, 0.459, z), 0.004, steel)
  }
  for (let side of [-1, 1]) {
    let x = side * 0.91
    for (let z of [-0.25, 0.25]) {
      bar(instrument, V(x, 0.185, z), V(side * 0.32, 0.12, z), 0.014, steel)
      bar(
        instrument,
        V(x, 0.185, z),
        V(side * 1.14, 0.36, z - 0.12),
        0.009,
        steel,
      )
    }
    let panel = geometry(
      instrument,
      new T.PlaneGeometry(0.61, 0.55),
      glass,
      x,
      0.211,
      0,
    )
    panel.rotation.x = -pi * 0.31
    for (let z of [-0.23, 0.23])
      bar(
        instrument,
        V(side * 0.3, 0.1, z),
        V(side * 0.34, -0.065, z),
        0.018,
        black,
      )
  }
  box(0.1, 0.42, 0.13, 0.187, 0.36, 0, steel)
  bar(instrument, V(0.19, 0.56, 0), V(-0.07, 1.08, 0), 0.017, 0xeeeeee)
  bar(instrument, V(0.19, 0.16, 0), V(0.19, 0.68, 0), 0.023, 0xffffff)
  let dish = geometry(
    instrument,
    new T.ConeGeometry(0.15, 0.16, 18, 1, true),
    steel,
    -0.105,
    0.784,
    0.02,
  )
  dish.rotation.z = -1.05
  let wire = [
    V(0.22, 0.15, 0),
    V(0.52, 0.01, -0.4),
    V(0.8, -0.028, -0.8),
    V(0.78, -0.038, -1.7),
    V(1.31, -0.053, -2.36),
  ]
  geometry(
    instrument,
    new T.TubeGeometry(new T.CatmullRomCurve3(wire), 48, 0.011, 5),
    0xa64228,
  )
  geometry(
    local,
    new T.CylinderGeometry(0.001, 0.001, 0.0006, 16),
    washer,
    0.44,
    4.0289,
    1.9419,
  ).rotation.x = pi / 2

  for (let i = 0; i < 8; i++) {
    let side = new T.Group()
    local.add(side)
    side.rotation.y = (i * pi) / 4
    for (let j = 0; j < 4; j++) {
      let panel = geometry(
        side,
        new T.BoxGeometry(0.417, 1.79, 0.042, 8, 28, 1),
        i % 2 === 0 && j % 3 === 0 ? black : gold,
        -0.645 + j * 0.43,
        2.25,
        2.142,
      )
      let p = panel.geometry.attributes.position
      for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) + rng() * 0.024)
      panel.geometry.computeVertexNormals()
    }
    bar(side, V(-0.845, 2.98, 2.196), V(0.845, 2.98, 2.196), 0.024, black)
    bar(side, V(-0.845, 1.38, 2.196), V(0.845, 1.38, 2.196), 0.018, steel)
  }
  const boot = drawMap(64, 128, (c) => {
    c.fillStyle = '#494749'
    c.beginPath()
    c.roundRect(2, 1, 60, 126, 21)
    c.fill()
    c.fillStyle = '#938e85'
    for (let i = 0; i < 9; i++) c.fillRect(6, 9 + i * 13, 52, 5)
  })
  const bootMat = new T.MeshBasicMaterial({
    map: boot,
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
  })
  for (let i = 0; i < 104; i++) {
    let a = (i / 33) * 2.7,
      x = -2 + 2.25 * Math.cos(a) + (i % 2 ? 0.1 : -0.1),
      z = 3.98 + Math.sin(a) * 2.09
    if (i >= 34) {
      let u = (i - 34) / 69
      x = 8.61 * u + 0.38 * Math.sin(10 * u) + (i % 2 ? 0.13 : -0.13)
      z = 5.5 + 24.43 * u
      a = -0.34
    }
    let m = geometry(
      local,
      new T.PlaneGeometry(0.15, 0.31),
      bootMat,
      x,
      height(x, z) + 0.032,
      z,
    )
    m.castShadow = false
    m.rotation.order = 'YXZ'
    m.rotation.set(-pi / 2, -a + 0.2 * rng(), 0)
  }
  function nac(x, z) {
    return (
      Math.floor(clamp(500 + x * 2, 0, 999)) +
      1000 * Math.floor(clamp(281 + z * 2, 0, 561))
    )
  }
  function height(x, z) {
    let distance = Math.hypot(x, z),
      k =
        clamp((distance - 4.9) / 4) *
        clamp((135 - Math.abs(z)) * 0.05) *
        clamp((245 - Math.abs(x)) * 0.05)
    let terrain = (dem[nac(x, z)] - 128) / 38
    let h = 0
    for (let s = 16; s > 0.07; s *= 0.5) h += s * 0.077 * f(x / s, z / s)
    return (
      terrain * k +
      h * clamp((distance - 4.5) * 0.09) * (1 - 0.91 * k) -
      0.005 +
      0.036 * f(x * 5, z * 5)
    )
  }
  const ground = new T.PlaneGeometry(1, 1, 238, 238).rotateX(-pi / 2),
    p = ground.attributes.position
  let rgb = []
  for (let i = 0; i < p.count; i++) {
    let q = (v) =>
        v * 42 * (1 + Math.pow(v * 2, 2) * 5 + Math.pow(v * 2, 10) * 64),
      x = q(p.getX(i)),
      z = q(p.getZ(i))
    p.setXYZ(i, x, height(x, z), z)
    let a = surface[nac(x, z) * 4] / 175
    rgb.push(a, a, a)
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  for (let i = 0; i < p.count; i++)
    ground.attributes.uv.setXY(i, p.getX(i) / 80, p.getZ(i) / 80)
  ground.computeVertexNormals()
  let map = drawMap(1024, 1024, (ctx, w, h) => {
    let img = ctx.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      let x = i % w,
        y = (i / w) | 0,
        val =
          165 +
          rng() * 77 +
          f(x / 2, y / 2) * 140 +
          f(x / 7, y / 7) * 130 +
          f(x / 30, y / 30) * 61
      img.data.set([val, val, val, 255], 4 * i)
    }
    ctx.putImageData(img, 0, 0)
  })
  map.repeat.set(5, 5)
  map.anisotropy = 4
  geometry(
    local,
    ground,
    new T.MeshStandardMaterial({
      color: 0xbdb9b7,
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: 0.062,
    }),
  )
  let rock = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshStandardMaterial({ color: 0x807b78, flatShading: true }),
    4000,
  )
  rock.castShadow = rock.receiveShadow = true
  for (let i = 0; i < 4000; i++) {
    let o = new T.Object3D(),
      x = rng() * 50 - 25,
      z = rng() * 50 - 25,
      r = 0.009 + 0.12 * rng() ** 8
    if (i >= 1700) {
      x = 9 + 18 * (rng() - 0.5)
      z = 27 + 24 * (rng() - 0.5)
      r = 0.006 + 0.059 * rng() ** 8
    }
    o.position.set(x, height(x, z), z)
    o.scale.set(r, r * 0.6, r * 1.1)
    o.rotation.set(rng(), rng() * 7, rng())
    o.updateMatrix()
    rock.setMatrixAt(i, o.matrix)
  }
  local.add(rock)
  sun.position.set(45, 12, -9)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, {
    top: 12,
    bottom: -12,
    left: -41,
    right: 12,
    far: 90,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.0001
  rigEagle(lm, man)
  local.add(sun, new T.HemisphereLight(0xddedff, 0xd7bda2, 0.115))
}

// Group the NASA lander meshes in local metres for descent and ascent.
// Surface equipment stays on the terrain when the upper stage lifts off.
export function rigEagle(lm, man) {
  local.updateMatrixWorld(true)
  let lower = new T.Group(),
    upper = new T.Group(),
    eva = new T.Group()
  let objects = []
  lm.traverse((o) => {
    if (o.isMesh) objects.push(o)
  })
  for (let o of local.children.slice()) {
    if (o === lm || o.isLight || o === sun) continue
    let b = new T.Box3().setFromObject(o, true),
      v = b.getCenter(V())
    if (
      o === man ||
      o.material?.transparent ||
      (Math.hypot(v.x, v.z) > 3.3 && b.getSize(V()).x < 14)
    )
      eva.attach(o)
    else if (b.getSize(V()).x < 12) objects.push(o)
  }
  for (let o of objects) {
    let c = new T.Box3().setFromObject(o, true).getCenter(V())
    ;(c.y > 3.32 ? upper : lower).attach(o)
  }
  local.add(lower, upper, eva)
  local.userData.rig = { lower, upper, eva }
}
export function moveEagle(t, h) {
  let rig = local.userData.rig
  if (!rig) return
  let { lower, upper, eva } = rig
  lower.position.y = t < 369940 ? h : 0
  upper.position.y = h
  eva.visible = t >= 393840
  if (h !== rig.last || eva.visible !== rig.shown) local.userData.light = -150
  rig.last = h
  rig.shown = eva.visible
}
