import { film } from './film'
import { steps, evaCamera } from './eva'
import { localPath, height } from './terrain'
import { longitude, siteLat, siteLon } from './lunar'
import {
  lunarStack,
  formation,
  lunarHeight,
  approach,
  entry,
  splash,
  smooth,
} from './operations'
import { moveEagle } from './eagle'
import { craft, aerial } from './hardware'
import { profile, boostPosition, events } from './profile'
import { showLaunch } from './launch'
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
  url,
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
      ['1969-07-21 02:56:15', 'Armstrongův první krok'],
      ['1969-07-21 03:15:16', 'Aldrin na povrchu'],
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
for (let i = 0; i < 2; i++) {
  const m = missions[i]
  m.base = m.a
  if (!i)
    events[i].push(
      ...[
        'Čtení pamětní desky',
        'Vztyčení vlajky',
        'Seismometr na povrchu',
        'Laserový odražeč',
        'Konec výstupu',
      ].map((name, j) => [steps[j + 2], name]),
    )
  if (i)
    for (let [r, title] of [
      [1910, 'Oddělení ESM'],
      [810, 'Návrat do atmosféry'],
      [645, 'Aerodynamické brzdění'],
      [370, 'Brzdicí padáky'],
      [276, 'Otevření hlavních padáků'],
      [251, 'Sestup na třech padácích'],
      [1, 'Těsně nad hladinou'],
    ])
      events[i].push([
        (m.a.at(-1)[0] - m.a[0][0]) / 1000 - r,
        title + ' · odhad',
      ])
  m.a = m.base
    .concat(events[i].map(([sec, title]) => [m.base[0][0] + sec * 1000, title]))
    .sort((a, b) => a[0] - b[0])
}
export const site = (t) =>
  sphere(23.47297 * rad, 0.67408 * rad).applyQuaternion(orient(9, t))
export function trajectory(i, t, csm = false) {
  let a = missions[i].base || missions[i].a,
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
  let rem = (a.at(-1)[0] - t) / 1000
  let rec = approach(i, rem)
  if (rem <= rec.entry) {
    return earth.add(
      touch
        .applyAxisAngle(
          up,
          -0.68 *
            Math.pow(clamp((rem - rec.drogue) / (rec.entry - rec.drogue)), 2.1),
        )
        .setLength(6371 + rec.h * 0.001),
    )
  }
  let target = touch.clone().applyAxisAngle(up, -0.68).setLength(6492.92)
  if (i === 1) {
    if (t < a[1][0]) {
      let cur = boostPosition(i, t, sec),
        w = clamp(1 - (a[1][0] - t) / 2400000)
      return earth.add(cur.lerp(sample('ar', a[1][0]), w * w * (3 - 2 * w)))
    }
    let end = time('2026-04-10 22:58')
    let v = sample('ar', t)
    if (t <= end) {
      const lunar = sample('arm', t),
        w = smooth((75000 - lunar.length()) / 45000)
      if (w > 0) v.lerp(moon.clone().sub(earth).add(lunar), w)
    }
    if (t > end)
      v.lerp(target, clamp((t - end) / (a.at(-1)[0] - rec.entry * 1000 - end)))
    return earth.add(v)
  }
  if (t < a[2][0]) return earth.add(boostPosition(i, t, sec))
  const lon = longitude(sec, csm)
  let orbit = sphere(lon * rad, siteLat * rad)
    .applyQuaternion(orient(9, t))
    .multiplyScalar(1849)
  if (t < a[3][0]) {
    let f = clamp((t - a[2][0]) / (a[3][0] - a[2][0]))
    return earth
      .lerp(moon, Math.pow(f, 0.69))
      .addScaledVector(up, Math.sin(pi * f) * 27000)
      .addScaledVector(
        boostPosition(0, a[2][0], (a[2][0] - a[0][0]) / 1000),
        1 - f,
      )
      .addScaledVector(orbit, f)
  }
  if (t < a[10][0]) {
    if (csm) return moon.add(orbit)
    if (t >= a[5][0] && t < a[8][0]) return moon.addScaledVector(r, 1737.4)
    return moon.add(
      orbit.normalize().multiplyScalar(1737.4 + lunarHeight(sec) * 0.001),
    )
  }
  let f = clamp((t - a[10][0]) / (a[11][0] - rec.entry * 1000 - a[10][0]))
  return moon
    .lerp(earth, 1 - Math.pow(1 - f, 0.72))
    .addScaledVector(up, -25000 * Math.sin(f * pi))
    .addScaledVector(target, f)
    .addScaledVector(orbit, 1 - f)
}
let landed,
  landReady = false
