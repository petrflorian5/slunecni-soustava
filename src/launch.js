import { gantry, wings, batch } from './hardware'
import * as T from 'three'
import {
  V,
  pi,
  clamp,
  geometry as geo,
  bar,
  random,
  drawMap,
  renderer,
} from './core'
import { profile } from './profile'
import { state as s, position, up } from './data'
export const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export const cyl = (g, r, b, h, y, m, x = 0, z = 0) =>
  geo(g, new T.CylinderGeometry(r, b, h, 64), m, x, y, z)
export const box = (g, w, h, d, x, y, z, m) =>
  geo(g, new T.BoxGeometry(w, h, d), m, x, y, z)
export const steel = new T.MeshStandardMaterial({
  color: 0xbebdc0,
  roughness: 0.31,
  metalness: 0.65,
})
const dark = 0x23252b,
  white = 0xebe9e0
function coating(kind, h, r) {
  let rng = random(1234)
  let m = drawMap(1024, 2048, (c, w, H) => {
    let brown = kind === 'core'
    c.fillStyle = brown ? '#c16d2e' : '#f3f2ea'
    c.fillRect(0, 0, w, H)
    for (let j = 0; j < 62000; j++) {
      c.fillStyle = rng() > 0.5 ? '#240f0219' : '#ffffff21'
      c.fillRect(rng() * w, rng() * H, 1 + rng() * 6, rng() * 7)
    }
    for (let y = 0; y < H; y += H / (h / 2.5)) {
      c.fillStyle = '#50453744'
      c.fillRect(0, y, w, 3)
      c.fillStyle = '#ffffff88'
      c.fillRect(0, y + 3, w, 2)
    }
    for (let j = 0; j < 24; j++) {
      c.fillStyle = '#18181122'
      c.fillRect((j * w) / 24, 0, 1.3, H)
    }
    let sat = kind === 'S-IC' || kind === 'S-II' || kind === 'S-IVB'
    c.fillStyle = '#111119'
    if (sat) {
      for (let j = 0; j < 8; j += 2) {
        c.fillRect(j * 128, 0, 128, kind === 'S-IC' ? 370 : 215)
        c.fillRect(j * 128, kind === 'S-IC' ? 1230 : 1740, 128, 850)
      }
      c.fillRect(0, 0, w, 55)
      c.fillRect(0, 2000, w, 48)
    }
    if (kind === 'SRB')
      for (let j of [9, 20, 45, 65, 84, 95]) c.fillRect(0, (H * j) / 100, w, 12)
    for (let j = 0; j < 4; j++) {
      let x = j * 256 + 122
      c.textAlign = 'center'
      let label =
        kind === 'S-IC'
          ? 'USA'
          : kind === 'S-II'
            ? 'UNITED STATES'
            : brown
              ? 'SLS'
              : ''
      c.fillStyle = brown ? '#ffffff' : '#ab2820'
      c.font = '900 ' + (kind === 'S-II' ? 58 : 98) + 'px Arial'
      for (let i = 0; i < label.length; i++)
        c.fillText(label[i], x, 540 + i * (kind === 'S-II' ? 85 : 130))
      if (kind === 'S-IC' || brown || kind === 'SRB') {
        c.save()
        c.translate(x, 1050)
        c.scale(1, (2 * pi * r * 2) / h)
        for (let l = 0; l < 13; l++) {
          c.fillStyle = l % 2 ? 'white' : '#ae2727'
          c.fillRect(-53, l * 4.6, 106, 5)
        }
        c.fillStyle = '#233865'
        c.fillRect(-53, 0, 46, 33)
        for (let l = 0; l < 30; l++) {
          c.fillStyle = 'white'
          c.fillRect(-51 + (l % 6) * 7, 3 + Math.floor(l / 6) * 6, 2, 2)
        }
        c.restore()
      }
    }
  })
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return new T.MeshStandardMaterial({
    map: m,
    bumpMap: m,
    bumpScale: 0.0018,
    roughness: 0.73,
  })
}
export function engine(g, x, y, z, r) {
  cyl(g, r * 0.55, r, 1.6 * r, y + 0.8 * r, 0x423e3e, x, z)
  cyl(g, r * 1.022, r * 1.022, r * 0.068, y, steel, x, z)
  for (let j of [1, 2, 4, 7, 9])
    cyl(
      g,
      (1.02 - 0.043 * j) * r,
      (1.02 - 0.043 * j) * r,
      0.042 * r,
      y + r * 0.15 * j,
      steel,
      x,
      z,
    )
}
function nozzle(g, x, y, z, r, len, type) {
  engine(g, x, y, z, r)
  const mat = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      blue: { value: type === 1 ? 1 : 0 },
      seed: { value: x + z * 2 },
      pressure: { value: 0 },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `varying vec2 uv0;uniform float pressure;void main(){uv0=uv;vec3 p=position;p.xz*=1.+(1.-uv.y)*pressure*3.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 uv0;uniform float t,seed,blue,pressure;
 void main(){float v=1.-uv0.y;float a=uv0.x*6.28318;float f=.72+.18*sin(137.*v+7.*a-58.*t+seed)+.09*sin(29.*a-39.*t+217.*v);float k=pow(max(0.,1.-v),1.25)*f*1.35;vec3 c=mix(vec3(1.,.34,.04),vec3(.39,.65,1.),blue);c+=vec3(.95,.9,.76)*pow(1.-v,4.);gl_FragColor=vec4(c,k*(1.-pressure*.48));}`,
  })
  let fire = geo(
    g,
    new T.CylinderGeometry(r * 0.89, r * 2.6, len, 24, 1, true),
    mat,
    x,
    y - len / 2,
    z,
  )
  let sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: type === 1 ? 0x96caff : 0xff9a41,
    }),
  )
  sprite.position.set(x, y - r * 2, z)
  sprite.scale.setScalar(16 * r)
  g.add(sprite)
  return (on, t, alt) => {
    fire.visible = sprite.visible = on
    if (!on) return
    mat.uniforms.t.value = t
    mat.uniforms.pressure.value = 1 - Math.exp(-alt / 13000)
    let k = 0.97 + 0.06 * Math.sin(40 * t + x + z)
    fire.scale.y = k
    fire.position.y = y - (len * k) / 2
    sprite.material.opacity = 0.58 * k
  }
}
const glow = drawMap(128, 128, (c, w, h) => {
  let m = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [x, v] of [
    [0, 1],
    [0.12, 0.87],
    [0.31, 0.29],
    [1, 0],
  ])
    m.addColorStop(x, 'rgba(255,255,255,' + v + ')')
  c.fillStyle = m
  c.fillRect(0, 0, w, h)
})
function vehicle(root, i) {
  let tree = group(root),
    stages = [],
    motors = []
  function part(start, end, base, side = 0) {
    let g = group(tree, side, base)
    stages.push({ g, start, end, side, base })
    return g
  }
  function jet(g, x, y, z, r, h, type, from, to) {
    let fn = nozzle(g, x, y, z, r, h, type)
    motors.push((t, a) => fn(t >= from && t < to, t, a))
  }
  function shell(g, r, h, y, name) {
    cyl(g, r, r, h, y + h * 0.5, coating(name, h, r))
    for (let a of [0, 0.03, 0.065, 0.93, 0.966, 1])
      cyl(g, r + 0.04, r + 0.04, 0.14, y + a * h, a === 0 ? dark : 0xcec9bf)
    for (let a of [0, pi / 2, pi, 1.5 * pi])
      bar(
        g,
        V(Math.sin(a) * r, y, Math.cos(a) * r),
        V(Math.sin(a) * r, y + h, Math.cos(a) * r),
        r * 0.021,
        white,
      )
  }
  let core = part(0, i ? 495 : 162.3, 0)
  if (i) {
    shell(core, 4.2, 60, 3, 'core')
    for (let h of [3.2, 4.2, 7.8, 43.5, 50, 59, 61])
      cyl(core, 4.26, 4.26, 0.24, h, 0x944311)
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        jet(core, a * 1.56, 0, b * 1.56, 1.18, 26, 1, -6, 483)
    for (let side of [-1, 1]) {
      let g = part(0, 129, 0, side * 6.35)
      shell(g, 1.85, 45.1, 2.7, 'SRB')
      cyl(g, 0.19, 1.85, 6.2, 50.9, white)
      cyl(g, 1.85, 2.22, 3.8, 2.5, white)
      for (let h of [8, 17, 26, 35, 44]) cyl(g, 1.91, 1.91, 0.4, h, 0x999998)
      jet(g, 0, 0, 0, 1.76, 62, 0, 0, 129)
    }
    cyl(core, 2.57, 4.2, 6, 66, white)
  } else {
    shell(core, 5.04, 38, 3.85, 'S-IC')
    for (let j = 0; j < 5; j++) {
      let a = (j * pi) / 2,
        x = j === 4 ? 0 : 3.56 * Math.sin(a),
        z = j === 4 ? 0 : 3.56 * Math.cos(a)
      jet(core, x, 0, z, 1.72, 44, 0, -6, j === 4 ? 135.2 : 161.63)
      if (j !== 4) {
        cyl(core, 0.015, 2.05, 9, 7.5, 0xe4e1d6, x, z)
        let fin = box(core, 0.14, 4.8, 3, x * 1.54, 4, z * 1.54, steel)
        fin.rotation.y = a
      }
    }
    let second = part(162.3, 549, 41.85)
    let skirt = part(162.3, 192.3, 41.85)
    let m = new T.MeshStandardMaterial({ color: 0xeee9de, side: T.DoubleSide })
    geo(skirt, new T.CylinderGeometry(5.05, 5.04, 5, 64, 1, true), m, 0, 2.5)
    shell(second, 5, 19, 5, 'S-II')
    for (let j = 0; j < 5; j++) {
      let a = j * pi * 0.5,
        r = j === 4 ? 0 : 3.16
      jet(
        second,
        r * Math.cos(a),
        1.75,
        r * Math.sin(a),
        1.01,
        17,
        1,
        164,
        j === 4 ? 460.62 : 548.22,
      )
    }
    cyl(second, 3.32, 5, 5.5, 26.75, white)
  }
  let third = part(0, i ? 12255 : 11723, i ? 69 : 71.35)
  let r = i ? 2.54 : 3.32
  jet(third, 0, 0, 0, i ? 0.75 : 1, 12, 1, i ? 2940 : 552.2, i ? 2965 : 699.33)
  shell(third, r, i ? 9 : 13, 2.5, i ? 'ICPS' : 'S-IVB')
  cyl(third, i ? 2.51 : 1.96, r, i ? 3.4 : 7, i ? 13.2 : 19, white)
  let h = i ? 83.9 : 93.85
  let top = part(0, Infinity, h)
  cyl(top, i ? 2.51 : 1.96, i ? 2.51 : 1.96, i ? 2 : 4.2, i ? 1 : 2.1, steel)
  const y = i ? 2 : 4.2
  cyl(top, 0.63, i ? 2.6 : 1.99, 3.55, y + 1.775, white)
  let escape = part(0, i ? 198 : 197.9, h + y + 3.55)
  for (let q of [-1, 1])
    bar(escape, V(q * 0.6, 0, 0), V(q * 0.35, 2.5, 0), 0.11, white)
  cyl(escape, 0.51, 0.51, 5.15, 5, white)
  cyl(escape, 0.02, 0.51, 1.55, 8.35, white)
  for (let k = 0; k < 4; k++)
    jet(
      escape,
      0.5 * Math.sin((k * pi) / 2),
      2,
      0.5 * Math.cos((k * pi) / 2),
      0.148,
      3,
      0,
      i ? 198 : 197.9,
      i ? 201 : 200,
    )
  let solar = i ? wings(top) : []
  if (i) {
    for (let side of [-1, 1]) {
      for (let h of [6, 14, 55])
        bar(core, V(side * 3.86, h, 0), V(side * 5.45, h + 1.5, 0), 0.24, steel)
      for (let z of [1.01, 1.38])
        bar(core, V(side * 3.99, 4, z), V(side * 3.99, 57, z), 0.148, 0xc17a3b)
    }
    for (let j = 0; j < 68; j++) {
      let a = (pi * j) / 34
      bar(
        core,
        V(Math.sin(a) * 4.2, 45, Math.cos(a) * 4.2),
        V(Math.sin(a) * 4.2, 50, Math.cos(a) * 4.2),
        0.079,
        0xac5728,
      )
    }
  }
  return {
    tree,
    run(t, h) {
      for (let { g, end, base, side } of stages) {
        let u = Math.max(0, t - end),
          tower = g === escape
        g.visible = u < 32
        g.position.set(
          side + Math.sign(side) * u * 2.5,
          base +
            (tower ? 1 : -1) * u * ((tower ? 9 : 2) + u * (side ? 0.87 : 0.42)),
          tower ? u * 1.1 : u * 0.24,
        )
        g.rotation.z =
          u * (side ? -0.024 * Math.sign(side) : tower ? 0.11 : 0.007)
      }
      for (let arm of solar) {
        arm.visible = t > 198
        arm.rotation.z = -(1 - clamp((t - 1200) / 130)) * pi * 0.5
        arm.scale.x = 0.32 + 0.68 * clamp((t - 1200) / 130)
      }
      for (let fn of motors) fn(t, h)

      if ((!i && t >= 9856.2 && t <= 10204) || (i && t >= 6477 && t < 6780))
        motors[i ? 6 : 10](i ? 2950 + (t % 1) : 600 + (t % 1), h)
    },
  }
}
let scenes = []
function init(i, createRange) {
  let root = new T.Scene(),
    v = vehicle(root, i),
    land = createRange(i),
    sun = new T.DirectionalLight(0xfff1d8, 3.5),
    pad = group(land, 16, 6, 0)
  root.add(land, sun, new T.HemisphereLight(0xcce3ff, 0xd1bbac, 1.12))
  let arms = gantry(pad, i)
  pad.userData.arms = arms
  let camera = new T.PerspectiveCamera(35, 1, 0.12, 120000)
  return { root, v, land, camera, sun, pad }
}
export function showLaunch(i, t, createRange) {
  let { root, v, land, camera, sun, pad } = (scenes[i] ??= init(i, createRange))
  let { h, angle } = profile(i, t)
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  let a = i ? 49 : 55
  let c1 = smooth((t - (i ? 129 : 162.3)) / 18),
    c2 = smooth((t - (i ? 495 : 549)) / 18)
  let pivot = a + (i ? 18 : 20) * c1 + (i ? 14 : 15) * c2
  v.tree.position.set(0, -pivot, 0)
  v.tree.rotation.z = -angle
  v.tree.position.applyAxisAngle(V(0, 0, 1), -angle)
  v.run(t, h)
  pad.userData.arms.forEach(
    (g, j) => (g.rotation.y = -smooth((t + 0.4 + j * 0.125) / 3) * 1.32),
  )
  land.position.y = -h - pivot - 6
  let { sky, puffs } = land.userData
  sky.position.y = -land.position.y
  sky.material.uniforms.alt.value = clamp(h / 26000)
  sun.position.set(-0.64, 0.48, 0.79)
  sky.material.uniforms.L.value.copy(sun.position).normalize()
  if (i) {
    sun.color.setRGB(1, 0.7, 0.39)
    sky.material.uniforms.alt.value = Math.max(
      0.56,
      sky.material.uniforms.alt.value,
    )
  }
  for (let p of puffs.children) {
    let { h: b, a, r } = p.userData,
      elapsed = Math.max(0, t - b * 4)
    let k = (0.38 + 0.62 * r) * Math.min(230, (elapsed + 0.35) * 16)
    p.position.set(Math.sin(a) * k, b * k * 0.45 + 4, Math.cos(a) * k)
    p.scale.setScalar(Math.min(93, k * 1.18))
    p.visible = k > 0
    p.material.color.setRGB(1, 0.74 + 0.21 * b, 0.52 + 0.4 * b)
  }
  const e = clamp(
      s.tilt - 0.155 - 0.25 * smooth(t / 11) + 0.54 * smooth((t - 11) / 30),
      -1.42,
      1.42,
    ),
    az = s.yaw - 0.32
  let near = 1 - smooth((t - 10) / 40)
  let d =
    (248 +
      54 * near -
      72 * c1 -
      60 * c2 -
      50 * smooth((t - (i ? 530 : 584)) / 25)) *
    s.zoom
  camera.aspect = innerWidth / innerHeight
  camera.position
    .set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e))
    .multiplyScalar(d)
  camera.lookAt(V())
  camera.fov =
    (2 *
      Math.atan(
        0.34 * Math.max(1, (0.2 + Math.sin(angle) * 0.78) / camera.aspect),
      ) *
      180) /
    pi
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    (near * (innerWidth < 740 ? 0.012 : 0.087) + 0.016 * (1 - near)) *
      innerHeight,
    innerWidth,
    innerHeight,
  )
  if (h > 33000) {
    land.visible = false
    renderer.autoClear = false
    renderer.clearDepth()
  } else land.visible = true
  renderer.render(root, camera)
  renderer.autoClear = true
}
