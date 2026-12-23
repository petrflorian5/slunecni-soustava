import * as T from 'three'
import {
  V,
  rad,
  pi,
  clamp,
  geometry as geo,
  bar,
  random,
  drawMap,
  renderer,
  model,
} from './core'
import { state as s, up } from './data'
import {
  group,
  cyl,
  box,
  steel,
  engine,
  coating,
  upperFittings,
} from './launch'
import { batch } from './hardware'
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export function lunarHeight(t) {
  // Approximate height above the landing datum, in metres.
  if (t < 365774) return 111600
  if (t < 369185) return 111600 - 96600 * smooth((t - 365774) / 3411)
  if (t < 369940) {
    let r = 369940 - t
    return 0.9 * r + 14320.5 * (r / 755) ** 2.23
  }
  if (t < 447720) return 0
  let q = t - 447720
  if (q < 436) return 18300 * (1 - Math.exp((-q * q) / 15700))
  return 18300 + 93300 * smooth((q - 436) / 12824)
}
export function approach(i, rem) {
  // Remainder to splashdown, seconds. Typical ballistic entry profile, two chute stages.
  const drogue = i ? 370 : 388,
    main = i ? 276 : 299,
    entry = i ? 810 : 929
  let h =
    rem <= main
      ? (Math.max(0, rem) * 2900) / main
      : rem <= drogue
        ? 2900 + ((rem - main) * 4350) / (drogue - main)
        : 7250 + 114670 * Math.pow((rem - drogue) / (entry - drogue), 1.42)
  return { h, main, drogue, entry }
}
export async function lunarStack(g) {
  let lm = await model('lm', 7.04),
    base = group(g),
    asc = group(g),
    stage = group(g)
  base.add(lm)
  lm.updateMatrixWorld(true)
  let meshes = []
  lm.traverse((o) => {
    if (o.isMesh) meshes.push(o)
  })
  let foil = new T.MeshStandardMaterial({
    color: 0xda893b,
    roughness: 0.37,
    metalness: 0.48,
  })
  for (let m of meshes) {
    let b = new T.Box3().setFromObject(m, true)
    if (b.getCenter(V()).y > 3.32) asc.attach(m)
    else if (/blinn1S|blinn9S/.test(m.material.name)) m.material = foil
  }
  for (let j = 0; j < 8; j++) {
    let a = group(base)
    a.rotation.y = (j * pi) / 4
    box(a, 1.66, 1.77, 0.044, 0, 2.24, 2.13, foil)
    for (let k of [-0.7, -0.42, 0.42, 0.7])
      bar(a, V(k, 1.35, 2.161), V(k, 3.13, 2.161), 0.016, 0x151514)
  }
  cyl(asc, 0.51, 0.51, 0.19, 6.6, steel)
  engine(asc, 0, 2.59, 0, 0.47)
  cyl(stage, 3.31, 3.31, 12, -6.02, coating('S-IVB', 12, 3.31))
  upperFittings(stage, 3.31, 12, -12.02)
  for (let y of [-0.1, -0.3, -1, -9, -11, -11.83])
    cyl(stage, 3.39, 3.39, 0.133, y, steel)
  engine(stage, 0, -13.75, 0, 1.05)
  let liner = drawMap(512, 512, (c, w, h) => {
    c.fillStyle = '#c1b29d'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < w; j += 128) {
      c.strokeStyle = '#6b5b4a'
      c.lineWidth = 2
      c.strokeRect(j + 2, 1, 125, 510)
      c.strokeRect(j + 2, 180, 125, 150)
      c.fillStyle = '#eee6d0'
      c.fillRect(j + 4, 3, 3, 505)
      for (let y = 0; y < h; y += 8) {
        c.fillStyle = '#382e24'
        c.fillRect(j + 10, y, 3, 2)
      }
    }
  })
  liner.colorSpace = T.SRGBColorSpace
  liner.repeat.x = 4
  let panels = []
  for (let j = 0; j < 4; j++) {
    let a = group(stage)
    a.rotation.y = (j * pi) / 2
    let arm = group(a, 0, 0, 3.3)
    let skin = new T.MeshStandardMaterial({
      map: liner,
      side: T.DoubleSide,
    })
    geo(
      arm,
      new T.CylinderGeometry(2, 3.32, 7.5, 20, 1, true, -pi / 4, pi / 2),
      skin,
      0,
      3.75,
      -3.3,
    )
    panels.push(arm)
  }
  const plume = geo(
    g,
    new T.ConeGeometry(0.68, 3, 18),
    new T.MeshBasicMaterial({
      color: 0xffae65,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
    }),
    0,
    -0.7,
  )
  g.userData.stack = { base, asc, stage, panels, plume }
}
// Local formation frame, in metres. The same geometry is reused in both dockings.
export function formation(g, t) {
  let { base, asc, stage, panels, plume } = g.userData.stack
  let m = g.userData.ship
  let first = t < 360720,
    delta = t - 11723,
    contact = 12243.7,
    approachT = t - 460980,
    lift = t >= 447720
  let gap = 0,
    turn = pi
  let center = 5.8,
    distance = 35
  if (t < 15590) {
    gap =
      18 * smooth(delta / 150) * (1 - smooth((t - 11925) / (contact - 11925)))
    turn = pi * smooth((delta - 92) / 105)
    distance = 72 + gap
    center = 2 + gap * 0.35 + 3.8 * smooth((t - 15423) / 152)
    distance += (35 - distance) * smooth((t - 15423) / 152)
  } else if (!first) {
    gap = lift
      ? Math.max(0, -approachT) * 0.1 + Math.max(0, t - 468571) * 0.48
      : Math.max(0, t - 360720) * 0.42
    distance = 36 + Math.min(21, gap) * 1.3
    center = 6 + Math.min(16, gap) * 0.42
    if (gap > 21) {
      let focus = smooth((gap - 21) / 16)
      center += ((lift ? 5 : 3.6) - center) * focus
      distance += ((lift ? 20 : 24) - distance) * focus
    }
  }
  let baseY = -center
  base.visible = !lift
  asc.visible = true
  stage.visible = t < 15590
  base.position.y = baseY
  asc.position.y = baseY
  stage.position.y = baseY - 52 * smooth((t - 15423) / 152)
  panels.forEach((v, j) => {
    v.rotation.x = 1.13 * smooth(delta / 7)
    v.position.z = 3.3 + Math.max(0, delta - 5) * 0.8
    v.visible = delta < 55
  })
  m.visible = gap < 38
  m.rotation.z = turn
  m.position.set(0, baseY + 11.31 + gap, 0)
  plume.visible = (t >= 369185 && t < 369940) || (lift && t < 448156)
  plume.position.y = baseY + (lift ? 1.18 : -0.78)
  plume.scale.y = 0.87 + 0.13 * Math.cos(t * 18)
  return distance
}
function canopy(g, k, small) {
  let arm = group(g),
    r = small ? 4.7 : 14,
    d = small ? 14 : 37
  arm.rotation.y = (2 * pi * k) / (small ? 2 : 3) + 0.26
  let chute = group(arm, 0, 0, 0)
  chute.rotation.z = small ? -0.37 : -0.496
  let map = drawMap(1024, 256, (c, w, h) => {
    for (let j = 0; j < 40; j++) {
      let x = (j * w) / 40
      c.fillStyle = j % 4 < 2 && !small ? '#ef4e18' : '#f8f2df'
      c.fillRect(x, 0, 27, h)
      c.fillStyle = '#27242b5e'
      c.fillRect(x, 0, 1.3, h)
      c.fillStyle = '#fff7'
      c.fillRect(x + 4, 0, 1, h)
    }
    for (let y of [15, 30, 123, 214]) {
      c.fillStyle = '#35323655'
      c.fillRect(0, y, w, 1.8)
    }
  })
  map.colorSpace = T.SRGBColorSpace
  let shell = new T.SphereGeometry(r, 160, 20, 0, 2 * pi, 0.103, 1.38)
  let attr = shell.attributes.position
  for (let j = 0; j < attr.count; j++) {
    let a = Math.atan2(attr.getZ(j), attr.getX(j))
    let f = 1 - 0.031 * Math.cos(40 * a)
    attr.setXYZ(j, attr.getX(j) * f, attr.getY(j) * 0.68, attr.getZ(j) * f)
  }
  shell.computeVertexNormals()
  geo(
    chute,
    shell,
    new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.91 }),
    0,
    d,
  )
  let points = []
  for (let j = 0; j < 40; j++) {
    let a = (pi * j) / 20
    points.push(
      V(),
      V(r * 0.975 * Math.sin(a), d + 0.058 * r, r * 0.975 * Math.cos(a)),
    )
  }
  chute.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({
        color: 0xdfdbca,
        transparent: true,
        opacity: 0.71,
      }),
    ),
  )
  return arm
}
const terminal = new T.Scene(),
  lens = new T.PerspectiveCamera(42, 1, 0.05, 1600)
