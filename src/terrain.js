import * as T from 'three'
import { bytes, clamp, url } from './core'
import { eastRange } from './lunar'
let fine, mare, grain, photos, loading
const fade = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export function survey() {
  if (!loading)
    loading = Promise.all(
      ['tranquility.dem', 'mare.dem', 'nac.dem']
        .map((n) => bytes(n))
        .concat(
          ['descent', 'mareNac', 'west', 'regolith'].map(async (n) => {
            const t = await new T.TextureLoader().loadAsync(url(n + '.webp'))
            t.anisotropy = 4
            return t
          }),
        ),
    ).then(([a, b, c, ...layers]) => {
      fine = new Int16Array(a.buffer, a.byteOffset, a.length / 2)
      mare = new Int16Array(b.buffer, b.byteOffset, b.length / 2)
      grain = c
      photos = layers
    })
  return loading
}
function grid(a, n, i, j) {
  i = clamp(i, 0, n - 1.0001)
  j = clamp(j, 0, a.length / n - 1.0001)
  const k = Math.floor(j) * n + Math.floor(i),
    u = i % 1,
    v = j % 1
  return (
    (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) +
    (a[k + n] * (1 - u) + a[k + n + 1] * u) * v
  )
}
// Tangent plane, +X east and +Z south. DTM centimetres, regional SLDEM decimetres.
export function height(x, z) {
  const w = Math.max(Math.abs(x), Math.abs(z))
  const h = grid(mare, 4608, 256 + x / 120, 160 + z / 112) * 0.1
  if (w >= 1010) return h
  let d = grid(fine, 1024, 512 + x * 0.5, 512 + z * 0.5) * 0.01
  let k = fade((1010 - w) / 230)
  let local = fade((248 - Math.abs(x)) / 48) * fade((139 - Math.abs(z)) / 31)
  if (local > 0) {
    const b = (grid(grain, 1000, 500 + x * 2, 281 + z * 2) - 128) / 38
    d += b * 0.28 * local
  }
  return ((1 - k) * h + k * d) * fade((w - 4.9) / 6) - 0.005
}
export function localPath(t) {
  let x = eastRange(t) * 1000,
    z = t < 369940 ? 104 * fade(x / 550) * fade((2000 - x) / 1230) : 0
  return { x, z }
}
window.moonGround = (x, z) => (mare ? height(x, z) : NaN)
export function terrainMaterial(material) {
  material.onBeforeCompile = (shader) => {
    let uniforms = ['apse', 'mosaic', 'narrow', 'touchdown']
    uniforms.forEach((v, j) => (shader.uniforms[v] = { value: photos[j] }))
    shader.vertexShader =
      'varying vec2 eastSouth;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n eastSouth=position.xz;',
      )
    shader.fragmentShader =
      'varying vec2 eastSouth; uniform sampler2D apse,mosaic,narrow,touchdown;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
  vec2 q=eastSouth;
  vec2 a=vec2(q.x/552960.+.05208333,.5-q.y/35840.);
  vec2 b=vec2((q.x+1201.)/5215.,1.-(q.y+7285.)/14000.);
  vec2 c=q/vec2(1920.,-1408.)+.5;
  vec2 e=q/vec2(500.,-281.)+.5;
  vec2 side=min(a,1.-a);
  float grey=mix(.50,texture2D(apse,a).r,smoothstep(.002,.045,min(side.x,side.y)));
  side=min(b,1.-b);
  grey=mix(grey,texture2D(mosaic,b).r,smoothstep(.015,.13,min(side.x,side.y)));
  side=min(c,1.-c);
  grey=mix(grey,texture2D(narrow,c,-.45).r,smoothstep(.001,.12,min(side.x,side.y)));
  side=min(e,1.-e);
  grey=mix(grey,texture2D(touchdown,e).r-.187,smoothstep(.0,.11,min(side.x,side.y))*.68);
  float rubble=texture2D(map,q/4123.).r*.52+texture2D(map,mat2(.8,.6,-.6,.8)*q/339.).r*.48;
  float grain=texture2D(map,q/16.).r;
  // Small-scale, visually reconstructed grain. The actual DEM sets the larger shadows.
  vec2 s=mat2(.71,.71,-.71,.71)*q;
  float grainy=texture2D(map,s/39360.,-.6).r+texture2D(map,q/16371.,-.6).r-1.6;
  grey+=.33*grainy*smoothstep(1.,13.,length(dFdx(q)));
  diffuseColor.rgb*=max(.15,1.1+2.10*(grey-.5)+1.2*(rubble-.80)+.84*(grain-.8));
 `,
      )
  }
  return material
}
let gridMesh,
  last = NaN
export function surfaceMesh() {
  gridMesh = new T.PlaneGeometry(1, 1, 240, 240).rotateX(-Math.PI / 2)
  recenter(0)
  return gridMesh
}
export function recenter(x) {
  // Keep the high-density vertices fixed to the landing site for the last kilometre.
  const center = Math.sign(x) * Math.max(0, Math.abs(x) - 940)
  if (center === last) return
  last = center
  const p = gridMesh.attributes.position,
    u = gridMesh.attributes.uv
  let k = fade(Math.abs(center) / 8400)
  function q(v) {
    return (
      (1 - k) * (23 * v + 1020 * v ** 5 + 35500 * v ** 28 * Math.sign(v)) +
      k * (12100 * v + 33000 * v ** 9)
    )
  }
  const coordinates = Float64Array.from({ length: 241 }, (_, j) =>
    q(j / 120 - 1),
  )
  for (let j = 0; j <= 240; j++) {
    const z = coordinates[j]
    for (let i = 0; i <= 240; i++) {
      let t = i + j * 241,
        dx = coordinates[i],
        east = center + dx
      let y = height(east, z) - (dx * dx + z * z) / 3474800
      p.setXYZ(t, east, y, z)
      u.setXY(t, east / 80, z / 80)
    }
  }
  p.needsUpdate = u.needsUpdate = true
  gridMesh.computeVertexNormals()
  gridMesh.computeBoundingSphere()
}

// During piloted flight keep the 2 m DTM sampling all along the strip.
// Outside the flight corridor smoothly increase the step to reach the horizon.
let strip
export function pilotedSurface(active, z0) {
  if (!active) return gridMesh
  if (strip) return strip
  const nx = 1000,
    nz = 88
  strip = new T.PlaneGeometry(1, 1, nx, nz).rotateX(-Math.PI / 2)
  const p = strip.attributes.position,
    u = strip.attributes.uv
  function extend(i, cap) {
    return (
      2 * i + Math.sign(i) * 27000 * clamp((Math.abs(i) - cap + 28) / 28) ** 5
    )
  }
  for (let j = 0; j <= nz; j++) {
    const z = extend(j - nz / 2, nz / 2) + z0
    for (let i = 0; i <= nx; i++) {
      const x = extend(i - nx / 2, nx / 2),
        k = j * (nx + 1) + i
      p.setXYZ(k, x, height(x, z) - (x * x + z * z) / 3474800, z)
      u.setXY(k, x / 80, z / 80)
    }
  }
  strip.computeVertexNormals()
  strip.computeBoundingSphere()
  return strip
}
