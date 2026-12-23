import { flybys, voyager } from './flyby'
import * as T from 'three'
import {
  V,
  rad,
  pi,
  clamp,
  random,
  read,
  renderer,
  geometry,
  model,
  bar,
  drawMap,
} from './core'
import {
  state as s,
  bodies as B,
  sphere,
  fmt,
  position,
  day,
  up,
  orient,
  rel,
  sample,
  dist,
  AU,
  axis,
} from './data'
import {
  $,
  panel,
  btn,
  row,
  pair,
  chip,
  hour,
  dateString,
  dateTime,
  toast,
  refresh,
  closePanel,
  reset,
  update,
  icon,
  mobile,
} from './main'
import { local, land, sun, camera } from './eagle'
import { renderSpace, cam, scene } from './render'
import { trackISS, epoch } from './sky'
const time = (x) => Date.parse(x.replace(' ', 'T') + 'Z')
export const missions = [
  [
    'Apollo 11',
    'Saturn V · Columbia a Eagle',
    [
      ['1969-07-16 13:32', 'Start z rampy 39A'],
      ['1969-07-16 13:44', 'Parkovací dráha'],
      ['1969-07-16 16:22', 'Odlet k Měsíci'],
      ['1969-07-19 17:21', 'Navedení na oběžnou dráhu'],
      ['1969-07-20 17:44', 'Oddělení modulu Eagle'],
      ['1969-07-20 20:17:40', 'Přistání v Moři klidu'],
      ['1969-07-21 02:56', 'První krok'],
      ['1969-07-21 03:15', 'Aldrin na povrchu'],
      ['1969-07-21 17:54', 'Vzlet z Měsíce'],
      ['1969-07-21 21:35', 'Spojení s Columbií'],
      ['1969-07-22 04:55', 'Návrat k Zemi'],
      ['1969-07-24 16:50:35', 'Přistání v Tichém oceánu'],
    ],
  ],
  [
    'Artemis II',
    'SLS · Orion Integrity',
    [
      ['2026-04-01 22:35:12', 'Start z rampy 39B'],
      ['2026-04-02 02:00', 'Let na vysoké dráze'],
      ['2026-04-02 23:49', 'Průlet perigeem'],
      ['2026-04-03 00:00', 'Směr Měsíc'],
      ['2026-04-06 17:56', 'Překonání rekordu Apolla 13'],
      ['2026-04-06 22:46', 'Začátek ztráty spojení'],
      ['2026-04-06 23:00:40', 'Nejblíže Měsíci'],
      ['2026-04-06 23:04:39', 'Nejdále od Země'],
      ['2026-04-06 23:24', 'Obnovení spojení'],
      ['2026-04-07 02:00', 'Zatmění Slunce'],
      ['2026-04-11 00:07:27', 'Přistání v Tichém oceánu'],
    ],
  ],
  [
    'Voyager 1',
    'Jupiter, Saturn a mezihvězdný prostor',
    [
      ['1977-09-05 12:56', 'Start z mysu Canaveral'],
      ['1979-03-05 12:04:36', 'Průlet u Jupiteru'],
      ['1980-11-12 23:46', 'Průlet u Saturnu'],
      ['1990-02-14 04:48', 'Bleděmodrá tečka'],
      ['2012-08-25 12:00', 'Překročení heliopauzy'],
    ],
  ],
  [
    'Voyager 2',
    'Velká cesta ke čtyřem obrům',
    [
      ['1977-08-20 14:29', 'Start z mysu Canaveral'],
      ['1979-07-09 22:29', 'Průlet u Jupiteru'],
      ['1981-08-26 03:24', 'Průlet u Saturnu'],
      ['1986-01-24 17:59', 'Průlet u Uranu'],
      ['1989-08-25 03:56', 'Průlet u Neptunu'],
      ['2018-11-05 12:00', 'Překročení heliopauzy'],
    ],
  ],
  ['ISS', 'Mezinárodní vesmírná stanice', []],
].map(([n, desc, events], i) => {
  let a = events.map(([d, n]) => [time(d), n])
  if (i === 2 || i === 3) a.push([Date.now(), 'Dnešní poloha'])
  return { n, desc, a }
})
for (const f of flybys) missions[f.mission].a[f.planet - 4][0] = f.t
export const site = (t) =>
  sphere(23.47297 * rad, 0.67408 * rad).applyQuaternion(orient(9, t))
