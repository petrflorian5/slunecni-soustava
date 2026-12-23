import { zone } from './time'
import { V, rad, pi, clamp, url } from './core'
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
import { trajectory } from './missions'
const experiments = [
  [
    'Únik z měsíční pasti',
    'Najděte průchod mezi oblastmi zakázanými energií.',
    'Orbit',
  ],
  [
    'Zelený záblesk',
    'Sledujte lom různých barev při západu Slunce.',
    'Telescope',
  ],
  ['Lov stínu', 'Změřte rychlost měsíčního stínu po Zemi.', 'Globe2'],
  [
    'Ozvěna Voyageru',
    'Kam vyslat signál, aby dorazil k pohybující se sondě?',
    'Radio',
  ],
  [
    'Gravitační prak',
    'Prozkoumejte cenu změny směru v energii dráhy.',
    'Rocket',
  ],
]
export function labPanel() {
  panel(
    'lab',
    'Laboratoř',
    '<p>Pět pokusů s gravitací, světlem a pohybem. Posuvníky mění vstupní podmínky výpočtu.</p>' +
      experiments
        .map(([n, d, ic], i) => row('experiment' + i, n, d, ic))
        .join(''),
  )
}
const rules = [
  [
    ['Směr výstřelu', '°', -180, 180, 1, 145],
    ['Rychlost v rotující soustavě', 'km/s', 0.01, 2.1, 0.005, 0.14],
    ['Doba sledování', 'dní', 1, 65, 1, 24],
  ],
  [
    ['Pravá výška středu', '°', -1.6, 0.6, 0.005, -0.59],
    ['Teplota na povrchu', '°C', -25, 40, 1, 10],
    ['Tlak', 'hPa', 550, 1050, 5, 1015],
  ],
  [['Od začátku měření', 'min', 0, 160, 0.1, 106]],
  [
    ['Anténa přijímače', 'm', 10, 100, 1, 70],
    ['Výkon sondy', 'W', 1, 30, 1, 23],
  ],
  [
    ['Výška průletu', 'km', 500, 440000, 500, 70000],
    ['Rychlost v nekonečnu', 'km/s', 3, 35, 0.5, 12],
    ['Úhel příletu', '°', -180, 180, 1, -105],
  ],
]
const note = [
  'Kruhová omezená úloha tří těles. Bod startuje 55 000 km od středu Měsíce na jeho přivrácené straně. Fialová plocha je pro danou Jacobiho konstantu nedostupná. Integrace Runge–Kutta 4. řádu, bez Slunce.',
  'Trasování paprsků od pozorovatele po 250 m v kulové, exponenciálně řídnoucí atmosféře. Refraktivita suchého vzduchu závisí na vlnové délce. Zelený okraj je pro čitelnost barevně zvýrazněný. Inverze ani oblačnost nejsou zahrnuty.',
  'Průsečík přímky Slunce–Měsíc s rotujícím elipsoidem WGS84. Rychlost středu stínu počítáme ze dvou sousedních poloh. Šířka odpovídá řezu kuželem kolmo k ose stínu.',
  'Čas letu řešíme iterací do budoucí polohy přijímače v obou směrech. Výkon pro pásmo X (8,4 GHz) je ideální odhad podle Friisovy rovnice. Obě antény mají účinnost 55 %, průměr na sondě je 3,7 m. Bez zpoždění elektroniky a ztrát v atmosféře.',
  'Rovinný hyperbolický průlet v přiblížení navazujících kuželoseček. Příletový úhel je vůči rychlosti planety. V její soustavě se zachová velikost rychlosti, vůči Slunci se změní. Bez odporu atmosféry a vlivu měsíců.',
]
let ctx,
  W = 720,
  H = 422,
  landMap,
  mode = 0,
  number = 0,
  values = []
const aqua = '#89eaf6',
  yellow = '#f3c98b',
  dim = '#73899e'
