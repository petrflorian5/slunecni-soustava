import { sample, day, position, bodies as B } from './data'
import { clamp } from './core'

// ICRF position and velocity in km and km/s, center = 599/699/799/899.
// Find the zero of radial velocity by minimizing the Hermite interpolant.
export const flybys = [
  [2, 5, '1979-03-05T12:05', 348435, 'PIA01384'],
  [2, 6, '1980-11-12T23:45', 184030, 'ARC-1980-AC80-7003'],
  [3, 5, '1979-07-09T22:28', 721375, 'PIA00371'],
  [3, 6, '1981-08-26T03:25', 160678, 'ARC-1981-AC81-7068'],
  [3, 7, '1986-01-24T18:00', 107154, 'PIA18182'],
  [3, 8, '1989-08-25T03:55', 29241, 'PIA01492'],
].map(([mission, planet, date, reference, image]) => {
  const key = 'f' + (mission - 1) + planet
  let t = Date.parse(date + 'Z'),
    a = t - 1200000,
    b = t + 1200000
  const distance = (t) => sample(key, t).length()
  for (let j = 0; j < 42; j++) {
    const u = (b - a) / 3
    if (distance(a + u) < distance(b - u)) b -= u
    else a += u
  }
  t = Math.round((a + b) / 2)
  return {
    mission,
    planet,
    key,
    image,
    t,
    reference,
    range: distance(t),
    label: 'Voyager ' + (mission - 1) + ' · ' + B[planet].n,
  }
})
export function voyager(mission, t) {
  const v = sample(mission === 2 ? 'v1' : 'v2', t)
  for (const f of flybys) {
    if (f.mission !== mission) continue
    const dt = Math.abs(t - f.t) / day
    if (dt >= 4.75) continue
    // C2 transition. Both ephemerides have dense support throughout this overlap.
    const x = clamp((4.75 - dt) / 2.75)
    return v.lerp(
      position(f.planet, t).add(sample(f.key, t)),
      x * x * x * (10 + x * (6 * x - 15)),
    )
  }
  return v
}

// Compare numerical one-sided velocities on both sides of each blend boundary.
export function joins() {
  let max = 0
  for (const f of flybys)
    for (const d of [-4.75, -2, 2, 4.75]) {
      const t = f.t + d * day
      let a = voyager(f.mission, t - 1000),
        b = voyager(f.mission, t),
        c = voyager(f.mission, t + 1000)
      max = Math.max(max, c.sub(b).sub(b.sub(a)).length())
    }
  return max
}
