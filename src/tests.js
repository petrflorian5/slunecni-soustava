import { flybys, voyager, joins } from './flyby'
import { V, rad, pi, clamp, read, url, renderer } from './core'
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
  C,
  axis,
  apparent,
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
import { trajectory, openLocal, renderMission, shipView } from './missions'
import { renderSpace } from './render'
import { hit } from './lab'
import { check } from './sky'
const tests = [
  [
    'Východ Země',
    '1968-12-24T16:39:39',
    'earthrise',
    'Apollo 8 · NASA, AS08-14-2383',
    'Odhad stanoviště na kruhové dráze ve výšce 110 km. Odhad podle kráteru Anders’ Earthrise. Podklad LROC WAC.',
  ],
  [
    'Modrá planeta',
    '1972-12-07T10:39:00',
    'marble',
    'Apollo 17 · NASA, AS17-148-22727',
    'Odhad stanoviště ve vzdálenosti 29 000 km od povrchu. Oblačnost je ilustrační.',
  ],
  [
    'Bleděmodrá tečka',
    '1990-02-14T04:48:00',
    'pale',
    'Voyager 1 · NASA/JPL-Caltech',
    'Zorné pole 0,424°. Země je menší než pixel. Odlesk uvnitř objektivu není simulován.',
  ],
  [
    'Saturn v protisvětle',
    '2013-07-19T21:27:00',
    'cass',
    'Cassini · NASA/JPL-Caltech/SSI',
    'Poloha Cassini podle JPL. Referencí je složená mozaika s delší expozicí.',
  ],
  [
    'Aldrin u modulu Eagle',
    '1969-07-21T04:39:00',
    'ref',
    'Apollo 11 · NASA, GPN-2000-001102',
    'Rekonstrukce. Sken Armstrongova skafandru, doplněný batoh a seismometr. Stanoviště fotografa a čas jsou odhady.',
  ],
  [
    'Úplné zatmění Slunce',
    '2026-08-12T17:46:00',
    'eclipseref',
    'Předpověď NASA/GSFC · Fred Espenak',
    'Spusťte čas. Střed stínu se posouvá přes Grónsko, Island a Španělsko. Referencí je mapa průběhu.',
  ],
  [
    'Přechod Venuše',
    '2012-06-06T01:29:00',
    'trans',
    'NASA/SDO · AIA, 30,4 nm',
    'Geocentrický pohled. Snímek je v ultrafialovém oboru, model je ve viditelných barvách.',
  ],
  [
    'Velká konjunkce',
    '2020-12-21T18:20:00',
    'conjref',
    'NASA · předpověď pro 22:15 UTC',
    'Geocentrický úhel mezi středy Jupiteru a Saturnu. Referenční mapa NASA je o necelé čtyři hodiny pozdější.',
  ],
  [
    'Artemis II u Měsíce',
    '2026-04-06T22:59:00',
    'art',
    'NASA · ART002E009288',
    'Obě extrémní vzdálenosti jsou vypočtené z nezávislých řad Horizons vůči Měsíci a Zemi. Foto z průletu dokumentuje jiný úhel.',
  ],
  [
    'Voyager 1 u Jupiteru',
    '1979-03-05T12:04:00',
    'vref',
    'NASA/JPL · PIA01384',
    'Průlet podle JPL Horizons. Referenční fotografie Jupiteru pochází z jiného okamžiku.',
  ],
  ['Přelety ISS', '', '', '', ''],
  ['Výkon a velikost', '', '', '', ''],
]
for (let f of flybys.slice(1))
  tests.push([
    f.label,
    new Date(f.t).toISOString().slice(0, -1),
    f.key,
    'NASA/JPL · ' + f.image,
    'Pohled ze sondy při největším přiblížení. Archivní snímek zachycuje jiný okamžik. Dráha podle JPL Horizons, vztažená ke středu planety. Odchylka od zadání ' +
      fmt(f.range - f.reference, 2) +
      ' km.',
  ])
const flyIndex = (i) => (i === 9 ? 0 : i >= 12 ? i - 11 : -1)
let cur = 0,
  images = {},
  records