export function prepare() {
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
  if (['iss', 'voy'].includes(key)) {
    g.add(await model(key, key === 'iss' ? 109 : 13, null))
  } else {
    if (key === 'formation') {
      let main = await craft(false)
      g.add(main)
      g.userData.ship = main
      await lunarStack(g)
    } else g = await craft(key === 'orion')
  }
  let box = new T.Box3().setFromObject(g, true)
  if (key === 'voy' || key === 'iss') g.position.sub(box.getCenter(V()))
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
    row(
      'landing',
      'Přistaňte s Eaglem',
      'Simulátor · 150 metrů nad Měsícem',
      'Focus',
    ) +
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
          ? 'Průlet kolem Měsíce a návrat na Zemi.'
          : 'JPL Horizons s interpolací. První hodiny letu jsou odhad.') +
      '</p>' +
      (i === 0
        ? row(
            'landing',
            'Přistaňte s Eaglem',
            'Převzít řízení nad kráterem West',
            'Focus',
          )
        : '') +
      m.a
        .map(([t, n], j) =>
          row('jump' + i + '_' + j, n, dateTime(t), 'ChevronRight'),
        )
        .join('') +
      row('missions', 'Všechny mise', '', 'ArrowLeft'),
  )
}
export function precision() {
  const i = mIndex,
    t = (s.t - missions[i].a[0][0]) / 1000
  panel(
    'precision',
    'Jak přesné to je',
    '<p>Rychlost při startu měříme vůči povrchu Země. Na rampě je nulová. Výška se počítá od startovní polohy.</p>' +
      (i === 0
        ? (t >= 0 && t < 709.23
            ? pair(
                'Inerciální rychlost při otevření',
                fmt(profile(0, t).v, 2) + ' m/s',
              )
            : '') +
          '<p>Saturn V stál na rotující Zemi, takže se už před startem pohyboval vesmírem. Tabulka 2.2 zprávy NASA AS-506 udává inerciální rychlost. Rychlost vůči Zemi odhadujeme z ní, změny výšky a směru letu 72,06°.</p><p>Časy vycházejí ze záznamů Apolla 11. Dráha u Měsíce, pohyb astronautů a kamery jsou rekonstrukce.</p>'
        : '<p>Výšky a rychlosti při startu jsou odhady mezi body grafiky NASA pro SLS. Od ' +
          dateTime(time('2026-04-02 02:00')) +
          ' do ' +
          dateTime(time('2026-04-10 22:58')) +
          ' používáme polohy z JPL Horizons. Začátek a konec letu jsou modelované.</p>') +
      '<p>Pobřeží podle novějších snímků USGS. Oblačnost a dohlednost jsou ilustrační.</p>' +
      row('sources', 'Zdroje a licence', '', 'ChevronRight'),
  )
}
export function openMission(i, j = 0, instant = false) {
  mIndex = i
  overview = false
  let m = missions[i],
    a = m.a
  reset()
  s.view = 'mission'
  s.film = i < 2 ? film(i, a[0][0], a.at(-1)[0]) : null
  s.autoFilm = !!s.film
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
  if (i < 2 && events[i].some(([sec]) => s.t === a[0][0] + sec * 1000))
    s.rate = 1
  s.play = i === 4
  s.focus = i === 4 ? 3 : 9
  flight = 0
  $('#space').hidden = false
  $('#sky').hidden = true
  $('#compare').hidden = true
  closePanel()
  if (i === 0) {
    if (s.t >= m.base[5][0] - 855000 && s.t <= m.base[8][0] + 90000) prepare()
    if (s.t >= m.base[4][0] && s.t <= m.base[9][0]) s.rate = 1
  }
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
    chip('chase', i < 2 ? 'Pohled' : 'Loď / oběžná dráha') +
    (i < 2 ? chip('precision', 'Jak přesné to je') : '') +
    '</div>'
  let strip = $('#timeline')
  strip.hidden = false
  strip.innerHTML =
    btn('prev', 'ChevronLeft', 'Předchozí událost') +
    '<div><div class="row"><b id="event"></b><small>' +
    m.n +
    '</small></div><input id="scrub" type="range" min="0" max="1000000" step="1" value="0" aria-label="Časová osa"></div>' +
    btn('next', 'ChevronRight', 'Další událost')
  strip.classList.toggle('cinema', !!s.film)
  if (s.film) {
    const box = $('#scrub').parentElement
    box.querySelector('small').remove()
    box
      .querySelector('.row')
      .insertAdjacentHTML(
        'beforeend',
        '<button id="mode" data-a="autoFilm" title="Přepnout filmové a ruční tempo"></button>',
      )
    box
      .querySelector('.row')
      .insertAdjacentHTML('afterend', '<p id="subtitle"></p>')
    const track = $('#scrub')
    const ticks = document.createElement('div')
    ticks.id = 'cuts'
    ticks.innerHTML = s.film.keys
      .slice(1, -1)
      .map((k) => '<i style="left:' + k.play / 6 + '%"></i>')
      .join('')
    box.append(ticks)
    track.setAttribute('aria-label', 'Časová osa mise')
  }
  $('#scrub').oninput = (e) => {
    s.t = s.film
      ? s.film.sample((600 * e.target.value) / 1e6).t
      : a[0][0] + ((a.at(-1)[0] - a[0][0]) * e.target.value) / 1e6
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
  openMission(0, missions[0].a.indexOf(missions[0].base[7]))
  s.view = 'local'
  $('#timeline').classList.remove('cinema')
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
  if (s.film) {
    const p = s.film.seek(t),
      { key, rate } = s.film.sample(p)
    const display = s.autoFilm ? rate : Math.abs(s.rate)
    const speed =
      (s.rate < 0 ? '−' : '') + fmt(display, display < 10 ? 1 : 0) + '×'
    const set = (sel, txt) => {
      let n = $(sel)
      if (n.textContent !== txt) n.textContent = txt
    }
    set('#event', key.name)
    set('#subtitle', key.caption)
    set('#mode', (s.autoFilm ? 'Film' : 'Ručně') + ' · ' + speed)
    set('#clock .speed span', s.autoFilm ? 'Film' : speed)
    $('#mode').classList.toggle('manual', !s.autoFilm)
    $('#scrub').value = (1e6 * p) / 600
    $('#scrub').setAttribute('aria-valuetext', key.name)
    if (s.play && ((p >= 600 && s.rate > 0) || (p <= 0 && s.rate < 0))) {
      s.play = false
      update()
    }
    return
  }
  let j = a.findLastIndex(([u]) => t >= u)
  $('#event').textContent = a[j][1]
  $('#scrub').value = (1e6 * (t - a[0][0])) / (a.at(-1)[0] - a[0][0])
}
let backdrop, blender
function localView(now) {
  let tt = s.view === 'mission' ? (s.t - missions[0].a[0][0]) / 1000 : 394980
  let altitude = lunarHeight(tt)
  if (landReady) moveEagle(tt, altitude, s.view !== 'mission')
  else prepare()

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
  let nearFlight = s.view === 'mission' && (tt < 369940 || tt >= 447720)
  if (nearFlight) {
    const { x, z } = localPath(tt)
    aim.x = x
    aim.z = z
    aim.y += 1.2 + altitude * (0.53 + 0.47 * smooth(altitude / 28))
    d =
      (24 + 23 * (1 - Math.exp(-altitude / 115))) *
      s.zoom *
      (mobile() ? 1.35 : 1)
    elev = clamp(
      0.17 + 0.95 * (1 - Math.exp(-altitude / 45)) + s.tilt,
      -0.19,
      1.42,
    )
    angle += 1.15 * smooth(altitude / 55)
  }
  const eva = s.view === 'mission' && evaCamera(tt)
  if (eva) {
    let [x, y, z, range, yaw, pitch] = eva
    aim.set(x, y + (landReady ? height(x, z) : 0), z)
    d = range * s.zoom * (mobile() ? 1.46 : 1)
    angle = yaw + s.yaw
    elev = clamp(pitch + s.tilt, -0.19, 1.55)
  }
  if (s.view === 'test') {
    aim.set(-4.125, -0.84, 2.25)
    d = 38
    elev = 0.045 + s.tilt
    angle = 0.5 + s.yaw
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
    y: eva
      ? mobile()
        ? -0.061
        : -0.112
      : mobile()
        ? s.view === 'test'
          ? -0.11
          : -0.025
        : 0,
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
  camera.fov =
    s.view === 'test'
      ? (2 *
          Math.atan(
            clamp(0.384 * s.zoom * Math.max(1, 1.06 / camera.aspect), 0.03, 3),
          )) /
        rad
      : 42
  camera.position.copy(eye)
  camera.near = Math.max(0.001, d * (nearFlight ? 0.05 : 0.0006))
  camera.far = 58000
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
  sun.castShadow = altitude < 85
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
function createRange(i) {
  let g = new T.Group()
  let sky = new T.Mesh(
    new T.SphereGeometry(16000, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        L: { value: V(0, 1, 0) },
        alt: { value: 0 },
        height: { value: 0 },
        travel: { value: new T.Vector2() },
        coast: {
          value: new T.TextureLoader().load(url('coast.webp'), refresh),
        },
      },
      vertexShader: `varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform vec3 L;uniform float alt,height;uniform sampler2D coast;uniform vec2 travel;
 void main(){vec3 v=normalize(dir);float h=max(.0,v.y);float m=max(0.,dot(v,L));vec3 zenith=mix(vec3(.135,.299,.54),vec3(.02,.041,.087),alt);
 vec3 c=mix(zenith,vec3(.84,.898,.974),exp(-h*5.2)) + vec3(1.,.86,.63)*(.22*pow(m,9.)+pow(m,125.)*.6+smoothstep(.99998,.999995,m));
 float rise=smoothstep(850.,7200.,height);
 float R=6371000.,K=height*(2.*R+height),d=-v.y*(R+height);
 float line=sqrt(K)/(R+height);
 float y=max(.0,v.y+line);
 vec3 haze=vec3(.69,.814,.92);
 vec3 high=mix(vec3(.085,.295,.595),vec3(.008,.025,.085),alt);
 vec3 air=mix(high,vec3(.19,.48,.78),exp(-y*8.))+vec3(.50,.34,.14)*exp(-y*33.);
 if(d>0. && d*d>K){
   float dist=K/(d+sqrt(d*d-K));
   vec2 p=(travel+vec2(v.x,-v.z)*dist)/412248.;
   vec3 rgb=texture2D(coast,.5+p).rgb;
   vec3 water=vec3(.065,.211,.326);
   float limit=smoothstep(.35,.5,max(abs(p.x),abs(p.y)));
   vec3 surface=mix(rgb,water,max(limit,smoothstep(.058,.136,rgb.g-rgb.r)));
   float scatter=1.-exp(-dist*.000008);
   air=mix(surface,haze,max(scatter,1.-smoothstep(.0,.017,-v.y-line)));
 }
 gl_FragColor=vec4(mix(c,air,rise),1.);}`,
    }),
  )
  sky.renderOrder = -100
  g.add(sky)
  let rng = random(350)
  aerial(g, i)
  // Bake a turbulent volume into a soft, shaded sprite once per pad.
  const plume = drawMap(192, 192, (c, w, h) => {
    const noise = Float32Array.from({ length: 65536 }, () => rng() - 0.5)
    const n = (x, y) => noise[(x & 255) + ((y & 255) << 8)]
    function field(x, y) {
      let z = 0,
        amplitude = 0.59
      for (let j = 0; j < 6; j++) {
        let a = Math.floor(x),
          b = Math.floor(y),
          u = smooth(x - a),
          v = smooth(y - b)
        z +=
          amplitude *
          ((1 - v) * (n(a, b) * (1 - u) + n(a + 1, b) * u) +
            v * (n(a, b + 1) * (1 - u) + n(a + 1, b + 1) * u))
        amplitude *= 0.57
        let q = x
        x = 1.65 * x + 1.23 * y + 10
        y = -1.23 * q + 1.65 * y
      }
      return z
    }
    let pixels = c.createImageData(w, h),
      data = pixels.data
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let x = (i * 2) / w - 1,
          y = (j * 2) / h - 1,
          d = x * x + y * y,
          f = field(x * 5, y * 5)
        let depth = 0.63 + f * 0.68 - d,
          k = (w * j + i) * 4
        let light = clamp(
          0.65 -
            0.22 * y -
            0.18 * x +
            0.8 * f +
            0.09 * Math.sqrt(Math.max(0, depth)),
        )
        data[k] = data[k + 1] = data[k + 2] = light * 255
        data[k + 3] = 255 * smooth((depth + 0.12) / 0.28) * smooth((1 - d) * 5)
      }
    c.putImageData(pixels, 0, 0)
  })
  plume.colorSpace = T.SRGBColorSpace
  plume.wrapS = plume.wrapT = T.ClampToEdgeWrapping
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
  const met = (t - missions[i].a[0][0]) / 1000
  let launch = i < 2 && met >= 0 && met < (i ? 12284 : 11723)
  let stack = i === 0 && met >= 11723 && met < 468680
  let rem = (missions[i].a.at(-1)?.[0] - t) / 1000
  let key =
    i === 4 ? 'iss' : i >= 2 ? 'voy' : i ? 'orion' : stack ? 'formation' : 'csm'
  if (!launch && !ships[key]) ship(key)
  if (launch && met > (i ? 12155 : 11623)) ship(i ? 'orion' : 'formation')
  if (i === 0 && met > 369700 && met < 369940) prepare()
  if (stack && met > 468500) ship('csm')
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
  let d = [0.028, 0.05, 0.035, 0.035, 0.27][i] * s.zoom
  if (stack && ships[key] && ships[key] !== true)
    d = formation(ships[key], met) * 0.001 * s.zoom
  if (i < 2 && !stack && !launch && ships[key] && ships[key] !== true) {
    let m = ships[key],
      a = approach(i, rem)
    entry(m, rem, i)
    if (rem <= a.drogue + 0.15 && !orbit) {
      $('#marker').hidden = true
      splash(i, m, rem)
      return
    }
    if (rem <= a.entry + 30) d = 0.024 * s.zoom
  }
  if (launch) d = 0.366 * s.zoom * (mobile() ? 1.12 : 1)
  if (i < 2 && mobile()) d *= 1.53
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
  const moonShot =
    i === 1 && s.view === 'mission' && !orbit && focus === 9 && s.autoFilm
  if (moonShot) {
    const shift = mobile() ? 0.02 : 0.17
    camDir
      .copy(outward)
      .applyAxisAngle(realUp, s.yaw + shift)
      .applyAxisAngle(right, -s.tilt + (mobile() ? 0.125 : 0.06))
    fov = clamp((72 * r) / range + 26, 26, 47)
  }
  if (orbit && focus === 9 && i === 0) {
    let pole = axis(9, t).pole
    let across = V().crossVectors(pole, outward).normalize()
    camDir = outward
      .clone()
      .applyAxisAngle(pole, s.yaw - 0.51)
      .applyAxisAngle(across, s.tilt - 0.24)
    top = pole
    aim = dest.clone().addScaledVector(outward, r * 0.38)
    d = r * 4.25 * s.zoom
  }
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
  if (launch && !orbit) {
    $('#marker').hidden = true
    if (profile(i, met).h > 33000) {
      p.from = shipPos.clone()
      p.aim = shipPos
        .clone()
        .addScaledVector(right, 15000)
        .addScaledVector(outward, -8000)
      p.top = outward
      p.fov = 52
      p.dark = true
      renderSpace(p)
    }
    for (let tag of document.querySelectorAll('.tag')) tag.hidden = true
    showLaunch(i, met, createRange)
    return
  }
  renderSpace(p)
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
  {
    m.quaternion.copy(cam.quaternion)
    m.rotateY(i === 4 ? 1.18 : i === 1 ? 0.06 : 0.64)
    m.rotateX(stack ? 0.14 : i === 1 && rem > 1920 ? 1.14 : 0.36)
    m.rotateZ(i === 4 ? -0.85 : stack ? -0.91 : rem < 1100 ? -1.08 : -0.33)
    m.rotateY(s.yaw)
    m.rotateX(s.tilt)
  }
  light.position.copy(shipPos).normalize().negate()
  lens.position.copy(camDir).multiplyScalar((d * 1e3 * 36) / fov)
  lens.fov = fov
  lens.aspect = innerWidth / innerHeight
  lens.up.copy(top)
  lens.lookAt(V())
  lens.setViewOffset(
    innerWidth,
    innerHeight,
    moonShot && !mobile() ? innerWidth * 0.194 : 0,
    (launch ? 0.085 : s.view === 'mission' && s.film?.keys ? 0.082 : 0.04) *
      innerHeight,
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
  const filmMode = s.view === 'mission' && s.film && s.autoFilm && !overview
  if (!filmMode) return drawMission(now)
  const { yaw, tilt, zoom } = s
  const p = s.film.seek(s.t),
    seconds = (s.t - s.film.start) / 1000
  const isLocal = mIndex === 0 && seconds >= 369185 && seconds < 447765
  if (!isLocal && !(mIndex === 1 && seconds > 390000 && seconds < 485000)) {
    s.yaw += 0.34 * Math.sin(p * 0.056) * smooth((seconds - 5) / 25)
    s.tilt += 0.073 * Math.sin(p * 0.04) * smooth((seconds - 16) / 55)
    s.zoom *= 1 + 0.09 * (1 - Math.cos(p * 0.069))
    if (seconds < 30) s.zoom *= mobile() ? 1.06 : 1.04
  }
  try {
    return drawMission(now)
  } finally {
    Object.assign(s, { yaw, tilt, zoom })
  }
}
function drawMission(now) {
  let t = s.t,
    i = mIndex,
    a = missions[i].base || missions[i].a
  if (
    s.view === 'local' ||
    s.view === 'test' ||
    (i === 0 && !overview && t >= a[5][0] - 755000 && t < a[8][0] + 45000)
  ) {
    $('#marker').hidden = true
    localView(now)
    if ($('#tele'))
      $('#tele').textContent =
        'Moře klidu · ' +
        dist(lunarHeight((t - a[0][0]) / 1000) / 1000) +
        ' · rekonstrukce'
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
    let met = (t - a[0][0]) / 1000
    if (met >= 0 && met < (i ? 495 : 709.23)) {
      let { h, ground } = profile(i, met)
      tele =
        'T+' +
        fmt(met, 1) +
        ' s · ' +
        dist(h / 1000) +
        ' · ' +
        (met > 0 ? '≈ ' : '') +
        fmt(ground) +
        ' m/s'
    }
  }
  $('#tele').textContent = tele
  shipView(i, t, focus, i !== 4 && overview)
}

// Sample the actual rendered position in a Moon-fixed frame (east positive).
window.lunarTrack = (met, csm = false) => {
  const t = missions[0].a[0][0] + met * 1000
  const moon = position(9, t),
    v = trajectory(0, t, csm).sub(moon)
  const sun = v.clone().normalize().dot(moon.clone().normalize().negate())
  const local = v.applyQuaternion(orient(9, t).invert())
  return {
    lon: Math.atan2(-local.z, local.x) / rad,
    lat: Math.asin(local.y / local.length()) / rad,
    h: local.length() - 1737.4,
    sun,
  }
}
