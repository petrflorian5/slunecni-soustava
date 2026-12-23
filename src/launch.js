import { gantry, wings, batch, skin } from './hardware'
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
import { profile, downrange } from './profile'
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
export function coating(kind, h, r) {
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
    if (kind === 'S-IVB' || kind === 'ICPS') {
      // The instrument unit, access plates, ribbed skirts and feed lines.
      const ivb = kind === 'S-IVB'
      c.fillStyle = ivb ? '#161719' : '#989389'
      c.fillRect(0, 0, w, ivb ? 196 : 72)
      for (let x = 0; x < w; x += 6) {
        c.fillStyle = '#21253060'
        c.fillRect(x, 206, 3, 242)
        c.fillRect(x, 1640, 3, 358)
        c.fillStyle = '#ffffffaa'
        c.fillRect(x + 3, 206, 2, 242)
        c.fillRect(x + 3, 1640, 2, 358)
      }
      for (let x = 0; x < w; x += 128) {
        c.strokeStyle = ivb ? '#a1977c' : '#414343'
        c.lineWidth = 2
        c.strokeRect(x + 8, 18, 48, 86)
        c.fillStyle = '#a79f8a'
        c.fillRect(x + 28, 28, 8, 7)
        c.fillStyle = '#1f2131'
        c.fillRect(x + 32, 471, 26, 12)
        for (let y of [471, 802, 1180, 1580]) {
          c.fillStyle = '#655d5266'
          for (let k = 0; k < 127; k += 6) c.fillRect(x + k, y, 2, 3)
        }
        if (x % 256 === 0) {
          c.strokeStyle = '#534d47'
          c.strokeRect(x + 8, 1320, 40, 107)
          c.fillStyle = '#3e3b39'
          c.fillRect(x + 20, 1348, 16, 6)
          c.fillStyle = '#171718'
          c.fillRect(x, 1720, 128, 328)
        }
      }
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
    vertexShader: `
      varying vec2 uv0;
      varying float front;
      uniform float pressure, t, seed;
      void main() {
        uv0=uv;
        float v=1.-uv.y, a=uv.x*6.2831853;
        vec3 p=position;
        float wiggle=.12*sin(72.*v+3.*a-23.*t+seed)+.09*sin(143.*v-5.*a-57.*t);
        p.xz*=1.+v*pressure*3.+wiggle*sqrt(v);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        front=dot(normalize(normalMatrix*normal), normalize(-mv.xyz));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      varying vec2 uv0;
      varying float front;
      uniform float t,seed,blue,pressure;
      void main() {
        float v=1.-uv0.y, a=uv0.x*6.2831853;
        float f=.84+.18*sin(137.*v+7.*a-58.*t+seed)+.14*sin(29.*a-39.*t+217.*v);
        float edge=smoothstep(.04,.89,abs(front)+.07*sin(321.*v-37.*t+seed));
        float k=pow(max(0.,1.-v),1.25)*f*edge;
        vec3 hot=mix(vec3(1.,.51,.1),vec3(.21,.56,1.),blue);
        hot+=vec3(.99,.88,.79)*pow(max(0.,1.-v),3.7)*edge;
        gl_FragColor=vec4(hot,k*(1.-pressure*.52));
      }`,
  })
  let fire = geo(
    g,
    new T.CylinderGeometry(r * 0.94, r * 2.6, len, 24, 50, true),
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
export function upperFittings(g, r, h, y) {
  for (let a of [0.25, 2.4, 4.14, 5.45]) {
    let rail = group(g, Math.sin(a) * r, y, Math.cos(a) * r)
    rail.rotation.y = a
    box(rail, 0.25, h * 0.83, 0.16, 0, h * 0.5, 0, 0xc0beba)
    bar(rail, V(0.17, 0.5, 0.09), V(0.17, h - 0.8, 0.09), 0.055, steel)
    for (let n = 0; n < 9; n++)
      box(rail, 0.43, 0.075, 0.22, 0, h * (0.12 + n * 0.098), 0, steel)
    if (a < 3) {
      box(rail, 0.65, 1.52, 0.62, 0, 0.62, 0.18, 0xbfb8ab)
      for (let k of [-0.21, 0.21])
        cyl(rail, 0.076, 0.128, 0.33, -0.28, 0x15151a, k, 0.22)
    }
    batch(rail)
  }
}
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
  // The aft skirt surrounds the nozzle until the stage beneath it falls away.
  function adapter(g, y, r) {
    let skirt = new T.MeshStandardMaterial({
      color: 0xece9e1,
      side: T.DoubleSide,
    })
    geo(g, new T.CylinderGeometry(r, r, 2.52, 64, 1, true), skirt, 0, y + 1.25)
    for (let k of [0.04, 0.21, 2.25, 2.44])
      geo(
        g,
        new T.CylinderGeometry(r + 0.055, r + 0.055, 0.087, 64, 1, true),
        steel,
        0,
        y + k,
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
    adapter(core, 69, 2.57)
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
    adapter(second, 29.5, 3.32)
  }
  let third = part(0, i ? 12255 : 11723, i ? 69 : 71.35)
  let r = i ? 2.54 : 3.32
  jet(third, 0, 0, 0, i ? 0.75 : 1, 12, 1, i ? 2940 : 552.2, i ? 2965 : 699.33)
  shell(third, r, i ? 9 : 13, 2.5, i ? 'ICPS' : 'S-IVB')
  upperFittings(third, r, i ? 9 : 13, 2.5)
  cyl(
    third,
    i ? 2.51 : 1.96,
    r,
    i ? 3.4 : 7,
    i ? 13.2 : 19,
    coating('adapter', i ? 3.4 : 7, r),
  )
  let h = i ? 83.9 : 93.85
  let top = part(0, Infinity, h)
  cyl(top, i ? 2.51 : 1.96, i ? 2.51 : 1.96, i ? 2 : 4.2, i ? 1 : 2.1, steel)
  const y = i ? 2 : 4.2
  cyl(top, 0.63, i ? 2.6 : 1.99, 3.55, y + 1.775, skin(i, true))
  for (let a of [-0.54, -0.22, 0.22, 0.54]) {
    let port = group(top)
    port.rotation.y = a
    let win = group(port, 0, y + 1.995, i ? 1.51 : 1.24)
    win.rotation.x = -(i ? 0.509 : 0.365)
    box(win, 0.49, 0.5, 0.067, 0, 0, 0, steel)
    box(win, 0.38, 0.39, 0.09, 0, 0, 0.026, 0x151d27)
  }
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
  // Insulation blankets, the two forward hatches and avionics rings.
  for (let k of [0.12, y - 0.16, y + 0.14])
    cyl(top, i ? 2.54 : 1.99, i ? 2.54 : 1.99, 0.11, k, 0x444345)
  for (let k = 0; k < 8; k++) {
    let a = k * pi * 0.25,
      r = i ? 2.51 : 1.96
    let cover = group(top, Math.sin(a) * r, 0, Math.cos(a) * r)
    cover.rotation.y = a
    box(
      cover,
      0.86,
      y * 0.7,
      0.056,
      0,
      y * 0.5,
      0,
      k % 2 === 0 ? 0xc8c8c0 : 0xa8a49d,
    )
    if (i && k % 2 === 0) {
      box(cover, 0.35, 0.37, 0.31, 0, 1.2, 0.1, 0x705038)
      for (let d of [-1, 1])
        cyl(cover, 0.07, 0.07, 0.14, 1.42, 0x232326, 0.12 * d, 0.16)
    }
  }
  let solar = i ? wings(top) : []
  if (i) {
    for (let n = 0; n < 16; n++) {
      const a = (pi * n) / 8
      bar(
        third,
        V(2.545 * Math.sin(a), 11.53, 2.545 * Math.cos(a)),
        V(2.526 * Math.sin(a), 14.84, 2.526 * Math.cos(a)),
        0.03,
        steel,
      )
    }
    for (let height of [11.58, 14.79])
      cyl(third, 2.562, 2.562, 0.11, height, steel)
  }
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
  root.fog = new T.Fog(0xd7e5f7, 420, 4700)
  let arms = gantry(pad, i)
  pad.userData.arms = arms
  let camera = new T.PerspectiveCamera(35, 1, 0.12, 120000)
  // Keep the firelight local to the launch complex.
  const flash = new T.PointLight(0xff9b38, 0, 130)
  v.tree.add(flash)
  flash.position.set(0, -3.5, 4)
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      color: 0xffab52,
      blending: T.AdditiveBlending,
    }),
  )
  flare.position.set(-2, -6.5, 9)
  flare.scale.setScalar(i ? 120 : 98)
  flare.renderOrder = 3
  v.tree.add(flare)
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, {
    left: -90,
    right: 90,
    bottom: -90,
    top: 90,
    near: 1,
    far: 530,
  })
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.11
  return { root, v, land, camera, sun, pad, flash, flare }
}
export function showLaunch(i, t, createRange) {
  let { root, v, land, camera, sun, pad, flash, flare } = (scenes[i] ??= init(
    i,
    createRange,
  ))
  let { h, angle } = profile(i, t)
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  let a = i ? 49 : 55
  let c1 = smooth((t - (i ? 129 : 162.3)) / 18),
    c2 = smooth((t - (i ? 495 : 549)) / 18)
  let pivot = a + (i ? 18 : 20) * c1 + (i ? 13 : 15) * c2
  v.tree.position.set(0, -pivot, 0)
  v.tree.rotation.z = -angle
  v.tree.position.applyAxisAngle(V(0, 0, 1), -angle)
  v.run(t, h)
  pad.userData.arms.forEach(
    (g, j) => (g.rotation.y = -smooth((t + 0.4 + j * 0.125) / 3) * 1.32),
  )
  land.position.y = -h - pivot - 6
  let { sky, puffs } = land.userData
  root.fog.near = 420 + h * 1.1
  root.fog.far = 4700 + h * 1.21
  sky.position.y = -land.position.y
  sky.material.uniforms.height.value = h
  const azimuth = ((i ? 58 : 72.06) * pi) / 180
  sky.material.uniforms.travel.value
    .set(Math.sin(azimuth), Math.cos(azimuth))
    .multiplyScalar(downrange(i, t))
  for (let part of land.children)
    if (part.geometry?.type === 'PlaneGeometry') part.visible = h < 4500
  sky.material.uniforms.alt.value = clamp(h / 26000)
  sun.position.set(-0.64, 0.48, 0.79).multiplyScalar(180)
  sun.castShadow = h < 155
  if (sun.castShadow) renderer.shadowMap.needsUpdate = true
  let intensity =
    (1 - smooth((h - 190) / 620)) * (0.96 + 0.04 * Math.cos(t * 31))
  flash.intensity = intensity * (i ? 2650 : 1800)
  flare.visible = intensity > 0
  flare.material.opacity = intensity * (i ? 1.12 : 0.9)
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
      age = Math.max(0, t + (i ? 0.32 : 1.75) - b * 6)
    // The deflector redirects exhaust sideways into two expanding turbulent banks.
    let x = Math.sqrt(1 + age * 1.1) - 1
    let range = (i ? 45 : 37) * (0.55 + 0.65 * r) * x
    let side = Math.cos(a) >= 0 ? 1 : -1
    p.position.set(
      side * (range + 5),
      3 + (0.1 + 0.38 * b) * range + age * 1.1,
      Math.sin(a) * range * 0.55,
    )
    p.scale.setScalar(
      Math.min(140, age ** 0.7 * (i ? 28 : 23) * (0.69 + 0.43 * r)),
    )
    p.visible = age > 0 && age < 65
    let heat = Math.exp(-range / 45) * Math.exp(-h / 240)
    p.material.rotation = a * 0.41 + side * x * 0.16
    p.material.opacity = (0.62 + 0.33 * r) * (1 - smooth((age - 12) / 53))
    p.material.color.setRGB(
      0.74 + 0.22 * b + heat * 1.4,
      0.7 + 0.28 * b + heat * 0.39,
      0.67 + 0.33 * b - heat * 0.31,
    )
  }
  const e = clamp(
      s.tilt -
        0.128 -
        0.24 * smooth(t / 11) +
        0.55 * smooth((t - 11) / 30) +
        0.045 * smooth((h - 5000) / 8000),
      -1.42,
      1.42,
    ),
    az = s.yaw - 0.25 + 0.82 * smooth((h - 3500) / 11500)
  let near = 1 - smooth((t - 10) / 40)
  const lift = smooth((t + 0.2) / 8) * near
  let d =
    (248 +
      (innerWidth < 740 ? 32 : 75) * lift +
      (i ? 12 : 39) * near -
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
    (near * (innerWidth < 740 ? 0.028 : 0.098) +
      lift * (innerWidth < 740 ? 0.025 : 0.029) +
      0.016 * (1 - near)) *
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