export function trajectory(i, t) {
  let a = missions[i].a,
    earth = position(3, t),
    moon = position(9, t),
    r = site(t)
  if (i === 4) return earth.add(trackISS(t)?.v || V(6778, 0, 0))
  if (i === 2 || i === 3) {
    let start = time(i === 2 ? '1977-09-06 00:00' : '1977-08-21 00:00')
    let v = voyager(i, t)
    if (t < start)
      return earth.lerp(v, clamp((t - a[0][0]) / (start - a[0][0])))
    return v
  }
  let cape = sphere(-80.65 * rad, 28.6 * rad).applyQuaternion(orient(3, t)),
    touch = sphere((i ? -123 : -169.15) * rad, (i ? 32 : 13.32) * rad)
      .applyQuaternion(orient(3, t))
      .multiplyScalar(6371)
  let sec = (t - a[0][0]) / 1000
  if (i === 1) {
    if (t < a[1][0])
      return earth.add(
        cape
          .applyAxisAngle(up, sec * 0.0008)
          .multiplyScalar(
            6371 + clamp(sec / 600) * 190 + Math.max(0, sec - 600) * 0.72,
          ),
      )
    let end = time('2026-04-10 22:58')
    let v = sample('ar', t)
    if (t > end) v.lerp(touch, clamp((t - end) / (a.at(-1)[0] - end)))
    return earth.add(v)
  }
  if (t < a[2][0])
    return earth.add(
      cape
        .applyAxisAngle(up, sec * 0.001115)
        .multiplyScalar(6371 + clamp(sec / 720) * 186),
    )
  let orbit = r
    .clone()
    .applyAxisAngle(up, ((t - a[5][0]) / 1000) * 0.00089)
    .multiplyScalar(1849)
  if (t < a[3][0]) {
    let f = clamp((t - a[2][0]) / (a[3][0] - a[2][0]))
    return earth
      .lerp(moon, Math.pow(f, 0.69))
      .addScaledVector(up, Math.sin(pi * f) * 27000)
      .addScaledVector(cape, (1 - f) * 6557)
      .addScaledVector(orbit, f)
  }
  if (t < a[10][0]) {
    if (t >= a[5][0] && t < a[8][0]) return moon.addScaledVector(r, 1737.4)
    let k = clamp(Math.max((a[5][0] - t) / 2800000, (t - a[8][0]) / 4800000))
    return moon.add(orbit.normalize().multiplyScalar(1737.4 + 112 * k))
  }
  let f = clamp((t - a[10][0]) / (a[11][0] - a[10][0]))
  return moon
    .lerp(earth, 1 - Math.pow(1 - f, 0.72))
    .addScaledVector(up, -25000 * Math.sin(f * pi))
    .addScaledVector(touch, f)
    .addScaledVector(orbit, 1 - f)
}
let landed,
  landReady = false
function prepare() {
  if (!landed)
    landed = land()
      .then(() => {
        landReady = true
        refresh()
      })
      .catch((e) => console.error(e))
  return landed
}
const light = new T.DirectionalLight(0xfffaf2, 3.8),
  foreground = new T.Scene(),
  lens = new T.PerspectiveCamera(36, 1, 0.005, 3e4)
