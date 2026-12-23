// AS-506, NASA CR 61291, table 2.2. Time since first motion, m above
// spherical Earth, inertial m/s. The first 55.7 m are the launch datum.
import { clamp, V, rad } from './core'
import { sphere, orient, up } from './data'
const saturn = [
  [0, 55.7, 408.64],
  [1, 56.6, 408.64],
  [5, 79.2, 408.76],
  [10, 161.1, 409.63],
  [15, 308.6, 410.55],
  [20, 530.3, 412.65],
  [25, 835.4, 416.63],
  [30, 1233.6, 423.2],
  [35, 1735.3, 433.2],
  [40, 2351.2, 447.48],
  [45, 3092.4, 466.87],
  [50, 3969.9, 492],
  [55, 4990.2, 523.33],
  [60, 6165, 561.1],
  [65, 7499.7, 605.2],
  [70, 8996.3, 655.07],
  [75, 10656.3, 711.47],
  [81, 12870.5, 788.53],
  [90, 16662.4, 923.72],
  [100, 21554, 1102.01],
  [110, 27173.8, 1311.06],
  [120, 33537.6, 1553.1],
  [135, 44491.3, 1989.82],
  [140, 48509.5, 2120.69],
  [150, 56892.3, 2402.86],
  [160, 65802, 2727.28],
  [160.82, 66557.7, 2755.61],
  [161.59, 67270, 2756],
  [165.22, 70567, 2760.47],
  [180, 83010, 2826.64],
  [200, 96366, 2938.77],
  [225, 111697, 3062.92],
  [250, 128105, 3271.25],
  [275, 140626, 3467],
  [300, 150759, 3686.34],
  [325, 160242, 3978.54],
  [350, 166500, 4252],
  [390, 172609, 4674],
  [420, 176286, 5068],
  [450, 179813, 5641],
  [465, 180655, 5799],
  [490, 181828, 6158],
  [515, 183073, 6396],
  [540, 185211, 6802],
  [551.38, 186036, 6939],
  [552.26, 186102, 6942],
  [557.88, 186493, 6947],
  [590, 188081, 7121],
  [625, 188762, 7324],
  [650, 188754, 7476],
  [680, 188541, 7665],
  [699.23, 188355, 7791.41],
  [709.23, 188287, 7793.1],
]
// NASA Artemis II ascent graphic, mission elapsed seconds, ft, mph.
// Liftoff and tower-clear are measured from different datums in the graphic.
// Infer the first displacement from the exit speed; align the subsequent heights.
const sls = [
  [0, 0, 0],
  [9, 598, 81],
  [56, 23000, 765],
  [71, 42091, 1061],
  [129, 155958, 3177],
  [198, 285334, 4373],
  [483, 510891, 17661],
  [495, 533273, 17710],
].map(([t, h, v]) => [
  t,
  t === 0
    ? 0
    : h * 0.3048 -
      (598 * 0.3048 - (9 * 81 * 0.44704) / 2) * clamp((71 - t) / 62),
  v * 0.44704,
])
const tracks = [saturn, sls]
function curve(a, t, k) {
  if (t <= 0) return a[0][k]
  let j = a.findIndex((p) => p[0] >= t)
  if (j < 0) return a.at(-1)[k]
  let l = a[j - 1],
    r = a[j],
    dt = r[0] - l[0],
    x = (t - l[0]) / dt
  function slope(i) {
    if (a === sls && i === 0 && k === 2) return a[1][k] / 9
    if (a === sls && i === 1) return k === 2 ? a[1][k] / 9 : a[1][2]
    if (i === 0) return 0
    let b = a[i],
      c = a[i - 1],
      d = a[i + 1],
      u = (b[k] - c[k]) / (b[0] - c[0])
    if (!d) return u
    let v = (d[k] - b[k]) / (d[0] - b[0])
    return u * v <= 0 ? 0 : (2 * u * v) / (u + v)
  }
  let q = x * x * (3 - 2 * x)
  return (
    l[k] * (1 - q) +
    r[k] * q +
    dt * x * (1 - x) * ((1 - x) * slope(j - 1) - x * slope(j))
  )
}
export function profile(i, t) {
  let a = tracks[i],
    h = Math.max(0, curve(a, t, 1) - a[0][1]),
    v = curve(a, t, 2)
  let dh = (curve(a, t + 0.1, 1) - curve(a, t - 0.1, 1)) / 0.2
  let u = i ? v : Math.sqrt(Math.max(0, v * v - 408.64 ** 2))
  let angle =
    Math.acos(clamp(dh / Math.max(1, u), -1, 1)) *
    clamp((t - (i ? 9 : 13.5)) / 60)
  // Invert |v_inertial|² = dh² + |v_ground,h + omega x r|².
  const spin = 408.64 * (1 + h / 6371000),
    east = spin * Math.sin(72.06 * rad)
  const horizontal = Math.max(
    0,
    Math.sqrt(Math.max(0, v * v - dh * dh - spin * spin + east * east)) - east,
  )
  return {
    h,
    v,
    angle,
    ground: t <= 0 ? 0 : i ? v : Math.hypot(dh, horizontal),
    horizontal,
  }
}
// Integrate downrange motion once, allowing for the initial rotation of the Earth.
let range = tracks.map((a, i) => {
  let dist = [0]
  for (let t = 1; t <= Math.ceil(a.at(-1)[0]); t++) {
    let { v, angle, h, horizontal } = profile(i, t - 0.5)
    let horiz = i ? v * Math.sin(angle) : horizontal
    dist.push(dist.at(-1) + horiz / (6371000 + h))
  }
  return dist
})
function arc(i, sec) {
  let a = range[i],
    j = Math.floor(clamp(sec, 0, a.length - 2)),
    f = clamp(sec - j),
    angle = a[j] * (1 - f) + a[j + 1] * f
  return angle
}
export function downrange(i, t) {
  return arc(i, t) * 6371000
}
export function boostPosition(i, t, sec) {
  let a = range[i],
    angle = arc(i, sec)
  let n = sphere((i ? -80.6208 : -80.604) * rad, (i ? 28.6272 : 28.6084) * rad)
  let east = V().crossVectors(up, n).normalize()
  let az = (i ? 58 : 72.06) * rad
  let dir = V()
    .crossVectors(n, east)
    .multiplyScalar(Math.cos(az))
    .addScaledVector(east, Math.sin(az))
  let extra = Math.max(0, sec - a.length + 1)
  angle += extra * (i ? 0.001085 : 0.001116)
  let h = profile(i, sec).h / 1000 + (i ? extra * 0.72 : 0)
  return n
    .multiplyScalar(Math.cos(angle))
    .addScaledVector(dir, Math.sin(angle))
    .applyQuaternion(orient(3, t))
    .multiplyScalar(6371 + h)
}
export const events = [
  [
    [9, 'Průlet kolem věže'],
    [81, 'Maximální dynamický tlak'],
    [135.2, 'Vypnutí středního F-1'],
    [162.3, 'Oddělení S-IC'],
    [192.3, 'Odhození mezistupně'],
    [197.9, 'Odhození záchranné věžičky'],
    [460.62, 'Vypnutí středního J-2'],
    [549, 'Oddělení S-II'],
    [552.2, 'Zážeh S-IVB'],
    [699.33, 'Vypnutí S-IVB'],
    [9856.2, 'Druhý zážeh S-IVB'],
    [11723, 'Oddělení od S-IVB'],
    [11870, 'Otočení Columbie'],
    [12243.7, 'Spojení s Eaglem'],
    [15423, 'Vytažení Eaglu z adaptéru'],
    [365774, 'Snížení oběžné dráhy'],
    [369185, 'Začátek motorického sestupu'],
    [369836, 'Přelet nad kráterem West · odhad'],
    [369893, 'Přiblížení k Little West · odhad'],
    [447721.8, 'Eagle nad přistávacím stupněm'],
    [448156, 'Dosažení oběžné dráhy'],
    [457432, 'Přiblížení k Columbii'],
    [460910, 'Závěrečné přiblížení lodí'],
    [468571, 'Odhození vzletového stupně'],
    [701352.7, 'Oddělení servisního modulu'],
    [702185.7, 'Vstup do atmosféry'],
    [702341, 'Žhavá stopa nad Pacifikem'],
    [702726.9, 'Brzdicí padáky'],
    [702816, 'Hlavní padáky · odhad'],
    [702835, 'Sestup na třech padácích'],
    [703114, 'Těsně nad hladinou'],
  ],
  [
    [9, 'Průlet kolem věže'],
    [71, 'Maximální dynamický tlak'],
    [129, 'Oddělení pomocných motorů'],
    [198, 'Odhození záchranné věžičky'],
    [483, 'Vypnutí motorů RS-25'],
    [495, 'Oddělení centrálního stupně'],
    [1200, 'Rozvinutí solárních panelů'],
    [2940, 'Zvýšení perigea'],
    [6477, 'Zážeh ve výšce apogea'],
    [12255, 'Oddělení Orionu od ICPS'],
  ],
]
