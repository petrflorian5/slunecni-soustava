import * as T from 'three'
import { random } from './core'
import { height } from './terrain'
import { route } from './dynamics'
// Estimated boulders. Keep the archived surface photographs free of new foreground objects.
let nearby = new Map()
export function field(scene) {
  const rnd = random(229),
    mat = new T.MeshStandardMaterial({ color: 0x85817d, flatShading: true })
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, 2150)
  const o = new T.Object3D()
  for (let i = 0; i < mesh.count; i++) {
    let a = rnd() * Math.PI * 2,
      r = 82 + 120 * rnd() ** 1.8
    let x = 558 + Math.cos(a) * r,
      z = 103 + Math.sin(a) * r
    let size = 0.16 + 2.9 * rnd() ** 3
    if (i > 820) {
      x = 1850 * rnd() - 925
      z = route + 94 * (rnd() - 0.5)
      size = 0.11 + 1.48 * rnd() ** 6
    }
    o.position.set(x, height(x, z) - 0.06, z)
    o.scale.set(size, 0.79 * size, size * 1.14)
    o.rotation.y = a
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    if (Math.abs(z - route) < size + 6)
      for (let k = Math.floor(x - size - 7); k <= x + size + 7; k++) {
        if (!nearby.has(k)) nearby.set(k, [])
        nearby.get(k).push({ x, z, r: size })
      }
  }
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
export function ground(x, z = 0) {
  let y = height(x, route + z) - (x * x + (route + z) ** 2) / 3474800
  for (const r of nearby.get(Math.floor(x)) || []) {
    const h = r.r * r.r - (x - r.x) ** 2 - (route + z - r.z) ** 2
    if (h > 0) y += 0.78 * Math.sqrt(h)
  }
  return y
}
ground.rock = (x) =>
  nearby
    .get(Math.floor(x))
    ?.some((r) => r.r > 0.52 && Math.hypot(x - r.x, route - r.z) < r.r + 4.2)