function path(points, col = aqua, width = 2) {
  ctx.strokeStyle = col
  ctx.lineWidth = width
  ctx.beginPath()
  points.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
}
function dot(x, y, r, c = aqua) {
  ctx.fillStyle = c
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * pi)
  ctx.fill()
}
function text(v, x, y, c = '#b7c8dd', size = 21) {
  ctx.fillStyle = c
  ctx.font = '500 ' + size + 'px Manrope'
  ctx.fillText(v, x, y)
}
function mini(x, y, r, color) {
  let g = ctx.createRadialGradient(x - 0.32 * r, y - 0.5 * r, r * 0.18, x, y, r)
  g.addColorStop(0, '#e1e9fa')
  g.addColorStop(0.38, color)
  g.addColorStop(1, '#0c182d')
  dot(x, y, r, g)
}
function draw() {
  if (!$('#graph')) return
  ctx = $('#graph').getContext('2d')
  ctx.fillStyle = '#050b15'
  ctx.fillRect(0, 0, W, H)
  for (let x = 0; x < W; x += 45)
    path(
      [
        [x, 0],
        [x, H],
      ],
      '#122032',
      1,
    )
  for (let y = 0; y < H; y += 45)
    path(
      [
        [0, y],
        [W, y],
      ],
      '#122032',
      1,
    )
  values = rules[number].map((r, i) => +$('#v' + i).value)
  rules[number].forEach(
    (r, i) => ($('#out' + i).textContent = fmt(values[i], 3) + ' ' + r[1]),
  )
  $('#calc').innerHTML = [trap, refraction, shadow, signal, slingshot][number](
    ...values,
  )
}
export function experiment(i, option = i === 4 ? 1 : 0) {
  number = i
  mode = option
  const choices = [
    [],
    [],
    [],
    ['Voyager 1', 'Voyager 2'],
    ['Země', 'Jupiter', 'Saturn', 'Neptun'],
  ][i]
  panel(
    'experiment',
    experiments[i][0],
    '<div class="row">' +
      btn('lab', 'ArrowLeft', 'Zpět', '', 'Laboratoř') +
      '<small>0' +
      (i + 1) +
      ' / 05</small></div>' +
      (choices.length
        ? '<div class="chips">' +
          choices
            .map((n, j) => chip('experiment' + i + '_' + j, n, j === mode))
            .join('') +
          '</div>'
        : '') +
      '<canvas id="graph" width="720" height="422"></canvas><div id="calc"></div>' +
      rules[i]
        .map(
          ([n, u, l, h, step, v], j) =>
            '<label class="row">' +
            n +
            '<strong id="out' +
            j +
            '"></strong></label><input id="v' +
            j +
            '" type="range" min="' +
            l +
            '" max="' +
            h +
            '" step="' +
            step +
            '" value="' +
            v +
            '">',
        )
        .join('') +
      (i === 2
        ? btn(
            'stampshadow',
            'Globe2',
            'Ukázat na Zemi',
            'action',
            'Ukázat na Zemi',
          )
        : '') +
      '<p>' +
      note[i] +
      '</p>',
    true,
  )
  rules[i].forEach((r, j) => ($('#v' + j).oninput = draw))
  draw()
}
function trap(alpha, speed, days) {
  const mu = 4902.8 / (398600.44 + 4902.8),
    unit = 384400,
    tau = Math.sqrt(unit ** 3 / 403503.24)
  const start = 1 - mu - 55000 / unit,
    v = (speed * tau) / unit
  let q = [start, 0, v * Math.cos(alpha * rad), v * Math.sin(alpha * rad)]
  function energy(x, y) {
    return (
      x * x +
      y * y +
      2 * ((1 - mu) / Math.hypot(x + mu, y) + mu / Math.hypot(x - 1 + mu, y))
    )
  }
  const jac = energy(start, 0) - v * v,
    sc = 470,
    cx = 145,
    cy = H / 2
  ctx.fillStyle = '#392658'
  for (let i = 0; i < W; i += 3)
    for (let j = 0; j < H; j += 3)
      if (energy((i - cx) / sc, (cy - j) / sc) < jac) ctx.fillRect(i, j, 3, 3)
  function deriv([x, y, v, w]) {
    let a = (1 - mu) / Math.hypot(x + mu, y) ** 3,
      b = mu / Math.hypot(x - 1 + mu, y) ** 3
    return [
      v,
      w,
      2 * w + x - a * (x + mu) - b * (x - 1 + mu),
      -2 * v + y - (a + b) * y,
    ]
  }
  let end = (days * 86400) / tau,
    t = 0,
    status = 'Volný let',
    pts = [[cx + sc * start, cy]],
    err = 0
  for (let k = 0; k < 20000 && t < end; k++) {
    let [x, y] = q,
      r1 = Math.hypot(x + mu, y),
      r2 = Math.hypot(x - 1 + mu, y)
    if (r1 < 6371 / unit || r2 < 1737.4 / unit) {
      status = r1 < 0.02 ? 'Dopad na Zemi' : 'Dopad na Měsíc'
      break
    }
    if (r1 > 3) {
      status = 'Za 3 vzdálenostmi Měsíce'
      break
    }
    let h = Math.min(
      end - t,
      0.005,
      0.035 * Math.sqrt(Math.min(r1 ** 3, r2 ** 3 / mu)),
    )
    let shift = (p, u) => q.map((x, j) => x + p[j] * u)
    let a = deriv(q),
      b = deriv(shift(a, h / 2)),
      c = deriv(shift(b, h / 2)),
      d = deriv(shift(c, h))
    q = q.map((x, j) => x + (h * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6)
    t += h
    err = Math.max(
      err,
      Math.abs(energy(q[0], q[1]) - q[2] ** 2 - q[3] ** 2 - jac),
    )
    pts.push([cx + sc * q[0], cy - sc * q[1]])
  }
  path(pts, aqua, 2.2)
  dot(...pts[0], 6, yellow)
  dot(...pts.at(-1), 5)
  mini(cx - sc * mu, cy, 9, '#3f7de1')
  mini(cx + sc * (1 - mu), cy, 4, '#aaa79f')
  text('Země', cx - 34, cy + 38)
  text('Měsíc', cx + sc - 30, cy + 38)
  text('C = ' + fmt(jac, 5), 18, 33, aqua)
  text('L₁', cx + sc * 0.836 - 12, cy - 21, yellow, 18)
  dot(cx + sc * 0.836, cy, 3, yellow)
  return (
    pair('Výsledek po ' + fmt((t * tau) / 86400, 2) + ' d', status) +
    pair('Max. změna konstanty C', err.toExponential(2))
  )
}
function refraction(center, temp, pressure) {
  function ray(el, lambda) {
    let k = 1 / (lambda * lambda),
      n =
        ((8342.13 + 2406030 / (130 - k) + 15997 / (38.9 - k)) *
          1e-8 *
          (pressure / 1013.25) *
          288.15) /
        (temp + 273.15)
    let x = 6371,
      y = 0,
      a = el * rad,
      H = (8.42 * (temp + 273.15)) / 288.15
    for (let i = 0; i < 4100; i++) {
      let r = Math.hypot(x, y)
      if (r > 6440) break
      let c = Math.cos(a),
        s = Math.sin(a),
        eta = n * Math.exp((6371 - r) / H)
      a -= (((0.25 * eta) / (1 + eta)) * (x * c - y * s)) / r / H
      x += 0.25 * s
      y += 0.25 * c
    }
    return a / rad
  }
  let scale = 465,
    cx = W / 2,
    baseline = 362
  let grad = ctx.createLinearGradient(0, 0, 0, baseline)
  grad.addColorStop(0, '#14283d')
  grad.addColorStop(1, '#bb6941')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, baseline)
  let edges = [0, 0, 0],
    rgb = [0.66, 0.53, 0.45]
  ctx.globalCompositeOperation = 'lighter'
  for (let k = 0; k < 3; k++) {
    ctx.fillStyle = ['#cf0000', '#00ae00', '#00004b'][k]
    for (let j = 0; j <= baseline; j++) {
      let el = j / scale,
        a = ray(el, rgb[k]),
        dh = a - center
      if (Math.abs(dh) < 0.2666) {
        let w = scale * Math.sqrt(0.2666 ** 2 - dh * dh)
        ctx.fillRect(cx - w, baseline - j, 2 * w, 1)
        edges[k] = j
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over'
  path(
    [
      [0, baseline],
      [W, baseline],
    ],
    yellow,
    2,
  )
  text('Obzor', 18, baseline + 36)
  text('Zvětšený horní okraj', 17, 33, '#f8e7ce', 19)
  for (let j = 0; j < 28; j++) {
    let y = edges[1] + 13 - j
    ctx.fillStyle =
      y <= 0
        ? '#142133'
        : y > edges[1]
          ? '#753d2e'
          : y > edges[0]
            ? '#83d991'
            : '#ffce94'
    ctx.fillRect(21, 46 + 4 * j, 168, 4)
  }
  return (
    pair('Refrakce na obzoru', fmt(-ray(0, 0.53) * 60, 2) + '′') +
    pair(
      'Rozestup červené a zelené',
      fmt((ray(0, 0.66) - ray(0, 0.53)) * 3600, 1) + '″',
    )
  )
}
export const eclipseT = Date.UTC(2026, 7, 12, 16)
export function hit(t) {
  let o = apparent(9, t),
    sun = apparent(0, t),
    d = o.clone().sub(sun).normalize()
  let a = 6378.137,
    b = 6356.752,
    ell = (v, w) => (v.x * w.x + v.z * w.z) / (a * a) + (v.y * w.y) / (b * b)
  let A = ell(d, d),
    F = ell(o, d),
    disc = F * F - A * (ell(o, o) - 1)
  if (disc < 0 || F > 0) return null
  let h = (-F - Math.sqrt(disc)) / A
  let pos = o
    .clone()
    .addScaledVector(d, h)
    .applyQuaternion(orient(3, t).invert())
  return {
    pos,
    lat: Math.atan2(pos.y * (a / b) ** 2, Math.hypot(pos.x, pos.z)) / rad,
    lon: Math.atan2(-pos.z, pos.x) / rad,
    width: 2 * (1737.4 - (h * (695700 - 1737.4)) / sun.distanceTo(o)),
  }
}
let track
function shadow(minutes) {
  if (!landMap) {
    landMap = new Image()
    landMap.onload = () => {
      if (number === 2) draw()
    }
    landMap.src = url('3.webp')
  }
  if (landMap.complete && landMap.naturalWidth)
    ctx.drawImage(landMap, 0, 0, W, 360)
  ctx.fillStyle = '#03091856'
  ctx.fillRect(0, 0, W, 360)
  if (!track)
    track = Array.from({ length: 321 }, (_, i) =>
      hit(eclipseT + 30000 * i),
    ).filter(Boolean)
  let xy = (v) => [(v.lon + 180) * 2, (90 - v.lat) * 2]
  let pts = track.map(xy)
  for (let j = 1; j < pts.length; j++)
    if (Math.abs(pts[j - 1][0] - pts[j][0]) < 50)
      path([pts[j - 1], pts[j]], yellow, 3)
  let t = eclipseT + minutes * 60000,
    h = hit(t),
    h2 = hit(t + 1000)
  text(hour(t) + ' ' + zone(t) + '    ·    12. 8. 2026', 19, 398)
  if (!h) return pair('Osa stínu', 'Mimo Zemi')
  let [x, y] = xy(h)
  dot(x, y, 13, '#0407149c')
  dot(x, y, 6, aqua)
  return (
    pair('Střed stínu', fmt(h.lat, 2) + '° / ' + fmt(h.lon, 2) + '°') +
    pair('Rychlost', h2 ? fmt(h.pos.distanceTo(h2.pos), 2) + ' km/s' : '—') +
    pair('Průměr umbry', fmt(h.width, 1) + ' km')
  )
}
function signal(diameter, power) {
  let t = s.t
  if (t < missionsBegin(mode) || t > Date.UTC(2027, 11, 1)) t = Date.now()
  const earth = position(3, t)
  let out = 0,
    back = 0
  for (let i = 0; i < 5; i++)
    out = trajectory(mode + 2, t + out * 1000).distanceTo(earth) / C
  let probe = trajectory(mode + 2, t + out * 1000)
  for (let i = 0; i < 5; i++)
    back = position(3, t + (out + back) * 1000).distanceTo(probe) / C
  let drift = position(3, t + (out + back) * 1000).distanceTo(earth)
  let lambda = (C * 1000) / 8.4e9,
    pr =
      power *
      0.55 ** 2 *
      ((pi * diameter * 3.7) / (4 * lambda * back * C * 1000)) ** 2
  path(
    [
      [90, 95],
      [634, 205],
      [90, 324],
    ],
    aqua,
    2,
  )
  for (let j of [0, 1]) {
    let d = j ? -1 : 1,
      x = 366,
      y = j ? 264 : 151
    path(
      [
        [x - d * 13, y - 12],
        [x + d * 8, y],
        [x - d * 13, y + 8],
      ],
      yellow,
      3,
    )
  }
  mini(90, 95, 20, '#3e8ecb')
  mini(90, 324, 20, '#3e8ecb')
  dot(634, 205, 8, yellow)
  text('Země · ' + dateString(t) + ' ' + hour(t), 30, 46)
  text('Voyager ' + (mode + 1), 551, 165, yellow)
  text('Návrat · ' + dateTime(t + (out + back) * 1000), 30, 391)
  text(fmt(out / 3600, 4) + ' h', 268, 112, aqua)
  text(fmt(back / 3600, 4) + ' h', 268, 313, aqua)
  return (
    pair('Celková doba', fmt((out + back) / 3600, 3) + ' h') +
    pair('Posun Země mezi signály', dist(drift)) +
    pair('Přijatý výkon', pr.toExponential(2) + ' W')
  )
}
function missionsBegin(mode) {
  return Date.UTC(1977, mode ? 7 : 8, mode ? 21 : 6)
}
function slingshot(h, v, ang) {
  let i = [3, 5, 6, 8][mode],
    b = B[i],
    mu = b.gm,
    r = b.r + h,
    e = 1 + (r * v * v) / mu,
    turn = 2 * Math.asin(1 / e),
    a = ang * rad
  let planet =
    position(i, s.t + 300000).distanceTo(position(i, s.t - 300000)) / 600
  let u = (x) => Math.hypot(planet + v * Math.cos(x), v * Math.sin(x)),
    delta = u(a + turn) - u(a)
  let max = Math.acos(-1 / e),
    pts = [],
    sc = 74 / r,
    center = [360, 210]
  for (let j = -220; j <= 220; j++) {
    let f = (max * j) / 221,
      rr = (sc * r * (1 + e)) / (1 + e * Math.cos(f)),
      az = a + turn / 2 - pi / 2 + f
    pts.push([360 + rr * Math.cos(az), 210 - rr * Math.sin(az)])
  }
  path(pts, aqua, 3)
  mini(...center, Math.max(3, sc * b.r), '#c08056')
  dot(...pts[220], 5, yellow)
  path(
    [
      [50, 373],
      [198, 373],
      [179, 361],
      [198, 373],
      [179, 385],
    ],
    yellow,
    3,
  )
  text('Pohyb planety', 214, 380, yellow)
  text(b.n, 22, 40)
  return (
    pair('Úhel vychýlení', fmt(turn / rad, 2) + '°') +
    pair(
      'Rychlost vůči Slunci',
      fmt(u(a), 2) + ' → ' + fmt(u(a + turn), 2) + ' km/s',
    ) +
    pair('Změna rychlosti', (delta > 0 ? '+' : '') + fmt(delta, 2) + ' km/s')
  )
}