let light = new T.DirectionalLight(0xffeed9, 3.4)
terminal.add(light, new T.HemisphereLight(0xcfdfff, 0xcac1b2, 1.55))
light.position.set(-5, 6, 3)
function recovery(i, g) {
  let root = group(terminal),
    cloth = group(root, 0, 3),
    pod = g.userData.cm.clone(),
    chutes = []
  pod.position.y = 0
  root.add(pod)
  for (let k = 0; k < 5; k++) chutes.push(canopy(cloth, k, k > 2))
  const sea = geo(
    root,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        t: { value: 0 },
        e: { value: 0 },
        alt: { value: 0 },
        aspect: { value: 1 },
      },
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,.9999,1.);}`,
      fragmentShader: `varying vec2 q;uniform float t,e,alt,aspect;
 float hash(vec2 p){return fract(sin(dot(mod(p,253.),vec2(151.5,73.6)))*41731.73);}
 float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 i=floor(p);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec2 ray=vec2(q.x*aspect,q.y)*.384;float y=ray.y-e;
 vec3 horizon=vec3(.85,.89,.92);vec3 c=mix(horizon,vec3(.14,.41,.69),1.-exp(-abs(y)*5.));
 if(y<0.){vec2 p=vec2(ray.x,1.)*(2.4+5.*log(1.+alt))/(-y);float wave=0.;float w=1.;
 for(int i=0;i<5;i++){float resolution=1.-smoothstep(.41,2.,length(fwidth(p)));
 wave+=mix(.52,noise(p*vec2(.33,1.18)+vec2(.3*t,.72*t)),resolution)*w;p*=1.93;w*=.52;}
 float sparkle=pow(max(0.,wave-.64),4.)*.63;
 wave=wave*wave*.84;
 c=mix(vec3(.026,.135,.205),vec3(.26,.52,.62),wave*.62)+sparkle;
 c=mix(c,horizon,exp(y*12.));
 }gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sea.frustumCulled = false
  sea.renderOrder = -100
  let spray = new T.InstancedMesh(
    new T.SphereGeometry(0.086, 5, 4),
    new T.MeshStandardMaterial({
      color: 0xd9f5ff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
    360,
  )
  root.add(spray)
  return { root, cloth, pod, chutes, sea, spray }
}
let terminals = []
export function splash(i, g, r) {
  let { root, cloth, pod, chutes, sea, spray } = (terminals[i] ??= recovery(
    i,
    g,
  ))
  for (let c of terms()) c.visible = c === root
  function terms() {
    return terminals.filter(Boolean).map((v) => v.root)
  }
  let { main, drogue, h } = approach(i, r),
    fall = smooth(r / 3),
    wide = smooth((r - 2) / 17),
    angle = 0.6 + s.yaw
  let d = (16 + wide * (r > main ? 68 : 150)) * s.zoom
  let aim = V(0, 1.3 + wide * (r > main ? 6 : 20), 0),
    e = clamp(s.tilt + 0.056 + wide * 0.13, -0.17, 0.77)
  lens.position
    .set(
      Math.sin(angle) * d * Math.cos(e),
      d * Math.sin(e),
      Math.cos(angle) * d * Math.cos(e),
    )
    .add(aim)
  lens.aspect = innerWidth / innerHeight
  if (lens.aspect < 0.93) lens.position.sub(aim).multiplyScalar(1.47).add(aim)
  lens.lookAt(aim)
  lens.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    (innerWidth < 740 ? 0.012 : 0.051) * innerHeight,
    innerWidth,
    innerHeight,
  )
  cloth.visible = r <= drogue && r > 0
  cloth.position.y = i ? 3.1 : 2.55
  cloth.rotation.y = r * 0.018
  pod.rotation.z = 0.13 * Math.sin(0.53 * r) + 0.34 * (1 - fall)
  pod.position.y = -0.63 * (1 - fall)
  for (let k = 0; k < 5; k++) {
    let small = k > 2,
      c = chutes[k],
      progress = clamp(((small ? drogue : main) - r + 1) / 6)
    c.visible = small ? r > main : r <= main
    c.scale.setScalar(Math.max(0.05, Math.sqrt(progress)))
    c.rotation.z = 0.045 * Math.sin(r * 0.57 + k)
  }
  let uniforms = sea.material.uniforms
  uniforms.e.value = Math.tan(e)
  uniforms.alt.value = h + lens.position.y
  uniforms.t.value = -r
  uniforms.aspect.value = lens.aspect
  spray.visible = r < 0.36
  if (spray.visible) {
    let rng = random(33),
      o = new T.Object3D()
    for (let j = 0; j < 360; j++) {
      let k = rng(),
        a = rng() * pi * 2,
        v = 1.74 + 1.53 * k
      o.position.set(
        Math.sin(a) * v,
        rng() ** 3 * (1 - k) * 1.8 - 0.39,
        Math.cos(a) * v,
      )
      o.scale.set(0.6 + rng() * 1.75, 1.3 + rng() * 2.9, 0.8)
      o.updateMatrix()
      spray.setMatrixAt(j, o.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
  }
  renderer.render(terminal, lens)
}
export function entry(g, r, i) {
  const { sm, cm } = g.userData
  let { entry, h, drogue } = approach(i, r)
  const separation = i ? entry + 1100 : 1762
  let elapsed = Math.max(0, separation - r)
  sm.position.y = -elapsed * 0.64
  sm.rotation.z = elapsed * 0.005
  sm.visible = elapsed < 140
  cm.rotation.z = 0.37 * smooth((entry - r) / 84)
  if (!g.userData.plasma) {
    const hot = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { t: { value: 0 }, power: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float t,power;void main(){float s=v.y;float a=sin(57.*v.x+sin(7.*s-13.*t))*sin(175.*v.x+17.*s-7.*t);float bright=pow(1.-s,3.)*(.65+.35*a);gl_FragColor=vec4(mix(vec3(1.,.08,.015),vec3(1.,.86,.42),bright),bright*power*.72);}`,
    })
    g.userData.plasma = geo(
      cm,
      new T.CylinderGeometry(i ? 6.1 : 5.2, i ? 2.54 : 2, 13, 64, 1, true),
      hot,
      0,
      6.47,
    )
  }
  const p = g.userData.plasma
  p.visible = h < 122000 && h > 24500 && r < entry
  p.material.uniforms.power.value =
    clamp((122000 - h) / 31000) * clamp((h - 24500) / 25000) * 1.47
  p.material.uniforms.t.value = r
}
