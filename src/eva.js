import * as T from 'three'
import { V, geometry, drawMap, clamp, bar } from './core'
import { height } from './terrain'
export const steps = [393855, 394996, 395560, 396583, 399342, 399837, 401953]
const [neil, buzz, plaque, flag, passive, laser, end] = steps
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function path(t, points) {
  let i = points.findLastIndex(([u]) => t >= u)
  if (i < 0) return points[0].slice(1)
  let [a, ...from] = points[i]
  if (i === points.length - 1) return from
  let [b, ...to] = points[i + 1],
    q = smooth((t - a) / (b - a))
  return from.map((x, j) => x + (to[j] - x) * q)
}
// Estimated staging along the EVA route. These are elapsed times, independent of playback direction.
export function evaCamera(t) {
  if (t < neil - 50 || t > end + 130) return null
  return path(t, [
    [neil - 50, 0, 3, 0, 14.5, 0.245, -0.08],
    [neil, -0.65, 1.02, 4.1, 6.7, 0.28, 0.16],
    [buzz, 0, 1.28, 4.3, 6.6, 0.06, 0.12],
    [plaque, 0, 1.18, 4.14, 5.9, -0.08, 0.09],
    [flag, -3.96, 1.24, 3.54, 7.5, -0.51, 0.1],
    [passive - 260, -2, 2.4, 1.5, 17, -0.41, 0.2],
    [passive, 9.3, 0.79, 29.32, 7.3, 0.45, 0.27],
    [laser, 8.48, 0.78, 30.23, 7.6, 0.33, 0.42],
    [end - 60, 0, 1.41, 4.4, 7.2, 0.25, 0.12],
    [end, 0, 2.21, 1.3, 16, 0.47, 0.19],
    [end + 130, 0, 3, 0, 14.5, 0.245, -0.08],
  ])
}
export function equipment(rig, man, plss, pole, cloth, seismometer, marks) {
  const { eva } = rig
  const neilSuit = man.clone(),
    neilPack = plss.clone()
  eva.add(neilSuit, neilPack)
  const reflector = new T.Group()
  reflector.position.set(7.7, height(7.7, 30.96), 30.96)
  eva.add(reflector)
  const mirror = new T.Group()
  reflector.add(mirror)
  mirror.position.y = 0.35
  mirror.rotation.x = -1.12
  const metal = 0xc4bdb4
  geometry(mirror, new T.BoxGeometry(0.49, 0.49, 0.055), metal)
  const array = new T.InstancedMesh(
    new T.CylinderGeometry(0.017, 0.017, 0.013, 8),
    new T.MeshStandardMaterial({
      color: 0x9ec2d3,
      roughness: 0.14,
      metalness: 0.4,
    }),
    100,
  )
  for (let i = 0; i < 100; i++) {
    let m = new T.Matrix4().makeRotationX(Math.PI / 2)
    m.setPosition(
      ((i % 10) - 4.5) * 0.045,
      (Math.floor(i / 10) - 4.5) * 0.045,
      0.032,
    )
    array.setMatrixAt(i, m)
  }
  mirror.add(array)
  for (let x of [-0.21, 0.21])
    for (let z of [-0.23, 0.23])
      bar(reflector, V(x, 0.34, 0), V(x, 0, z), 0.015, metal)
  const map = drawMap(512, 350, (c, w, h) => {
    c.fillStyle = '#eeeae1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#151412'
    c.font = 'bold 27px Arial'
    c.textAlign = 'center'
    ;[
      'HERE MEN FROM THE PLANET EARTH',
      'FIRST SET FOOT UPON THE MOON',
      'JULY 1969, A.D.',
      'WE CAME IN PEACE',
      'FOR ALL MANKIND',
    ].forEach((v, j) => c.fillText(v, w / 2, 80 + j * 49))
  })
  const sign = geometry(
    eva,
    new T.BoxGeometry(0.4, 0.27, 0.013),
    new T.MeshStandardMaterial({ map }),
    0,
    1.1,
    4.08,
  )
  function suit(person, bag, visible, x, z, yaw) {
    person.visible = bag.visible = visible
    if (!visible) return
    person.position.set(x, height(x, z), z)
    person.rotation.y = yaw
    bag.position.copy(person.position)
    bag.rotation.copy(person.rotation)
  }
  let status
  rig.walk = (t, archive = false) => {
    if (archive) t = laser + 1
    const n = path(t, [
      [neil, -0.72, 4.8, 1.7],
      [buzz, -1.16, 5.22, 1.8],
      [plaque, -0.72, 4.93, 2.77],
      [flag, -3.14, 3.32, 2.8],
      [passive - 260, -1.1, 5.4, 1.1],
      [passive, 10.6, 30.7, 3.1],
      [laser, 7.38, 29.84, 2.92],
      [end - 85, 0.54, 4.66, 3.14],
    ])
    const b = path(t, [
      [buzz, 0.38, 4.86, 2.45],
      [plaque, 0.83, 4.99, 3.72],
      [flag, -5.34, 3.8, 2.24],
      [passive - 220, 0.7, 5.3, 0.16],
      [passive, 8.61, 29.93, 3.12],
      [laser, 9.44, 30.63, 3.67],
      [end - 340, -0.71, 4.76, 3],
    ])
    suit(neilSuit, neilPack, !archive && t >= neil && t < end, ...n)
    suit(
      man,
      plss,
      t >= buzz && t < end,
      ...(archive ? [8.61, 29.93, 3.12] : b),
    )
    sign.visible = t >= plaque
    pole.visible = cloth.visible = t >= flag
    seismometer.visible = t >= passive
    reflector.visible = t >= laser && !archive
    let count = 0
    marks.forEach((v, i) => {
      const at =
        i < 34
          ? neil + ((flag - neil) * i) / 34
          : passive - 220 + (220 * (i - 34)) / 69
      v.visible = t >= at
      if (v.visible) count++
    })
    const info = [
      neilSuit.visible,
      man.visible,
      sign.visible,
      pole.visible,
      seismometer.visible,
      reflector.visible,
      count,
    ]
    if (String(info) !== String(status) || (!archive && t >= neil && t < end))
      rig.last = null
    status = info
    return info
  }
  window.evaState = (time) => (time === undefined ? status : rig.walk(time))
}