foreground.add(light, new T.HemisphereLight(0xe4f0ff, 0xa4a69e, 0.58))
let ships = {}
async function ship(key) {
  if (ships[key]) return
  ships[key] = true
  let g = new T.Group()
  if (['saturnv', 'iss', 'voy'].includes(key)) {
    let m = await model(key, { saturnv: 110.6, iss: 109, voy: 13 }[key], null)
    g.add(m)
  } else if (key === 'sls') {
    let white = 0xe7e6df
    geometry(g, new T.CylinderGeometry(4.2, 4.2, 63, 48), 0xb46023, 0, 32)
    for (let x of [-6.25, 6.25]) {
      geometry(g, new T.CylinderGeometry(1.86, 1.86, 49, 32), white, x, 25)
      geometry(g, new T.ConeGeometry(1.86, 6, 32), white, x, 52)
      for (let h of [3, 5, 13, 22, 32, 41, 48])
        geometry(g, new T.CylinderGeometry(1.91, 1.91, 0.4, 32), 0x383430, x, h)
    }
    for (let [a, b, h, y, c] of [
      [4.2, 4.2, 4, 62, white],
      [2.5, 4.2, 10, 69, white],
      [2.5, 2.5, 8, 78, white],
      [0.5, 2.6, 6, 85, white],
      [0.35, 0.35, 10, 93, white],
    ])
      geometry(g, new T.CylinderGeometry(a, b, h, 40), c, 0, y)
  } else {
    let steel = new T.MeshStandardMaterial({
      color: 0xb8bec3,
      metalness: 0.45,
      roughness: 0.27,
    })
    geometry(g, new T.CylinderGeometry(2.4, 2.4, 4.7, 64), steel)
    geometry(g, new T.CylinderGeometry(0.56, 2.52, 3.2, 64), 0xeeeeec, 0, 3.92)
    geometry(g, new T.CylinderGeometry(1.5, 2, 1.8, 36), 0x494950, 0, -3.15)
    for (let j = 0; j < 20; j++) {
      let a = (j * pi) / 10
      bar(
        g,
        V(2.41 * Math.cos(a), -2.27, 2.41 * Math.sin(a)),
        V(2.41 * Math.cos(a), 2.2, 2.41 * Math.sin(a)),
        0.034,
        0xe9e9df,
      )
    }
    if (key === 'orion')
      for (let j = 0; j < 4; j++) {
        let f = new T.Group()
        g.add(f)
        f.rotation.y = (j * pi) / 2
        bar(f, V(0, 0, 0), V(9, 0, 0), 0.09, 0xbfbfbf)
        for (let k = 0; k < 14; k++)
          geometry(
            f,
            new T.BoxGeometry(0.435, 0.1, 2.2),
            0x283154,
            3.5 + k * 0.46,
            0,
          )
      }
  }
  let box = new T.Box3().setFromObject(g, true)
  g.position.sub(box.getCenter(V()))
  if (key === 'sls' || key === 'saturnv') {
    let pad = new T.Group(),
      c = key === 'sls' ? 0x777e85 : 0xa83920
    g.add(pad)
    for (let x of [-4, 4])
      for (let z of [-4, 4]) bar(pad, V(x, 0, z), V(x, 119, z), 0.46, c)
    for (let h = 3; h < 116; h += 6) {
      geometry(pad, new T.BoxGeometry(9, 0.37, 9), c, 0, h)
      for (let x of [-4, 4]) bar(pad, V(x, h, -4), V(x, h + 6, 4), 0.25, c)
      bar(pad, V(-4, h, 4), V(4, h + 6, 4), 0.25, c)
      if (h % 18 === 3)
        geometry(pad, new T.BoxGeometry(17, 1.2, 1.85), c, 9, h, 0)
    }
    geometry(pad, new T.BoxGeometry(56, 6, 48), 0x484c52, 14, -3)
    pad.position.x = -16
    let flame = geometry(
      g,
      new T.ConeGeometry(4, 51, 28),
      new T.MeshBasicMaterial({
        color: 0xffae51,
        transparent: true,
        opacity: 0.91,
      }),
      0,
      -25,
    )
    flame.rotation.x = pi
    g.userData = { pad, flame }
  }
  foreground.add(g)
  ships[key] = g
  refresh()
}
let mIndex = 0,
  flight = 0,
  elapsedFlight = 0,
  flightStamp = 0,
  flightMoving = false
