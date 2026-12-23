// Apollo 11. East-positive, synchronous lunar frame. Units: s, km and degrees.
// Piecewise Hermite interpolation with common velocity at separation and docking.
// SP-4029 mission times. Downrange anchors and inclination are estimates.
export const siteLon = 23.47297,
  siteLat = 0.67408,
  kmDegree = (1737.4 * Math.PI) / 180
const separation = 360720,
  pdi = 369185,
  land = 369940,
  lift = 447720,
  insertion = 448156,
  dock = 460980
const rate = (14 * 360 + 110 - 75) / (dock - separation)
function arc(t, a, b, x, y, u, v) {
  let q = (t - a) / (b - a)
  return (
    x +
    (y - x) * q * q * (3 - 2 * q) +
    (b - a) * q * (1 - q) * (u * (1 - q) - v * q)
  )
}
export function longitude(t, csm = false) {
  if (csm || t <= separation || t >= dock) return 110 - (t - separation) * rate
  if (t <= pdi)
    return arc(
      t,
      separation,
      pdi,
      470,
      siteLon + 480 / kmDegree,
      -rate,
      -1.685 / kmDegree,
    )
  if (t < land) return siteLon + eastRange(t) / kmDegree
  if (t <= lift) return siteLon
  if (t < insertion) return siteLon + eastRange(t) / kmDegree
  return arc(
    t,
    insertion,
    dock,
    siteLon - 300 / kmDegree,
    75 - 720,
    -1.672 / kmDegree,
    -rate,
  )
}
export function eastRange(t) {
  if (t < land - 240) return arc(t, pdi, land - 240, 480, 12, -1.685, -0.179)
  if (t <= land - 105)
    return arc(t, land - 240, land - 105, 12, 0.69, -0.179, -0.016)
  if (t < land) return arc(t, land - 105, land, 0.69, 0, -0.016, 0)
  if (t <= lift) return 0
  return arc(t, lift, insertion, 0, -300, 0, -1.672)
}