function extreme(key, date, sign) {
  let l = date - 3600000,
    r = date + 3600000
  const f = (t) => sample(key, t).length() * sign
  for (let j = 0; j < 39; j++) {
    let a = l + (r - l) / 3,
      b = r - (r - l) / 3
    if (f(a) < f(b)) r = b
    else l = a
  }
  return [l, sign * f(l)]
}
function data() {
  if (!records) {
    const time = (i) => Date.parse(tests[i][1] + 'Z')
    let a = extreme('arm', time(8), 1),
      b = extreme('ar', time(8), -1),
      c = [flybys[0].t, flybys[0].range]
    records = {
      a,
      b,
      c,
      joinError: joins(),
      flybys: flybys.map((f) => [
        f.label,
        new Date(f.t).toISOString(),
        voyager(f.mission, f.t).distanceTo(position(f.planet, f.t)),
        f.reference,
      ]),
      angle: (apparent(5, time(7)).angleTo(apparent(6, time(7))) / rad) * 60,
      venus: (apparent(2, time(6)).angleTo(apparent(0, time(6))) / rad) * 60,
    }
  }
  return records
}
export function testsPanel() {
  const { a, b, c, angle, venus } = data()
  let sub = [
    'Apollo 8 · 1968',
    'Apollo 17 · 1972',
    'Voyager 1 · 1990',
    'Cassini · 2013',
    'Moře klidu · 1969',
    '12. 8. 2026 · střed stínu',
    '2012 · od středu ' + fmt(venus, 2) + '′',
    '2020 · rozestup ' + fmt(angle, 2) + '′',
    fmt(a[1] - 1737.4) + ' km nad Měsícem · ' + fmt(b[1]) + ' km od Země',
    fmt(c[1]) + ' km od středu',
    'Největší odchylka ' + fmt(Math.max(...check().map((x) => x[2])), 3) + ' s',
    'Měření na tomto zařízení',
    ...flybys
      .slice(1)
      .map(
        (f) =>
          fmt(f.range) + ' km od středu · ' + new Date(f.t).getUTCFullYear(),
      ),
  ]
  panel(
    'tests',
    'Srovnání',
    pair('Vykreslování', '<span id="fps">Měřím…</span>') +
      pair('Úvodní načtení', fmt(window.firstBytes / 1e6, 3) + ' MB') +
      tests
        .map(([n], i) =>
          row(
            'test' + i,
            '<strong>' + String(i + 1).padStart(2, '0') + '</strong>　' + n,
            sub[i],
          ),
        )
        .join('') +
      '<p>Historické snímky slouží pouze ke srovnání. Kamera používá stejná tělesa a výpočty jako celý model. Přesnost jednotlivých rekonstrukcí se liší.</p>',
  )
}
export function openTest(i, set) {
  if (i === 10) return window.app.act('proof')
  if (i === 11) {
    let c = renderer.domElement
    panel(
      'tests',
      'Výkon',
      pair('Aktuální snímkování', '<span id="fps">Měřím…</span>') +
        pair('Úvodní načtení', fmt(window.firstBytes) + ' B') +
        pair('Velikost HTML', fmt(window.artifactBytes) + ' B') +
        pair('Rozlišení plátna', c.width + ' × ' + c.height) +
        pair('První snímek', fmt(s.first, 0) + ' ms') +
        '<p>Úvodní načtení sčítá HTML a soubory vyžádané do prvního měření, před HTTP kompresí. Průměr počtu vykreslených snímků za poslední interval měření (nejméně 1,1 s). Cíl je 60 sn./s na počítači, 30 na telefonu. Údaj o prvním snímku začíná navigací a končí prvním odesláním kresby do WebGL. Začátek nezahrnuje dobu stahování u místních kopií.</p>' +
        row('tests', 'Zpět na zkoušky', '', 'ArrowLeft'),
    )
    return
  }
  cur = i
  let [name, when, key, credit, desc] = tests[i],
    d = data()
  if (i === 4) openLocal(0)
  reset()
  s.view = 'test'
  s.t =
    set ??
    flybys[flyIndex(i)]?.t ??
    (i === 8 ? d.a[0] : i === 9 ? d.c[0] : Date.parse(when + 'Z'))
  s.play = false
  s.rate = i === 5 ? 60 : i === 6 ? 600 : 1
  $('#space').hidden = false
  $('#sky').hidden = true
  closePanel()
  if (!images[key]) images[key] = url(key + '.webp')
  $('#compare').hidden = false
  $('#compare').innerHTML =
    '<img alt="' +
    credit +
    '" src="' +
    images[key] +
    '"><b>' +
    credit +
    '</b><p>' +
    desc +
    '</p>'
  $('#status').innerHTML =
    '<div class="eyebrow">Zkouška ' +
    (i + 1) +
    ' / ' +
    tests.length +
    '</div><h2>' +
    name +
    '</h2><p id="measurement"></p><div class="chips">' +
    chip('test' + (i === 12 ? 9 : i ? i - 1 : 16), '‹') +
    chip('tests', 'Srovnání') +
    chip('test' + (i === 9 ? 12 : i === 16 ? 0 : i + 1), '›') +
    (i === 5
      ? chip('experiment2', 'Trasa')
      : i === 8
        ? chip('farthest', 'Maximum')
        : '') +
    '</div>'
}
export function farthest() {
  openTest(8, data().b[0])
}
export function renderTest(now) {
  let i = cur,
    t = s.t,
    m = $('#measurement'),
    earth = position(3, t),
    moon = position(9, t),
    from,
    aim,
    top = up.clone(),
    fov = 10,
    geo = false,
    body = 3
  let small = mobile(),
    text = ''
  if (i === 4) {
    renderMission(now)
    return
  }
  if (i === 0) {
    let e = earth.clone().sub(moon).normalize(),
      north = up.clone().addScaledVector(e, -e.y).normalize()
    north = moon.clone().negate().normalize()
    north
      .addScaledVector(e, -north.dot(e))
      .normalize()
      .applyAxisAngle(e, -0.178)
    let th = Math.asin(1737.4 / 1847.4) + rad * 3.2
    let n = e
      .clone()
      .multiplyScalar(-Math.cos(th))
      .addScaledVector(north, Math.sin(th))
    from = moon.clone().addScaledVector(n, 1847.4)
    aim = earth.clone().addScaledVector(north, -3100)
    top = n.applyAxisAngle(e, -0.1)
    fov = 12.4
    text = 'Odhad dráhy · 110 km nad Měsícem'
  } else if (i === 1) {
    from = earth
      .clone()
      .addScaledVector(
        sphere(37 * rad, -27 * rad).applyQuaternion(orient(3, t)),
        35371,
      )
    aim = earth
    fov = 32
    text = 'Odhad stanoviště Apolla 17'
  } else if (i === 2) {
    from = trajectory(2, t)
    aim = earth
    fov = 0.424
    text =
      dist(from.distanceTo(earth)) +
      ' · ' +
      fmt(((2 * Math.asin(6371 / from.distanceTo(earth))) / rad) * 3600, 3) +
      '″'
  } else if (i === 3) {
    aim = position(6, t)
    from = aim.clone().add(sample('cas', t))
    top = axis(6, t).pole
    fov = 16.5
    body = 6
    text =
      'Země ' +
      fmt(earth.clone().sub(from).angleTo(aim.clone().sub(from)) / rad, 3) +
      '° od středu Saturnu'
  } else if (i === 5) {
    let h = hit(t),
      axisView = sphere(-24 * rad, 57 * rad).applyQuaternion(orient(3, t))
    aim = earth
    from = aim.clone().addScaledVector(axisView, 26400)
    fov = 35
    text = h
      ? 'Stín · ' + fmt(h.lat, 2) + '° / ' + fmt(h.lon, 2) + '°'
      : 'Osa stínu je mimo Zemi'
  } else if (i === 6 || i === 7) {
    geo = true
    from = earth
    let a = apparent(i === 6 ? 0 : 5, t),
      b = apparent(i === 6 ? 2 : 6, t)
    let angle = (a.angleTo(b) / rad) * 60
    text = (i === 6 ? 'Od středu Slunce ' : 'Rozestup ') + fmt(angle, 3) + '′'
    if (i === 7)
      a = a
        .clone()
        .normalize()
        .add(b.clone().normalize())
        .multiplyScalar(3 * AU)
    aim = earth.clone().add(a)
    body = i === 6 ? 0 : 5
    fov = i === 6 ? 0.79 : 0.18
  } else if (i === 8 || flyIndex(i) >= 0) {
    let f = flybys[flyIndex(i)],
      k = i === 8 ? 9 : f.planet
    if (i === 8)
      text =
        fmt(sample('arm', t).length() - 1737.4, 1) +
        ' km nad Měsícem · ' +
        fmt(sample('ar', t).length()) +
        ' km od Země'
    else
      text =
        fmt(trajectory(f.mission, t).distanceTo(position(k, t)), 1) +
        ' km od středu · ' +
        dateTime(t)
    m.textContent = text
    aim = position(k, t)
    from =
      i === 8 ? aim.clone().add(sample('arm', t)) : trajectory(f.mission, t)
    body = k
    fov =
      i === 8
        ? 39
        : (2 *
            Math.atan(
              Math.tan(Math.asin(B[k].r / f.range)) * (k === 6 ? 2.45 : 1.39),
            )) /
          rad
  }
  m.textContent = text
  let delta = from.clone().sub(aim)
  if (!geo) {
    delta
      .applyAxisAngle(top, s.yaw)
      .applyAxisAngle(V().crossVectors(top, delta).normalize(), s.tilt)
    from = aim.clone().add(delta)
  }
  renderSpace({
    from,
    aim,
    geo,
    top,
    fov: clamp(
      fov *
        s.zoom *
        (small
          ? Math.max(1.7, ((i === 3 ? 1.54 : 1.04) * innerHeight) / innerWidth)
          : innerWidth < 1050
            ? 1.22
            : 1.06),
      0.012,
      125,
    ),
    x: small ? 0 : -0.082,
    y: small ? -0.105 : 0.025,
    i: body,
    dark: true,
    instrument: true,
  })
}
export function debugStats() {
  let d = data()
  return [
    d,
    check(),
    [17 + 28 / 60, 17 + 46 / 60, 18 + 28 / 60].map((x) =>
      hit(Date.UTC(2026, 7, 12) + 3600000 * x),
    ),
  ]
}
