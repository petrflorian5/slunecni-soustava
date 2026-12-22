import { V, rad, pi, clamp, read } from './core'
import * as T from 'three'
import {
  Rotation_EQD_EQJ,
  RotateVector,
  Vector,
  HelioVector,
  GeoMoon,
  MakeTime,
  RotationAxis,
  SiderealTime,
  JupiterMoons,
  GeoVector,
} from 'astronomy-engine'
export const day = 86400000,
  J = 946728000000,
  AU = 149597870.7,
  C = 299792.458,
  up = V(0, 1, 0),
  xAxis = V(1, 0, 0),
  eq = (v) => V(v.x, v.z, -v.y),
  fmt = (x, n = 0) => x.toLocaleString('cs-CZ', { maximumFractionDigits: n })
export const H = JSON.parse(read('horizons'))
export function sample(key, time) {
  let a = H[key],
    t = MakeTime(new Date(time)).tt * 86400,
    i = 0,
    j = a.length - 1
  while (j - i > 1) {
    let k = (i + j) >> 1
    if (a[k][0] > t) j = k
    else i = k
  }
  let p = a[i],
    q = a[j],
    dt = q[0] - p[0],
    s = clamp((t - p[0]) / dt),
    b = s * s * (3 - 2 * s)
  const at = (k) =>
    p[k] * (1 - b) +
    q[k] * b +
    dt * s * (1 - s) * ((1 - s) * p[k + 3] - s * q[k + 3])
  return V(at(1), at(3), -at(2))
}
const source = [
  [
    'Sun',
    'Slunce',
    695700,
    0,
    0,
    'ffbc62',
    'Hvězda',
    'V jádru se vodík mění v helium. Světlo ze slunečního povrchu letí k Zemi zhruba osm minut.',
    132712440018,
  ],
  [
    'Mercury',
    'Merkur',
    2439.7,
    0.3871,
    87.969,
    'c6bab3',
    'Kamenná planeta',
    'Nejmenší planeta soustavy. Od jednoho východu Slunce k dalšímu tu uplynou dva místní roky.',
    22032,
  ],
  [
    'Venus',
    'Venuše',
    6051.8,
    0.7233,
    224.701,
    'ffc990',
    'Kamenná planeta',
    'Pod oblaky kyseliny sírové panuje teplota kolem 465 °C. Venuše se otáčí opačně než Země.',
    324859,
  ],
  [
    'Earth',
    'Země',
    6371,
    1,
    365.256,
    '68baff',
    'Kamenná planeta',
    'Jediná planeta, na které známe život. Oceány pokrývají přes sedmdesát procent jejího povrchu.',
    398600.44,
  ],
  [
    'Mars',
    'Mars',
    3389.5,
    1.5237,
    686.98,
    'f18764',
    'Kamenná planeta',
    'Rezavý povrch ukrývá stopy řek. Nad pláněmi se zvedá štítová sopka Olympus Mons.',
    42828,
  ],
  [
    'Jupiter',
    'Jupiter',
    69911,
    5.203,
    4332.59,
    'e9b18b',
    'Plynný obr',
    'Největší planeta soustavy. V její atmosféře už po staletí víří Velká rudá skvrna.',
    126686534,
  ],
  [
    'Saturn',
    'Saturn',
    58232,
    9.537,
    10759.22,
    'ebcf9e',
    'Plynný obr',
    'Šestá planeta od Slunce. Její prstence tvoří miliardy částic vodního ledu, od drobných zrnek až po celé balvany.',
    37931187,
  ],
  [
    'Uranus',
    'Uran',
    25362,
    19.19,
    30688.5,
    'a9ecee',
    'Ledový obr',
    'Osa rotace leží téměř v rovině dráhy. Na pólech trvá den i noc zhruba 42 pozemských let.',
    5793939,
  ],
  [
    'Neptune',
    'Neptun',
    24622,
    30.069,
    60182,
    '668fff',
    'Ledový obr',
    'V atmosféře nejvzdálenější planety vanou větry rychlostí přes dva tisíce kilometrů za hodinu.',
    6836529,
  ],
  [
    'Moon',
    'Měsíc',
    1737.4,
    384400 / AU,
    27.322,
    'ddd8ce',
    'Měsíc Země',
    'Vázaná rotace k nám obrací stále stejnou polokouli. V Moři klidu přistálo 20. července 1969 Apollo 11.',
    4902.8,
  ],
  [
    'Pluto',
    'Pluto',
    1188.3,
    39.48,
    90560,
    'dac8b9',
    '',
    'Ledovce v oblasti Sputnik Planitia tvoří hlavně zmrzlý dusík.',
    869.6,
  ],
  [
    'd1',
    'Ceres',
    469.7,
    2.77,
    1681.6,
    'bfbdb7',
    '',
    'V kráteru Occator se lesknou světlé usazeniny solí.',
    62.63,
  ],
  [
    'd136199',
    'Eris',
    1163,
    67.86,
    203830,
    'dedfe3',
    '',
    'Vzdálený ledový svět je hmotnější než Pluto. Doprovází ho měsíc Dysnomia.',
    1108,
  ],
  [
    'd136108',
    'Haumea',
    798,
    43.1,
    103410,
    'c9cec8',
    '',
    'Rychlá rotace protáhla její tvar. Zákryt hvězdy odhalil úzký prstenec.',
    267,
  ],
  [
    'd136472',
    'Makemake',
    715,
    45.55,
    111845,
    'cd9278',
    '',
    'Na červenavém povrchu tohoto tělesa Kuiperova pásu je zmrzlý metan.',
    null,
  ],
]
export const bodies = source.map(
  ([id, n, r, a, p, color, type, desc, gm], i) => ({
    id,
    n,
    r,
    a: a * AU,
    p,
    color,
    type: type || 'Trpasličí planeta',
    desc,
    gm,
    i,
    parent: i === 9 ? 3 : 0,
  }),
)
const known = {
  Io: 'Slapové síly pohánějí stovky aktivních sopek.',
  Europa: 'Pod ledovou kůrou se pravděpodobně rozlévá slaný oceán.',
  Ganymede: 'Největší měsíc soustavy má vlastní magnetické pole.',
  Callisto: 'Starý povrch nese stopy nesčetných impaktů.',
  Titan: 'Hustou dusíkovou atmosférou prší metan do polárních jezer.',
  Enceladus: 'Z prasklin u jižního pólu tryská voda a led.',
  Phobos: 'Pomalu klesá k Marsu a jednou jej roztrhají slapové síly.',
  Triton: 'Obíhá opačně, než se Neptun otáčí. Nejspíš jde o zachycené těleso.',
}
for (let s of JSON.parse(read('sats')).slice(1)) {
  let [
    pl,
    id,
    code,
    frame,
    epoch,
    a,
    e,
    w,
    m,
    inc,
    node,
    p,
    pa,
    pn,
    ra,
    dec,
    r,
    year,
    discoverer,
  ] = s
  let parent = bodies.findIndex((b) => b.id === pl),
    n = id.replace(/^S(\d{4})/, 'S/$1')
  let ep =
    Date.parse(epoch.split('.')[0] + 'T00:00Z') +
    day * Number('0.' + epoch.split('.')[1])
  bodies.push({
    i: bodies.length,
    parent,
    id,
    n,
    r: r || 1,
    guess: !r,
    p,
    a,
    e,
    w,
    m,
    inc,
    node,
    pa,
    pn,
    ep,
    ra,
    dec,
    frame,
    code,
    year,
    discoverer,
    type: 'Měsíc · ' + bodies[parent].n,
    color: 'cac5bf',
    desc:
      code === 'IAUC 9091'
        ? 'Měsíček v prstenci B prozradil jeho stín. Velikost je odhad. Model má kruhovou dráhu a neznámou počáteční fázi.'
        : known[id] ||
          'Obíhá kolem tělesa ' +
            bodies[parent].n +
            ' po ' +
            (e > 0.2 ? 'výstředné' : e < 0.02 ? 'téměř kruhové' : 'eliptické') +
            ' dráze. Její sklon vůči referenční rovině je ' +
            fmt(inc, 2) +
            '°.',
  })
}
for (let b of bodies) if (PACK[b.id + '.webp']) b.map = b.id
export function sphere(lon, lat, r = 1) {
  return V(
    Math.cos(lat) * Math.cos(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(lon),
  ).multiplyScalar(r)
}
export function axis(i, t) {
  let b = bodies[i]
  if (i > 10)
    return { pole: up.clone(), spin: 2 * pi * (((t - J) / day / b.p) % 1) }
  let v = RotationAxis(b.id, new Date(t)),
    pole = eq(v.north)
  let spin =
    rad * (i === 3 ? SiderealTime(new Date(t)) * 15 : v.ra * 15 + 90 + v.spin)
  return { pole, spin }
}
export function orient(i, t) {
  if (i === 3) {
    let date = new Date(t),
      theta = (SiderealTime(date) * pi) / 12,
      rot = Rotation_EQD_EQJ(date)
    let vector = (x, y, z) => eq(RotateVector(rot, new Vector(x, y, z, date)))
    let north = vector(0, 0, 1),
      prime = vector(Math.cos(theta), Math.sin(theta), 0),
      side = V().crossVectors(prime, north)
    return new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(prime, north, side),
    )
  }
  let { pole, spin } = axis(i, t)
  return new T.Quaternion()
    .setFromUnitVectors(up, pole)
    .multiply(new T.Quaternion().setFromAxisAngle(up, spin))
}
export function rel(b, t) {
  if (b.i === 9) return eq(GeoMoon(new Date(t))).multiplyScalar(AU)
  if (b.parent === 5 && +b.code <= 504)
    return eq(JupiterMoons(new Date(t))[b.id.toLowerCase()]).multiplyScalar(AU)
  let d = (t - b.ep) / day,
    M = rad * b.m + 2 * pi * ((d / b.p) % 1),
    E = M
  for (let j = 0; j < 7; j++)
    E -= (E - b.e * Math.sin(E) - M) / (1 - b.e * Math.cos(E))
  let v = V(
    b.a * (Math.cos(E) - b.e),
    0,
    -b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E),
  )
  v.applyAxisAngle(up, b.w * rad)
    .applyAxisAngle(xAxis, b.inc * rad)
    .applyAxisAngle(up, b.node * rad)
  if (b.frame === 'ecliptic') v.applyAxisAngle(xAxis, 23.43928 * rad)
  else {
    let pole =
      b.ra != null ? sphere(b.ra * rad, b.dec * rad) : axis(b.parent, t).pole
    let xx = V().crossVectors(up, pole).normalize()
    v.applyMatrix4(
      new T.Matrix4().makeBasis(xx, pole, V().crossVectors(xx, pole)),
    )
  }
  return v
}
export function position(i, t) {
  if (!i) return V()
  let b = bodies[i]
  if (b.parent) return position(b.parent, t).add(rel(b, t))
  if (i > 10) return sample(b.id, t)
  return eq(HelioVector(b.id, new Date(t))).multiplyScalar(AU)
}
export const apparent = (i, t) =>
  eq(GeoVector(bodies[i].id, new Date(t), true)).multiplyScalar(AU)
export const dist = (d) =>
  d > 3e7
    ? fmt(d / AU, 3) + ' au'
    : d < 1
      ? fmt(d * 1e3, 2) + ' m'
      : fmt(d, 1) + ' km'
export const period = (p) =>
  p >= 730
    ? fmt(p / 365.256, 2) + ' roku'
    : p < 1
      ? fmt(p * 24, 2) + ' h'
      : fmt(p, 2) + ' dní'
export const state = {
  t: Date.now(),
  rate: 1,
  play: true,
  focus: 6,
  zoom: 1,
  yaw: 0,
  tilt: 0,
  roll: 0,
  view: 'body',
  panel: '',
  trails: true,
  labels: true,
  lat: 50.075,
  lon: 14.438,
  mag: 5,
  city: 'Praha',
  quality: 1,
  exposure: 1,
}