export function missionPanel() {
  panel(
    'missions',
    'Kosmické mise',
    missions
      .map((m, i) =>
        row(
          i === 4 ? 'iss' : 'events' + i,
          m.n,
          m.desc,
          i === 4 ? 'Satellite' : 'Rocket',
        ),
      )
      .join('') +
      '<h3>Moře klidu</h3>' +
      row(
        'eagle',
        'Let k lunárnímu modulu',
        'Od oběžné dráhy až k nýtu',
        'Focus',
      ) +
      row(
        'longflight',
        'Z meziplanetárního prostoru',
        'Plynulé přiblížení · 25 s',
        'Orbit',
      ),
  )
}
export function eventPanel(i) {
  const m = missions[i]
  panel(
    'missions',
    m.n,
    '<p>' +
      m.desc +
      ' · ' +
      (i === 0
        ? 'Rekonstrukce podle časů událostí. Dráha je schematická.'
        : i === 1
          ? 'JPL Horizons od 2. 4. 02:00 do 10. 4. 22:58 UTC, krajní úseky jsou modelované.'
          : 'JPL Horizons s interpolací. První hodiny letu jsou odhad.') +
      '</p>' +
      m.a
        .map(([t, n], j) =>
          row('jump' + i + '_' + j, n, dateTime(t), 'ChevronRight'),
        )
        .join('') +
      row('missions', 'Všechny mise', '', 'ArrowLeft'),
  )
}
export function openMission(i, j = 0, instant = false) {
  mIndex = i
  overview = false
  let m = missions[i],
    a = m.a
  reset()
  s.view = 'mission'
  s.t = i === 4 ? Date.now() : a[j][0]
  s.rate =
    i === 4
      ? 1
      : i >= 2
        ? flybys.some((f) => f.t === s.t)
          ? 60
          : 86400
        : j
          ? 600
          : 1
  s.play = i === 4
  s.focus = i === 4 ? 3 : 9
  flight = 0
  $('#space').hidden = false
  $('#sky').hidden = true
  $('#compare').hidden = true
  closePanel()
  if (i === 0) prepare()
  if (i === 4) {
    $('#timeline').hidden = true
    $('#status').innerHTML =
      '<h2>ISS</h2><p id="tele"></p><div class="chips">' +
      chip('iss', 'Přelety a TLE') +
      '</div>'
    return
  }
  $('#status').innerHTML =
    '<h2>' +
    m.n +
    '</h2><p id="tele"></p><div class="chips">' +
    chip('events' + i, 'Události') +
    chip('chase', 'Loď / oběžná dráha') +
    '</div>'
  let strip = $('#timeline')
  strip.hidden = false
  strip.innerHTML =
    btn('prev', 'ChevronLeft', 'Předchozí událost') +
    '<div><div class="row"><b id="event"></b><small>' +
    m.n +
    '</small></div><input id="scrub" type="range" min="0" max="1000000" step="1" value="0" aria-label="Časová osa"></div>' +
    btn('next', 'ChevronRight', 'Další událost')
  $('#scrub').oninput = (e) => {
    s.t = a[0][0] + ((a.at(-1)[0] - a[0][0]) * e.target.value) / 1e6
    s.play = false
    update()
  }
  if (i === 0 && j >= 5 && j < 8) {
    s.yaw = 0
    s.tilt = 0
  }
}
export function jumpBy(dir) {
  let a = missions[mIndex].a
  let j =
    dir > 0
      ? a.findIndex(([t]) => t > s.t + 500)
      : a.findLastIndex(([t]) => t < s.t - 500)
  openMission(mIndex, j < 0 ? (dir > 0 ? a.length - 1 : 0) : j)
}
export function openLocal(mode) {
  openMission(0, 7)
  s.view = 'local'
  $('#timeline').hidden = true
  closePanel()
  flight = mode
  elapsedFlight = 0
  flightStamp = 0
  flightMoving = !!mode
  $('#status').innerHTML =
    '<h2>Moře klidu</h2><p>Apollo 11 · rekonstrukce <span id="remaining"></span></p><div class="chips">' +
    chip('eagle', 'Celek') +
    chip('bolt', 'Nýt') +
    chip('longflight', 'Celý let') +
    '</div>'
  if (mode) {
    let strip = $('#timeline')
    strip.hidden = false
    strip.innerHTML =
      btn('flightpause', 'Pause', 'Pauza nebo pokračování letu') +
      '<div><div class="row"><b id="routeLabel">Přílet</b><small>Let kamery</small></div><input id="route" type="range" min="0" max="10000" value="0" aria-label="Poloha na trase letu"></div>'
    $('#route').oninput = (e) => {
      elapsedFlight = e.target.value / 10000
      flightMoving = false
      refresh()
    }
  }
}
export function flightKey() {
  if (s.view !== 'local' || !flight) return false
  if (elapsedFlight >= 1) elapsedFlight = 0
  flightMoving = !flightMoving
  flightStamp = 0
  refresh()
  return true
}
export function stepMission() {
  if (s.view !== 'mission' || mIndex === 4) return
  let a = missions[mIndex].a,
    t = clamp(s.t, a[0][0], a.at(-1)[0])
  if (t !== s.t) {
    s.t = t
    if (s.play) {
      s.play = false
      update()
    }
  }
  let j = a.findLastIndex(([u]) => t >= u)
  $('#event').textContent = a[j][1]
  $('#scrub').value = (1e6 * (t - a[0][0])) / (a.at(-1)[0] - a[0][0])
}
let backdrop, blender
function localView(now) {
  let aim = V(0, 3, 0),
    d = 14.5 * s.zoom * (mobile() && !flight ? 1.37 : 1),
    angle = 0.245 + s.yaw,
    elev = clamp(-0.08 + s.tilt, -0.19, 1.56)
  if (flight) {
    if (landReady && flightMoving) {
      if (flightStamp)
        elapsedFlight = clamp(
          elapsedFlight +
            Math.min(200, now - flightStamp) / (flight === 2 ? 25000 : 4700),
        )
      flightStamp = now
      if (elapsedFlight >= 1) flightMoving = false
    }
    let u = elapsedFlight,
      f = clamp(u * 1.5),
      a = clamp((u - 0.7) / 0.3)
    a = a * a * (3 - 2 * a)
    if ($('#route')) {
      $('#route').value = 10000 * u
      let button = $('[data-a=flightpause]')
      button.innerHTML = icon(
        flightMoving ? 'Pause' : u === 1 ? 'RotateCcw' : 'Play',
      )
      $('#routeLabel').textContent =
        u < 0.47
          ? 'Přílet'
          : u < 0.68
            ? 'Přiblížení k modulu'
            : 'Průlez modulu Eagle'
    }
    if (flight === 2) {
      d *= Math.exp((1 - f ** 1.25 * (2.25 - 1.25 * f)) * Math.log(7e12 / 14.5))
      elev += 1.17 * (1 - f)
    }
    let k = flight === 2 ? a : u * u * (3 - 2 * u)
    d *=
      Math.exp(k * Math.log(0.116 / 14.5)) *
      (1 + (mobile() ? 0.54 : 0.17) * (1 - k) * clamp((u - 0.4) * 6))
    angle = angle * (1 - k) + s.yaw * k
    elev = elev * (1 - k) + s.tilt * k
    let targetPhase = clamp(k * 2.35)
    aim.lerp(
      V(0.44, 4.0289, 1.931),
      targetPhase * targetPhase * (3 - 2 * targetPhase),
    )
    if (flightMoving) refresh()
  }
  elev = clamp(elev + clamp(Math.log(d / 15) / 6) * 0.72, -0.18, 1.53)
  if (s.view === 'test') {
    d = (mobile() ? 36 : 22) * s.zoom
    elev = -0.07 + s.tilt
    angle = 0.05 + s.yaw
  }
  if ($('#remaining')) $('#remaining').textContent = '· ' + dist(d / 1000)
  let dir = V(
    Math.sin(angle) * Math.cos(elev),
    Math.sin(elev),
    Math.cos(angle) * Math.cos(elev),
  )
  let eye = aim.clone().addScaledVector(dir, d)
  eye.y = Math.max(0.22, eye.y)
  let normal = site(s.t),
    origin = position(9, s.t).addScaledVector(normal, 1737.4),
    l = origin.clone().negate().normalize(),
    east = l.clone().addScaledVector(normal, -normal.dot(l)).normalize(),
    z = V().crossVectors(east, normal)
  let basis = new T.Matrix4().makeBasis(east, normal, z)
  let world = (x) =>
    x.clone().applyMatrix4(basis).multiplyScalar(0.001).add(origin)
  let p = {
    from: world(eye),
    aim: world(aim),
    top: normal,
    fov: 42,
    x: s.view === 'test' && !mobile() ? -0.105 : 0,
    y: mobile() ? (s.view === 'test' ? -0.11 : -0.025) : 0,
    i: 9,
    dark: true,
    journey: flight === 2,
  }
  if (d < 80000)
    for (let tag of document.querySelectorAll('.tag')) tag.hidden = true
  if (d > 750 || !landReady) {
    renderSpace(p)
    return
  }
  if (d > 135) {
    let w = renderer.domElement.width,
      h = renderer.domElement.height
    if (!backdrop) {
      backdrop = new T.WebGLRenderTarget(w, h)
      blender = new T.Scene()
      let quad = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: {
            picture: { value: backdrop.texture },
            weight: { value: 1 },
          },
          vertexShader:
            'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader:
            'uniform sampler2D picture;varying vec2 v;uniform float weight;void main(){gl_FragColor=vec4(texture2D(picture,v).rgb,weight);}',
          transparent: true,
          depthTest: false,
          depthWrite: false,
        }),
      )
      quad.frustumCulled = false
      blender.add(quad)
    }
    backdrop.setSize(w, h)
    renderer.setRenderTarget(backdrop)
    renderSpace(p)
    renderer.setRenderTarget(null)
    blender.children[0].material.uniforms.weight.value = clamp(
      Math.log(d / 135) / Math.log(750 / 135),
    )
  }
  camera.aspect = innerWidth / innerHeight
  camera.position.copy(eye)
  camera.near = Math.max(0.001, d * 0.0006)
  camera.far = 4000
  camera.lookAt(aim)
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    -p.x * innerWidth,
    -p.y * innerHeight,
    innerWidth,
    innerHeight,
  )
  sun.position.set(45, Math.max(2, 45 * l.dot(normal)), -7)
  renderer.shadowMap.autoUpdate = false
  if (
    !sun.shadow.map ||
    Math.abs((local.userData.light || 0) - sun.position.y) > 0.2
  ) {
    renderer.shadowMap.needsUpdate = true
    local.userData.light = sun.position.y
  }
  renderer.render(local, camera)
  if (d > 135) {
    renderer.autoClear = false
    renderer.render(blender, camera)
    renderer.autoClear = true
  }
}
function createRange() {
  let g = new T.Group()
  let sky = new T.Mesh(
    new T.SphereGeometry(16000, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { L: { value: V(0, 1, 0) }, alt: { value: 0 } },
      vertexShader: `varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform vec3 L;uniform float alt;
 void main(){vec3 v=normalize(dir);float h=max(.0,v.y);float m=max(0.,dot(v,L));vec3 zenith=mix(vec3(.135,.299,.54),vec3(.02,.041,.087),alt);
 vec3 c=mix(zenith,vec3(.84,.898,.974),exp(-h*5.2)) + vec3(1.,.86,.63)*(.22*pow(m,9.)+pow(m,125.)*.6+smoothstep(.99998,.999995,m));
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  g.add(sky)
  let rng = random(350)
  let mat = drawMap(1024, 1024, (c, w, h) => {
    c.fillStyle = '#777b58'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = rng() > 0.5 ? '#bec17d44' : '#26342038'
      c.fillRect(rng() * w, rng() * w, 1 + rng() * 7, 1 + rng() * 4)
    }
    c.fillStyle = '#4b6982'
    c.fillRect(0, 0, 180, h)
    c.fillRect(0, 40, 340, 270)
    c.strokeStyle = '#96918a'
    c.lineWidth = 7
    c.beginPath()
    c.moveTo(506, 1024)
    c.lineTo(506, 467)
    c.lineTo(640, 398)
    c.lineTo(1024, 398)
    c.stroke()
    c.fillStyle = '#898279'
    c.fillRect(433, 452, 158, 123)
    for (let i = 0; i < 31; i++) {
      let x = rng() * 110 + 435,
        z = rng() * 109 + 460
      c.fillStyle = '#3637384f'
      c.fillRect(x + 4, z + 3, 7, 5)
      c.fillStyle = '#ccc7c1'
      c.fillRect(x, z, 7, 5)
    }
    c.fillStyle = '#989494'
    c.fillRect(480, 480, 64, 64)
  })
  mat.colorSpace = T.SRGBColorSpace
  let terrain = geometry(
    g,
    new T.PlaneGeometry(6000, 6000),
    new T.MeshStandardMaterial({ map: mat }),
    0,
    -3,
  )
  terrain.rotation.x = -pi / 2
  geometry(
    g,
    new T.CylinderGeometry(106, 132, 9, 12),
    0x6f6f65,
    0,
    -1,
  ).receiveShadow = true
  for (let j = 0; j < 5; j++) {
    let a = j * 1.25,
      dx = Math.sin(a) * 179,
      z = Math.cos(a) * 179
    geometry(g, new T.CylinderGeometry(9, 9, 13, 28), 0xb2b0af, dx, 6, z)
    geometry(g, new T.SphereGeometry(9, 24, 16), 0xbebdbc, dx, 12, z).scale.y =
      0.38
  }
  let plume = drawMap(64, 64, (c) => {
    let gr = c.createRadialGradient(32, 32, 3, 32, 32, 32)
    gr.addColorStop(0, '#fffaefee')
    gr.addColorStop(0.6, '#e1dbcea1')
    gr.addColorStop(1, '#c7c3b800')
    c.fillStyle = gr
    c.fillRect(0, 0, 64, 64)
  })
  let puffs = new T.Group()
  g.add(puffs)
  for (let j = 0; j < 85; j++) {
    let v = new T.Sprite(
      new T.SpriteMaterial({
        map: plume,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    )
    v.userData = { a: rng() * pi * 2, h: rng(), r: rng() }
    puffs.add(v)
  }
  g.userData = { sky, puffs }
  return g
}
let rangeModel

export function shipView(i, t, focus, orbit = false) {
  let dest = position(focus, t),
    shipPos = trajectory(i, t),
    to = shipPos.clone().sub(dest),
    range = to.length(),
    r = B[focus].r
  let launch = i < 2 && t - missions[i].a[0][0] < 155000
  let key =
    i === 4
      ? 'iss'
      : i >= 2
        ? 'voy'
        : launch
          ? i
            ? 'sls'
            : 'saturnv'
          : i
            ? 'orion'
            : 'csm'
  if (!ships[key]) ship(key)
  let outward = to.normalize(),
    right = up.clone().cross(outward).normalize(),
    realUp = V().crossVectors(outward, right)
  let a = s.yaw + (launch ? 1.57 : mobile() ? 0.125 : 0.28),
    e = clamp(s.tilt + (launch ? 0.13 : 0.04), -1.42, 1.42)
  let camDir = outward
    .clone()
    .multiplyScalar(Math.cos(a))
    .addScaledVector(right, Math.sin(a))
    .multiplyScalar(Math.cos(e))
    .addScaledVector(realUp, Math.sin(e))
  let d = [0.028, 0.06, 0.035, 0.035, 0.27][i] * s.zoom
  if (launch) d = 0.366 * s.zoom * (mobile() ? 1.12 : 1)
  let aim = shipPos.clone(),
    top = realUp,
    fov = 36
  if (orbit) {
    d = Math.max(range * 2.35, r * 4.4) * s.zoom
    aim.lerp(dest, 0.48)
    camDir = right
      .clone()
      .applyAxisAngle(realUp, s.yaw - 0.22)
      .applyAxisAngle(outward, s.tilt)
  } else if (!launch && range > r * 6 && range < r * 500)
    fov = clamp((580 * r) / range, 5, 36)
  else if (!launch && range < r * 1.4) camDir.applyAxisAngle(realUp, 0.94)
  if (launch) {
    top = outward
    camDir
      .copy(V(0.52, 0.12, 0.87))
      .normalize()
      .applyAxisAngle(up, s.yaw)
  }
  let p = {
    from: aim.clone().addScaledVector(camDir, d),
    aim,
    top,
    fov,
    x: 0,
    y: -0.04,
    i: focus,
  }
  if (!launch || orbit || !ships[key] || ships[key] === true || d > 50)
    renderSpace(p)
  else renderer.clear()
  let m = ships[key]
  let projected = shipPos.clone().sub(p.from).divideScalar(d).project(cam)
  if (orbit) {
    let mark = $('#marker')
    mark.hidden = projected.z > 1
    mark.style.left = (0.5 + 0.5 * projected.x) * innerWidth + 'px'
    mark.style.top = (0.5 - 0.5 * projected.y) * innerHeight + 'px'
    mark.textContent = missions[i].n
    return
  }
  $('#marker').hidden = true
  if (!m || m === true || d > 50) return
  for (let g of foreground.children) if (g.isGroup) g.visible = false
  m.visible = true
  if (launch) {
    m.quaternion.setFromUnitVectors(up, outward)
    let elapsed = (t - missions[i].a[0][0]) / 1000
    m.userData.pad.position.y = -1.85 * elapsed * elapsed
    m.userData.flame.visible = elapsed > 0.01
    m.userData.flame.scale.set(
      1 + elapsed / 36,
      1 + elapsed / 51,
      1 + elapsed / 36,
    )
  } else {
    m.quaternion.copy(cam.quaternion)
    m.rotateY(i === 4 ? 1.18 : 0.64)
    m.rotateX(0.54)
    m.rotateZ(i === 4 ? -0.85 : -0.33)
    m.rotateY(s.yaw)
    m.rotateX(s.tilt)
  }
  if (rangeModel) rangeModel.visible = false
  if (launch) {
    if (!rangeModel) {
      rangeModel = createRange()
      foreground.add(rangeModel)
    }
    rangeModel.visible = true
    let sec = (t - missions[i].a[0][0]) / 1000,
      altitude = sec * sec * 1.84
    rangeModel.position.y = -altitude - (i ? 49 : 55) - 6
    let { sky, puffs } = rangeModel.userData
    sky.position.y = altitude
    sky.material.uniforms.alt.value = clamp(altitude / 20000)
    let L = position(3, t).negate().normalize()
    light.position.set(
      L.dot(right),
      Math.max(0.18, L.dot(outward)),
      L.dot(realUp),
    )
    sky.material.uniforms.L.value.copy(light.position).normalize()
    for (let p of puffs.children) {
      let { h, a, r } = p.userData,
        elapsed = Math.max(0, sec - h * 4)
      let k = (0.38 + 0.62 * r) * Math.min(220, elapsed * 12)
      p.position.set(Math.sin(a) * k, h * k * 0.43 + 4, Math.cos(a) * k)
      p.scale.setScalar(Math.min(95, k * 1.32))
      p.visible = k > 0
    }
    m.quaternion.identity()
    m.userData.pad.position.y = -altitude
    camDir.set(
      Math.sin(0.56 + s.yaw) * Math.cos(e),
      Math.sin(e),
      Math.cos(0.56 + s.yaw) * Math.cos(e),
    )
    top = up
  } else light.position.copy(shipPos).normalize().negate()
  lens.position.copy(camDir).multiplyScalar((d * 1e3 * 36) / fov)
  lens.fov = fov
  lens.aspect = innerWidth / innerHeight
  lens.up.copy(top)
  lens.lookAt(V())
  lens.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    (launch ? 0.085 : 0.04) * innerHeight,
    innerWidth,
    innerHeight,
  )
  renderer.autoClear = false
  renderer.clearDepth()
  renderer.render(foreground, lens)
  renderer.autoClear = true
}
let overview = false
export function chase() {
  overview = !overview
  reset()
}
export function renderMission(now) {
  let t = s.t,
    i = mIndex,
    a = missions[i].a
  if (
    s.view === 'local' ||
    s.view === 'test' ||
    (i === 0 && t >= a[5][0] && t < a[8][0])
  ) {
    localView(now)
    if ($('#tele')) $('#tele').textContent = 'Moře klidu · rekonstrukce'
    return
  }
  let focus = 3,
    tele = ''
  let pos = trajectory(i, t)
  if (i === 4) {
    let iss = trackISS(t)
    tele = iss
      ? fmt(iss.lat, 2) +
        '° / ' +
        fmt(iss.lon, 2) +
        '° · ' +
        fmt(iss.alt, 1) +
        ' km'
      : 'Neplatná poloha'
    tele += ' · TLE ' + fmt((Date.now() - epoch()) / day, 1) + ' d'
    if (Math.abs(t - epoch()) > day * 7 || !iss) {
      $('#tele').textContent =
        'Mimo platnost TLE · vyberte jiný čas nebo nahrajte novější data.'
      let earth = position(3, t)
      renderSpace({
        from: earth
          .clone()
          .addScaledVector(earth.clone().normalize(), -35000 * s.zoom),
        aim: earth,
        top: up,
        fov: 37,
        x: 0,
        y: 0,
        i: 3,
      })
      return
    }
  } else if (i >= 2) {
    let closest = Infinity
    focus = 0
    for (let j of [3, 5, 6, 7, 8]) {
      let d = position(j, t).distanceTo(pos)
      if (d < closest && d < AU * 0.5) {
        focus = j
        closest = d
      }
    }
    tele =
      B[focus].n +
      ' · ' +
      dist(pos.distanceTo(position(focus, t))) +
      ' od středu'
  } else {
    let de = position(3, t).distanceTo(pos),
      dm = position(9, t).distanceTo(pos)
    focus = dm < de ? 9 : 3
    tele =
      focus === 3
        ? 'Země · ' + dist(Math.max(0, de - 6371)) + ' nad povrchem'
        : 'Měsíc · ' + dist(dm - 1737.4) + ' nad povrchem'
    if (i === 0 || t < a[1][0] || t > time('2026-04-10 22:58'))
      tele += ' · model'
  }
  $('#tele').textContent = tele
  shipView(i, t, focus, i !== 4 && overview)
}
