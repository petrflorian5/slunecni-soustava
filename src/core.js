import * as T from 'three'
import { inflateSync } from 'fflate'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export const V = (...v) => new T.Vector3(...v),
  pi = Math.PI,
  rad = pi / 180,
  clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(x, h))
export function unpack(n) {
  let a = atob(PACK[n]),
    z = new Uint8Array(a.length)
  for (let i = 0; i < a.length; i++) z[i] = a.charCodeAt(i)
  return inflateSync(z)
}
export const read = (n) => new TextDecoder().decode(unpack(n))
const first = new Set()
window.firstBytes = window.artifactBytes
const assetPath = (n) => {
  if (!window.ready && !first.has(n)) {
    first.add(n)
    window.firstBytes += PACK[n]
  }
  return './assets/' + encodeURIComponent(n)
}
const pending = new Map()
export function bytes(n) {
  if (typeof PACK[n] !== 'number') return Promise.resolve(unpack(n))
  if (!pending.has(n))
    pending.set(
      n,
      fetch(assetPath(n))
        .then((response) => {
          if (!response.ok) throw Error(n + ' · ' + response.status)
          return response.arrayBuffer()
        })
        .then((data) => new Uint8Array(data))
        .catch((e) => {
          pending.delete(n)
          throw e
        }),
    )
  return pending.get(n)
}
export const url = (n, type = 'image/webp') =>
  typeof PACK[n] === 'number'
    ? assetPath(n)
    : URL.createObjectURL(new Blob([unpack(n)], { type }))
const dr = new DRACOLoader()
dr.setWorkerLimit(2)
dr._loadLibrary = async (n, t) =>
  t === 'text'
    ? new TextDecoder().decode(await bytes(n))
    : (await bytes(n)).slice().buffer
const loader = new GLTFLoader().setDRACOLoader(dr)
export async function model(n, size, axis = 'y') {
  const root = (
    await loader.parseAsync((await bytes(n + '.glb')).slice().buffer, '')
  ).scene
  if (n === 'iss')
    for (let m of [...root.children[0].children])
      if (/^bended|^pCylinder/.test(m.name)) m.removeFromParent()
  root.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true
      m.receiveShadow = true
    }
  })
  const box = new T.Box3().setFromObject(root, true),
    s = box.getSize(V()),
    k = size / (axis ? s[axis] : Math.max(...s.toArray()))

  let g = new T.Group()
  g.add(root)
  g.scale.setScalar(k)
  root.position.sub(box.getCenter(V()))
  root.position.y += s.y / 2
  return g
}
export function geometry(o, geo, mat, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(
    geo,
    mat?.isMaterial ? mat : new T.MeshStandardMaterial({ color: mat }),
  )
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  o.add(m)
  return m
}
export function bar(g, a, b, r, c) {
  let d = b.clone().sub(a),
    m = geometry(
      g,
      new T.CylinderGeometry(r, r, d.length(), 8),
      c,
      ...a.clone().lerp(b, 0.5).toArray(),
    )
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return m
}
export function random(seed = 105) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function drawMap(w, h, f) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  f(c.getContext('2d'), w, h)
  let t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#space'),
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.setPixelRatio(Math.min(1.7, devicePixelRatio))
renderer.setSize(innerWidth, innerHeight)
