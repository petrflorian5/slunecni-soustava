import { zone, wall, parseWall } from './time'
import { V, rad, pi, clamp, read } from './core'
import {
  state as s,
  bodies as B,
  sphere,
  fmt,
  position,
  day,
  eq,
  AU,
  up,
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
} from './main'
import {
  SiderealTime,
  Rotation_EQD_EQJ,
  Rotation_EQJ_EQD,
  RotateVector,
  Vector,
  Equator,
  Observer,
  Horizon,
  Illumination,
} from 'astronomy-engine'
import {
  twoline2satrec,
  propagate,
  gstime,
  eciToEcf,
  ecfToLookAngles,
  eciToGeodetic,
} from 'satellite.js'
const built = read('tle').trim().split(/\r?\n/).slice(-2),
  baseSat = twoline2satrec(...built)
let tle = built,
  sat = baseSat
try {
  let stored = localStorage.getItem('iss_tle')
  if (stored) {
    tle = JSON.parse(stored)
    sat = twoline2satrec(...tle)
  }
} catch {}
export const epoch = () => (sat.jdsatepoch - 2440587.5) * day
export function trackISS(t) {
  const date = new Date(t),
    gm = gstime(date),
    q = propagate(sat, date)?.position
  if (!q || !Number.isFinite(q.x)) return null
  const gd = eciToGeodetic(q, gm)
  const v = eq(
    RotateVector(Rotation_EQD_EQJ(date), new Vector(q.x, q.y, q.z, date)),
  )
  return { v, lat: gd.latitude / rad, lon: gd.longitude / rad, alt: gd.height }
}
function look(t, lat = s.lat, lon = s.lon, rec = sat) {
  let d = new Date(t),
    p = propagate(rec, d)?.position
  if (!p) return { el: -90, az: 0 }
  let a = ecfToLookAngles(
    { latitude: lat * rad, longitude: lon * rad, height: 0 },
    eciToEcf(p, gstime(d)),
  )
  return { el: a.elevation / rad, az: a.azimuth / rad }
}
function passes(start, lat, lon, rec, days = 1) {
  const alt = (t) => look(t, lat, lon, rec).el
  let a = alt(start),
    result = [],
    prev = a >= 0 ? start : null
  for (let t = start + 30000; t <= start + day * days; t += 30000) {
    let b = alt(t)
    if (a >= 0 !== b >= 0) {
      let l = t - 30000,
        h = t
      while (h - l > 5) {
        let m = Math.floor((l + h) / 2)
        if (alt(m) >= 0 === b >= 0) h = m
        else l = m
      }
      if (b >= 0) prev = h
      else if (prev !== null) {
        let x = prev,
          y = h
        for (let i = 0; i < 22; i++) {
          let f = x + (y - x) / 3,
            g = y - (y - x) / 3
          if (alt(f) > alt(g)) y = g
          else x = f
        }
        let peak = (x + y) / 2
        result.push({ a: prev, b: h, peak, el: alt(peak) })
        prev = null
      }
    }
    a = b
  }
  return result
}
let proof
export function check() {
  if (!proof)
    proof = JSON.parse(read('check')).map(([n, lat, lon, arr]) => {
      let list = passes(Date.UTC(2026, 11, 22), lat, lon, baseSat).flatMap(
        (p) => [p.a, p.b],
      )
      let d =
        arr.length === list.length
          ? Math.max(...arr.map((r, j) => Math.abs(r[1] - list[j]) / 1000))
          : Infinity
      return [n, list.length, d]
    })
  return proof
}
const locations = [
  ['Praha', 50.075, 14.438],
  ['Brno', 49.195, 16.607],
  ['Ostrava', 49.821, 18.262],
  ['Plzeň', 49.748, 13.377],
  ['Liberec', 50.767, 15.056],
  ['Olomouc', 49.594, 17.251],
  ['České Budějovice', 48.975, 14.475],
  ['Bratislava', 48.149, 17.108],
  ['Reykjavík', 64.146, -21.942],
  ['Madrid', 40.417, -3.704],
  ['New York', 40.713, -74.006],
  ['Sydney', -33.87, 151.21],
]
export function locationInputs() {
  return (
    '<label>Místo pozorování</label><div class="row"><select id="city">' +
    [['Vlastní souřadnice'], ...locations]
      .map(
        ([n], i) =>
          '<option ' +
          (n === s.city ? 'selected' : '') +
          ' value="' +
          i +
          '">' +
          n +
          '</option>',
      )
      .join('') +
    '</select>' +
    btn('gps', 'LocateFixed', 'Zjistit polohu', 'action', 'GPS') +
    '</div><div class="row"><label>Šířka (°)<input type="number" step="any" id="lat" value="' +
    s.lat +
    '"></label><label>Délka (°)<input type="number" id="lon" step="any" value="' +
    s.lon +
    '"></label></div>'
  )
}
export function attachLocation(fn) {
  $('#city').onchange = (e) => {
    let v = locations[e.target.value - 1]
    if (v) {
      ;[s.city, s.lat, s.lon] = v
      fn()
    }
  }
  for (let key of ['lat', 'lon'])
    $('#' + key).onchange = (e) => {
      let m = key === 'lat' ? 90 : 180
      s[key] = clamp(+e.target.value, -m, m)
      s.city = 'Vlastní souřadnice'
      $('#city').value = 0
      e.target.value = s[key]
      if ($('#pred')) $('#pred').innerHTML = ''
      refresh()
    }
  $('[data-a=gps]').onclick = (e) => {
    e.stopPropagation()
    let fail = () =>
      toast('Poloha není dostupná. Vyberte město nebo souřadnice.')
    if (!navigator.geolocation) return fail()
    navigator.geolocation.getCurrentPosition(
      (v) => {
        s.city = 'GPS'
        s.lat = +v.coords.latitude.toFixed(5)
        s.lon = +v.coords.longitude.toFixed(5)
        fn()
      },
      fail,
      { timeout: 8000 },
    )
  }
}
export function skyPanel() {
  panel(
    'sky',
    'Místní obloha',
    locationInputs() +
      '<label>Mezní magnituda · <strong id="magval">' +
      fmt(s.mag, 1) +
      '</strong></label><input id="mag" type="range" min="0" max="6" step=".1" value="' +
      s.mag +
      '"><label>Čas pozorování · ' +
      zone(s.t) +
      '</label><input id="skydate" type="datetime-local" value="' +
      wall(s.t).slice(0, 16) +
      '"><div class="chips">' +
      chip('map', 'Zobrazit oblohu', true) +
      chip('iss', 'Přelety ISS') +
      '</div><p>Mapa celého nebe se severem nahoře. Okraj kruhu je obzor. Zobrazuje geometrickou polohu těles i ve dne, bez oblačnosti a záře oblohy.</p>',
  )
  attachLocation(skyPanel)
  $('#mag').oninput = (e) => {
    s.mag = +e.target.value
    $('#magval').textContent = fmt(s.mag, 1)
    refresh()
  }
  $('#skydate').onchange = (e) => {
    if (e.target.value) {
      const t = parseWall(e.target.value, s.t)
      if (!Number.isFinite(t)) return toast('Tento čas neexistuje')
      s.t = t
      s.play = false
      update()
    }
  }
}
export function openSky() {
  reset()
  s.view = 'skyview'
  closePanel()
  $('#space').hidden = true
  $('#sky').hidden = false
  $('#compare').hidden = true
  $('#status').innerHTML =
    '<h2>' +
    s.city +
    '</h2><small>' +
    fmt(s.lat, 3) +
    '° / ' +
    fmt(s.lon, 3) +
    '° · mag ≤ ' +
    fmt(s.mag, 1) +
    '</small>'
}
export function issPanel() {
  let age = (Date.now() - epoch()) / day,
    stale = Math.abs(s.t - epoch()) > day * 7,
    valid = trackISS(s.t)
  panel(
    'iss',
    'Stanice ISS',
    '<strong>SGP4 · ' +
      (age >= 0 ? 'stáří ' + fmt(age, 2) + ' dne' : 'budoucí epocha') +
      '</strong><p>Epocha TLE · ' +
      dateTime(epoch()) +
      '<br>Po několika dnech přesnost klesá. Manévry mohou předpověď změnit ihned.</p>' +
      (stale
        ? '<p class="warn">Simulace je více než týden od epochy. Poloha je nespolehlivá.</p>'
        : valid
          ? pair('Výška', fmt(valid.alt, 1) + ' km') +
            pair(
              'Šířka / délka',
              fmt(valid.lat, 2) + '° / ' + fmt(valid.lon, 2) + '°',
            )
          : '') +
      '<div class="chips">' +
      chip('issnow', 'Stanice právě teď', true) +
      chip('tle', 'Vložit TLE') +
      '</div>' +
      locationInputs() +
      '<div class="chips">' +
      chip('predict', 'Počítat přelety', true) +
      chip('map', 'Mapa nebe') +
      '</div><div id="pred"></div><p>Geometrické přelety nad obzorem po dobu 24 hodin od času simulace. Zahrnuty jsou denní i neosvětlené průlety.</p>' +
      row('proof', 'Porovnání se Skyfieldem', 'Nezávislá kontrola výpočtu'),
  )
  attachLocation(issPanel)
  if (!stale) predict()
}
export function predict() {
  let el = $('#pred')
  if (!el) return
  if (Math.abs(s.t - epoch()) > 7 * day) {
    el.innerHTML =
      '<p>Zvolte čas poblíž epochy TLE.</p>' +
      btn('epoch', null, 'Epocha', 'action', 'Přejít na epochu')
    return
  }
  let list = passes(s.t, s.lat, s.lon, sat)
  el.innerHTML =
    '<h3>Přelety · ' +
    s.city +
    '</h3>' +
    (list.length
      ? list
          .map((p) =>
            row(
              'pass' + Math.round(p.peak),
              hour(p.a) + ' – ' + hour(p.b) + ' ' + zone(p.b),
              dateString(p.peak) + ' · maximum ' + fmt(p.el, 1) + '°',
              'Telescope',
            ),
          )
          .join('')
      : '<p>Během následujících 24 hodin žádný přelet.</p>')
}
export function tlePanel() {
  panel(
    'tle',
    'Dráha ISS',
    '<p>Vložte dva řádky pro NORAD 25544. Záznam zůstane uložený v tomto prohlížeči, pokud dovoluje místní úložiště.</p><textarea id="elements" spellcheck="false"></textarea><div class="chips">' +
      chip('savetle', 'Použít', true) +
      chip('basetle', 'Obnovit původní') +
      '</div><a target="_blank" rel="noopener" href="https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE">Aktuální TLE na CelesTrak ↗</a>',
  )
  $('#elements').value = tle.join('\n')
}
export function saveTle(clear) {
  let lines = clear
    ? built
    : $('#elements').value.trim().split(/\r?\n/).slice(-2)
  try {
    if (
      lines.length !== 2 ||
      lines.some(
        (v, i) =>
          !v.startsWith(i + 1 + ' 25544') ||
          v.length !== 69 ||
          [...v.slice(0, 68)].reduce(
            (a, c) => a + (c === '-' ? 1 : Number(c) || 0),
            0,
          ) %
            10 !==
            Number(v[68]),
      )
    )
      throw Error()
    let r = twoline2satrec(...lines),
      ep = (r.jdsatepoch - 2440587.5) * day
    if (
      !Number.isFinite(ep) ||
      !Number.isFinite(propagate(r, new Date(ep))?.position?.x) ||
      r.error
    )
      throw Error()
    sat = r
    tle = lines
    try {
      localStorage.setItem('iss_tle', JSON.stringify(lines))
    } catch {}
    s.t = Date.now()
    issPanel()
  } catch {
    toast('Neplatné TLE. Zkontrolujte oba řádky a kontrolní číslice.')
  }
}
const named = {
  32349: 'Sirius',
  30438: 'Canopus',
  71683: 'Rigil Kentaurus',
  69673: 'Arcturus',
  91262: 'Vega',
  24608: 'Capella',
  24436: 'Rigel',
  37279: 'Procyon',
  27989: 'Betelgeuse',
  11767: 'Polárka',
  97649: 'Altair',
  21421: 'Aldebaran',
  80763: 'Antares',
  102098: 'Deneb',
  65474: 'Spica',
  37826: 'Pollux',
  113368: 'Fomalhaut',
}
const catalog = JSON.parse(read('stars')).map(([ra, dec, m, b, id]) => [
  sphere(ra * rad, dec * rad),
  m,
  b,
  named[id],
])
export function skyDraw() {
  let canvas = $('#sky'),
    c = canvas.getContext('2d'),
    d = Math.min(devicePixelRatio, 2),
    w = innerWidth,
    h = innerHeight,
    small = w < 741
  canvas.width = w * d
  canvas.height = h * d
  c.scale(d, d)
  let r =
      Math.min(w * 0.443, (h - (small ? 334 : 252)) / 2) /
      clamp(s.zoom, 0.4, 2),
    cx = w / 2,
    cy = h / 2 - (small ? 17 : 0),
    t = new Date(s.t),
    angle = SiderealTime(t) * 15 * rad + s.lon * rad,
    lat = s.lat * rad
  let g = c.createRadialGradient(cx, cy, 0, cx, cy, r)
  g.addColorStop(0, '#03060f')
  g.addColorStop(0.79, '#081528')
  g.addColorStop(1, '#153146')
  c.fillStyle = g
  c.strokeStyle = '#92e7f252'
  const circle = (x, y, r, fill = false) => {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * pi)
    fill ? c.fill() : c.stroke()
  }
  circle(cx, cy, r, true)
  c.textAlign = 'center'
  c.font = '12px Manrope'
  c.fillStyle = '#98aeca'
  for (let i = 0; i < 4; i++) {
    let a = (i * pi) / 2
    circle(cx, cy, ((i + 1) * r) / 4)
    c.fillText(
      ['S', 'Z', 'J', 'V'][i],
      cx + (r + 14) * Math.sin(a),
      cy - (r + 14) * Math.cos(a) + 4,
    )
  }
  for (let i = 0; i < 12; i++) {
    let a = (i * pi) / 6
    c.beginPath()
    c.moveTo(cx, cy)
    c.lineTo(cx + r * Math.sin(a), cy - r * Math.cos(a))
    c.stroke()
  }
  const dots = []
  function draw(az, el, m, color, name, mark = 0) {
    if (el < 0 || m > s.mag) return
    let rho = r * (1 - el / 90),
      a = az * rad + s.yaw,
      x = cx - Math.sin(a) * rho,
      y = cy - Math.cos(a) * rho
    c.fillStyle = color
    let size = mark || Math.max(0.45, 2.4 - m * 0.34)
    if (mark) {
      c.shadowBlur = 12
      c.shadowColor = color
    }
    circle(x, y, size, true)
    c.shadowBlur = 0
    if (name) dots.push([name, x, y - size - 5, mark ? color : '#95a9c5'])
  }

  const toJ = (v) =>
    eq(RotateVector(Rotation_EQD_EQJ(t), new Vector(v.x, -v.z, v.y, t)))
  let z = toJ(sphere(angle, lat)),
    north = toJ(sphere(angle, lat + pi / 2)),
    east = toJ(sphere(angle + pi / 2, 0))
  for (let [v, m, b, n] of catalog) {
    if (m > s.mag || v.dot(z) < 0) continue
    draw(
      Math.atan2(v.dot(east), v.dot(north)) / rad,
      Math.asin(v.dot(z)) / rad,
      m,
      b > 1 ? '#ffe3bd' : '#dceeff',
      n,
    )
  }
  let obs = new Observer(s.lat, s.lon, 0)
  for (let i of [0, 1, 2, 4, 5, 6, 7, 8, 9]) {
    let b = B[i],
      q = Equator(b.id, t, obs, true, true),
      a = Horizon(t, obs, q.ra, q.dec)
    draw(
      a.azimuth,
      a.altitude,
      i ? Illumination(b.id, t).mag : -27,
      '#' + b.color,
      b.n,
      i === 9 || !i ? 7 : 4,
    )
  }
  if (Math.abs(s.t - epoch()) < 7 * day) {
    for (let j = -300; j <= 300; j += 5) {
      let a = look(s.t + j * 1000)
      draw(
        a.az,
        a.el,
        -2,
        j ? '#8edce9' : 'white',
        j ? null : 'ISS',
        j ? 1.1 : 5,
      )
    }
  }
  c.font = '600 12px Manrope'
  let placed = []
  for (let [name, x, y, color] of dots.reverse()) {
    if (placed.some((p) => Math.abs(p[0] - x) < 57 && Math.abs(p[1] - y) < 15))
      continue
    c.fillStyle = color
    c.fillText(name, x, y)
    placed.push([x, y])
  }
}
