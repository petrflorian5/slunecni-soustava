import * as T from 'three'
import { V, rad, pi, clamp, read, url, renderer, random, drawMap } from './core'
import {
  state as s,
  bodies as B,
  position,
  rel,
  orient,
  axis,
  sphere,
  up,
  day,
  AU,
  apparent,
} from './data'
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(29, 1, 0.002, 600),
  models = [],
  tex = {},
  tags = new Map()
const loader = new T.TextureLoader()
export function texture(k) {
  if (!tex[k]) {
    let t = (tex[k] = loader.load(
      url(k === 'ring' ? 'ring' : k + '.webp'),
      () => window.app?.refresh(),
    ))
    t.wrapS = T.RepeatWrapping
    if (k === 'regolith') t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
  }
  return tex[k]
}
function detailed(i) {
  let t = texture(i)
  if (t.requested || !PACK[i + '-0-0.webp']) return
  t.requested = true
  let c = document.createElement('canvas'),
    g = c.getContext('2d')
  Promise.all(
    Array.from(
      { length: 8 },
      (_, j) =>
        new Promise((resolve) => {
          let m = new Image()
          m.onload = () => resolve(m)
          m.src = url(i + '-' + (j % 4) + '-' + (j >> 2) + '.webp')
        }),
    ),
  ).then((a) => {
    let w = a[0].width
    c.width = w * 4
    c.height = w * 2
    a.forEach((v, j) => g.drawImage(v, (j % 4) * w, (j >> 2) * w))
    let hi = new T.CanvasTexture(c)
    hi.anisotropy = 4
    hi.wrapS = T.RepeatWrapping
    models[i].material.uniforms.albedo.value = hi
    window.app?.refresh()
  })
}
const sphereG = new T.SphereGeometry(1, 128, 80)
const vertexShader = `
varying vec3 P,N,E; varying vec2 U;
void main(){
 U=uv;P=position;N=normalize(mat3(modelMatrix)*normal);
 vec4 mv=modelViewMatrix*vec4(position,1.); E=-(mv.xyz*mat3(viewMatrix));
 gl_Position=projectionMatrix*mv;
}`
function shader(uniforms, fragmentShader, opts = {}) {
  return new T.ShaderMaterial({
    uniforms: Object.fromEntries(
      Object.entries(uniforms).map(([k, value]) => [k, { value }]),
    ),
    vertexShader,
    fragmentShader:
      'varying vec3 P,N,E;varying vec2 U; uniform vec3 L,pole;uniform float expv;\n' +
      fragmentShader,
    ...opts,
  })
}
const planet = `
uniform sampler2D albedo,clouds,night,band,dust,siteMap,farMap;
uniform float farReady;
uniform float id,ang;
uniform vec3 occ;
float ring(vec3 n){
 float t=-dot(n,pole)/dot(L,pole);if(t<=0.)return 0.;
 float r=length(n+t*L);if(r<1.17||r>2.36)return 0.;
 return texture2D(band,vec2((r-1.17)/1.19,.5)).a;
}
void main(){
 vec3 n=normalize(N),v=normalize(E);
 float d=dot(n,L),mu=max(0.,dot(n,v)),rim=pow(1.-mu,3.);
 vec3 col=texture2D(albedo,U).rgb;vec3 res;
 if(id<.5){
 res=mix(vec3(1.,.31,.026),vec3(1.16,1.03,.63),col.r*col.r*.8+col.g*.35)*(.55+.55*pow(mu,.46));
 }else{
 float sh=1.;
 if(id==501.)col=mix(vec3(.64,.36,.065),vec3(1.,.85,.53),col.r*.65+.3);if(id==10.)col*=vec3(1.2,1.02,.91);
 if(id==6.0){
 sh-=.89*ring(n);
 col=pow(col,vec3(1.4))*vec3(1.02,.985,.965);
 float banding=sin(P.y*544.)*.006+sin(P.y*1064.)*.003+sin(P.y*210.)*.009;
 col+=banding;
 }
 if(id==3.0){
 vec3 toM=occ-n;
 float sep=length(cross(normalize(toM),L));
 float mr=.2727/length(toM);
 if(dot(toM,L)>0.)sh*=.025+.975*smoothstep(max(0.,mr-.00465),mr+.00465,sep);
 float water=smoothstep(.03,.16,col.b-col.r);
 float glow=pow(max(0.,dot(n,normalize(v+L))),125.);
 col*=vec3(.85,.96,1.1);col+=vec3(.66,.59,.48)*glow*water;
 vec2 dir=normalize(vec2(dot(cross(pole,n),L),dot(pole,L))+.00001)*.00115;
 float cloud=0.;
 vec2 slope=vec2(dot(v,cross(pole,n)),dot(v,pole))*.00036/max(.14,mu);
 for(int i=0;i<7;i++){float h=float(i)/6.;vec2 xy=U+slope*h;
 float a=texture2D(clouds,xy).r;
 float density=clamp(a*1.35-.34*abs(2.*h-1.),0.,1.);
 float shade=texture2D(clouds,xy+dir*(1.-h)).r;
 cloud+=(1.-cloud)*(1.-exp(-density*.46))*(1.-.43*shade*(1.-h));}
 col*=1.-.46*texture2D(clouds,U+dir*2.7).r;
 col=mix(col,vec3(1.04,1.065,1.095),smoothstep(.04,.94,cloud));
 col=mix(col,vec3(.42,.69,1.),rim*.64);
 }
 if(id==9.){
 float mag=max(length(dFdx(n)),length(dFdy(n)));
 vec2 ll=vec2(atan(-P.z,P.x),asin(clamp(P.y,-1.,1.)));
 vec2 uvSite=(ll-radians(vec2(23.47297,.67408)))*1737400.;
 float patchDist=max(abs(uvSite.x),abs(uvSite.y));
 float mask=1.-smoothstep(22000.,33600.,patchDist);
 float grey=texture2D(siteMap,uvSite/68293.+.5).r;
 vec3 ground=mix(col,vec3(.39,.385,.381)*max(.31,grey*6.4),mask);
 float localScale=1.-smoothstep(.000015,.000062,mag);
 vec2 slope=vec2(sin(uvSite.x*.00081+uvSite.y*.00097),cos(uvSite.y*.00141-uvSite.x*.00061));
 vec2 uv=uvSite+slope*141.;
 float fibre=(texture2D(dust,uv/vec2(3077.,1890.)).r-.69)*1.32;
 fibre+=(texture2D(dust,mat2(.71,.71,-.71,.71)*uv/vec2(805.,560.)).r-.69)*1.06;
 col=ground*(1.+fibre*localScale);
 // LROC WAC global 303ppd v02. Level 8, 24 by 12 WMTS tiles, north-up.
 vec2 farUV=(degrees(ll)-vec2(92.8125,-14.765625))/vec2(16.875,8.4375);
 vec2 edges=min(farUV,1.-farUV);
 float blend=smoothstep(.002,.042,min(edges.x,edges.y))*farReady*(1.-smoothstep(.0008,.0032,mag));
 float rock=texture2D(farMap,farUV,-.8).r;
 float micro=rock-.25*(texture2D(farMap,farUV+vec2(.00068,0)).r+texture2D(farMap,farUV-vec2(.00068,0)).r+texture2D(farMap,farUV+vec2(0.,.00136)).r+texture2D(farMap,farUV-vec2(0.,.00136)).r);
 col=mix(col,vec3(.99,.97,.95)*clamp(.145+.76*rock+.41*micro,.04,.79),blend);

 }
 float light=pow(max(0.,d),.52);
 if(id==9.||id==1.||id>=10.)light=pow(max(0.,d)/(max(0.,d)+mu+.0001)*2.,.57);
 float sky=(.045+.026*max(0.,-d));
 res=col*(light*sh*1.025+sky)*vec3(1.01,1.,.995);
 res+=vec3(.023,.037,.063)*(.53+rim);
 if(id==3.){
 res+=texture2D(night,U).rgb*(1.-smoothstep(-.19,.08,d))*vec3(1.,.78,.53)*1.32;
 res+=vec3(.19,.46,.88)*rim*smoothstep(-.13,.37,d);
 }
 if(id==6.||id==5.||id==2.||id==8.||id==7.)res+=vec3(.45,.53,.62)*pow(1.-mu,6.)*smoothstep(-.4,.8,d)*.48;
 if(id==6.)res+=vec3(.97,.72,.44)*pow(1.-mu,9.)*pow(max(0.,-dot(v,L)),12.);
 }
 gl_FragColor=vec4(res*expv,1.);
}`
const ringShader = `
uniform sampler2D band;
void main(){
 float r=length(P);float f=(r-1.17)/1.19;
 vec4 b=texture2D(band,vec2(f,.5));
 
 vec3 w=normalize(N);vec3 v=normalize(E);
 vec3 dir=normalize((modelMatrix*vec4(P,0.)).xyz)*r;
 float d=dot(dir,L),b2=length(dir-L*d);
 float sh=d<0.?smoothstep(.96,1.002,b2):1.;
 float back=step(0.,-dot(pole,v)*dot(pole,L));
 float forward=pow(max(0.,-dot(v,L)),8.);
 vec3 tint=mix(vec3(.48,.43,.38),vec3(1.06,1.02,.92),clamp((b.r-.12)*2.,0.,1.));
 tint*=.98+.022*sin(1655.*f)+.012*sin(3560.*f)+.021*sin(412.*f);
 tint*=mix(1.,.32+.77*(1.-b.a),back)+forward*.37;
 tint*=.09+.81*sh; tint*=1.-.53*forward;
 gl_FragColor=vec4(expv*(tint+vec3(.018,.021,.036)),b.a*.96);
}`
const bg = new T.Mesh(
  sphereG,
  shader(
    { albedo: texture('mw'), ex: 1 },
    `
uniform sampler2D albedo;uniform float ex;
void main(){
 vec3 m=texture2D(albedo,vec2(fract(U.x+.5),U.y)).rgb;
 gl_FragColor=vec4(vec3(.010,.018,.036)+m*vec3(.32,.39,.56)*ex,1.);
}`,
    { side: T.BackSide, depthWrite: false },
  ),
)
bg.scale.setScalar(490)
bg.renderOrder = -10
scene.add(bg)
function stars() {
  let gen = random(),
    g = new T.BufferGeometry(),
    pts = [],
    c = []
  for (let a of JSON.parse(read('stars'))) {
    let v = sphere(a[0] * rad, a[1] * rad, 450)
    pts.push(...v.toArray())
    c.push(a[2], a[3])
  }
  for (let i = 0; i < 47000; i++) {
    pts.push(...sphere(2 * pi * gen(), Math.asin(gen() * 2 - 1), 450).toArray())
    c.push(6 + gen() * 2, gen() * 1.7 - 0.35)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('mc', new T.Float32BufferAttribute(c, 2))
  let mat = new T.ShaderMaterial({
    uniforms: { px: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute vec2 mc;uniform float px;varying vec2 m;
 void main(){m=mc;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*clamp(7.5-m.x*.87,1.45,12.);}`,
    fragmentShader: `varying vec2 m;void main(){float r=length(gl_PointCoord-.5);vec3 color=mix(vec3(.58,.75,1.),vec3(1.,.84,.68),smoothstep(-.18,1.5,m.y));
 gl_FragColor=vec4(color,(exp(-r*r*22.)+.12*exp(-r*r*6.))*clamp(1.36-m.x*.135,.17,1.35));}`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  scene.add(new T.Points(g, mat))
}
stars()
const haloTex = drawMap(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
  for (let [n, a] of [
    [0, 1],
    [0.12, 0.8],
    [0.2, 0.37],
    [0.36, 0.09],
    [0.7, 0.015],
    [1, 0],
  ])
    g.addColorStop(n, 'rgba(255,215,155,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const halo = new T.Sprite(
  new T.SpriteMaterial({
    map: haloTex,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
)
scene.add(halo)
function make(i) {
  const u = {
    albedo: texture(B[i].map || (i < 10 ? i : 9)),
    clouds: texture(10),
    night: texture(11),
    band: texture('ring'),
    farReady: 0,
    farMap: texture(9),
    dust: texture(i === 9 ? 'regolith' : 9),
    siteMap: texture(i === 9 ? 'wac' : 9),
    id: B[i].id === 'Titan' ? 501 : i,
    L: V(),
    pole: V(),
    occ: V(),
    expv: 1,
  }
  let m = (models[i] = new T.Mesh(sphereG, shader(u, planet)))
  scene.add(m)
  if (i === 6) {
    let mist = new T.Mesh(
      new T.RingGeometry(2.36, 8.5, 340).rotateX(-pi / 2),
      shader(
        u,
        `
 void main(){vec3 v=normalize(E);
 float r=length(P);float phase=pow(max(0.,-dot(v,L)),175.);
 float band=exp(-pow(abs((r-3.98)/1.18),1.6));
 gl_FragColor=vec4(.42,.64,1.,phase*(.48*band+.07*exp(-abs(r-2.85)*8.)));}
 `,
        {
          side: T.DoubleSide,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          forceSinglePass: true,
        },
      ),
    )
    m.add(mist)
    let ring = new T.Mesh(
      new T.RingGeometry(1.17, 2.36, 360).rotateX(-pi / 2),
      shader(u, 'uniform mat4 modelMatrix;\n' + ringShader, {
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
      }),
    )
    m.add(ring)
  }
  if (i === 3) {
    let atmosphere = new T.Mesh(
      sphereG,
      shader(
        u,
        `
 uniform mat4 modelMatrix;
 void main(){
 // Single scattering through an isothermal shell. Distances are in km.
 vec3 v=normalize(E);
 float b=6505.*dot(normalize(N),v);
 float tang=6505.*6505.-b*b;
 float edge=sqrt(max(0.,40589641.-tang));
 float limit=min(length(E)/max(length(mat3(modelMatrix)[0]),1.e-10)*6371.,-2.*b);
 float stepLen=max(0.,limit)/10.;
 vec3 od=vec3(0.),sct=vec3(0.);
 vec3 beta=vec3(.0058,.0135,.0331);
 float cosA=dot(L,v);
 for(int j=0;j<10;j++){
 float t=limit-(float(j)+.5)*stepLen;
 vec3 q=normalize(N)*6505.+t*v;
 float h=max(0.,length(q)-6371.);
 float rho=exp(-h/8.);
 float mu=dot(normalize(q),L);
 float sunPath=8.*rho/max(.033,mu+.028);
 float illuminated=smoothstep(-.105,.045,mu+sqrt(2.*h/6371.));
 od+=beta*rho*stepLen;
 sct+=illuminated*beta*rho*stepLen*exp(-od-beta*sunPath);
 }
 vec3 result=1.35*sqrt(max(vec3(0.),sct*(.75+.75*cosA*cosA)));
 gl_FragColor=vec4(result,1.);
 }
`,
        {
          side: T.BackSide,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        },
      ),
    )
    atmosphere.scale.setScalar(1.021)
    m.add(atmosphere)
  }
  return m
}
export function shot(i = s.focus) {
  const b = B[i],
    aim = position(i, s.t),
    L = i ? aim.clone().normalize().negate() : V(0.8, 0.3, 0.2).normalize(),
    pole = axis(i, s.t).pole
  if (i === 6 && L.dot(pole) < 0) pole.negate()
  let h = L.clone().addScaledVector(pole, -L.dot(pole)).normalize(),
    side = V().crossVectors(pole, h)
  const mobile = innerWidth < 740,
    ratio = innerWidth / innerHeight
  let yaw = (i === 6 ? 63 : 39) * rad + s.yaw,
    tilt = clamp((i === 6 ? 0.24 : 0.18) + s.tilt, -1.558, 1.558)
  let out = h
    .multiplyScalar(Math.cos(yaw))
    .addScaledVector(side, Math.sin(yaw))
    .multiplyScalar(Math.cos(tilt))
    .addScaledVector(pole, Math.sin(tilt))
  let top = pole.clone().applyAxisAngle(out, s.roll - (i === 6 ? 0.31 : 0.19))
  let base = i === 6 ? 7.15 : 6.82
  let scale = mobile
    ? Math.max(1, (i === 6 ? 0.8 : 0.71) / ratio)
    : Math.max(1, 1.49 / ratio)
  let d = b.r + (base * scale - 1) * b.r * s.zoom
  return {
    from: aim.clone().addScaledVector(out, d),
    aim,
    top,
    fov: 29,
    x: mobile || s.zoom >= 4 ? 0 : 0.131,
    y: s.zoom >= 4 ? -0.008 : mobile ? -0.065 : -0.069,
    i,
  }
}
const paths = new Map()
function track(b, t) {
  let pts = [],
    cols = [],
    col = new T.Color('#' + b.color)
  for (let j = 0; j <= 200; j++) {
    let time = t - b.p * day * (1 - j / 200),
      p = b.parent ? rel(b, time) : position(b.i, time)
    pts.push(p)
    cols.push(
      ...col
        .clone()
        .multiplyScalar(0.015 + 0.54 * Math.pow(j / 200, 1.65))
        .toArray(),
    )
  }
  let g = new T.BufferGeometry().setFromPoints(pts)
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  let path = new T.Line(
    g,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.83,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  path.userData.t = t
  scene.add(path)
  paths.set(b.i, path)
  return path
}
const pin = new T.Sprite(
  new T.SpriteMaterial({ color: 0x9ecfff, depthWrite: false }),
)
scene.add(pin)
export let view
export function renderSpace(p) {
  const w = innerWidth,
    h = innerHeight,
    origin = p.from,
    unit = Math.max(1e-7, p.aim.distanceTo(origin)),
    t = s.t
  view = p
  cam.near = p.instrument ? 0.00016 : 0.002
  cam.aspect = w / h
  cam.fov = p.fov
  cam.up.copy(p.top)
  cam.position.set(0, 0, 0)
  cam.lookAt(p.aim.clone().sub(origin))
  cam.setViewOffset(w, h, -w * p.x, -h * p.y, w, h)
  cam.updateMatrixWorld()
  for (let m of models) if (m) m.visible = false
  for (let tag of tags.values()) tag.hidden = true
  for (let line of paths.values()) line.visible = false
  pin.visible = false
  halo.visible = false
  bg.material.uniforms.ex.value = p.dark ? 0.08 : 1
  let visible = B.slice(0, 15),
    main = B[s.focus]
  if (main.parent || (main.i >= 3 && main.i <= 10))
    visible.push(
      ...B.slice(15).filter(
        (b) =>
          b.i === s.focus ||
          (b.parent === (main.parent || main.i) && b.r > 100),
      ),
    )
  let pos = new Map(),
    placed = []
  function get(i) {
    if (!pos.has(i)) pos.set(i, position(i, t))
    return pos.get(i)
  }
  let overview =
    (s.view === 'body' && unit > main.r * 22) || (p.journey && unit > 8e4)
  for (let b of visible) {
    let i = b.i,
      world = get(i),
      delta = world.clone().sub(origin)
    if (p.geo && i !== 3 && i < 10) delta = apparent(i, t)
    let dist = delta.length(),
      scale = 1 / Math.max(unit, dist / 235),
      r = b.r * scale
    if (dist < b.r * 0.999) continue
    let sz = ((b.r / dist) * h) / (Math.tan((cam.fov * rad) / 2) * 2)
    if (p.instrument && i === 3 && sz < 1.6) {
      pin.visible = true
      pin.position.copy(delta).multiplyScalar(scale)
      pin.scale.setScalar(
        (dist * scale * Math.tan((cam.fov * rad) / 2) * 4.5) / h,
      )
    }
    if (sz > 0.28 || i === 0 || i === p.i) {
      let m = models[i] || make(i)
      m.visible = true
      m.scale.setScalar(r)
      m.position.copy(delta).multiplyScalar(scale)
      m.quaternion.copy(orient(i, t))
      if (i === 6) m.scale.y *= 0.903
      if (i === 5) m.scale.y *= 0.935
      if (b.id === 'Titan') m.scale.setScalar(r)
      if (i === 13) m.scale.set(1.44 * r, 0.65 * r, 1.03 * r)
      if (i === 0) {
        halo.visible = !p.geo
        halo.position.copy(m.position)
        halo.scale.setScalar(Math.max(9 * r, 0.016 * dist * scale))
      }
      if (sz > 62 && i < 10) detailed(i)
      if (i === 9 && sz > 220) {
        let near = origin
          .clone()
          .sub(world)
          .normalize()
          .applyQuaternion(m.quaternion.clone().invert())
        let lon = -Math.atan2(near.z, near.x) / rad
        if (Math.abs(lon - 103) < 62 || tex.riseWac) {
          let tile = texture('riseWac')
          if (tile.image) {
            tile.anisotropy = 12
            m.material.uniforms.farMap.value = tile
            m.material.uniforms.farReady.value = 1
          }
        }
      }
      let pole = up.clone().applyQuaternion(m.quaternion),
        light = world.clone().negate().normalize()
      for (let o of [m, ...m.children]) {
        let u = o.material.uniforms
        u.L.value.copy(light)
        u.pole.value.copy(pole)
        u.expv.value = s.exposure
        if (i === 3) u.occ.value.copy(get(9)).sub(world).divideScalar(b.r)
      }
    }
    if (
      overview &&
      s.trails &&
      i > 0 &&
      (i < 10 || (b.parent && b.r > 400)) &&
      b.a / unit < 2 &&
      b.a / unit > 0.0017
    ) {
      let line = paths.get(i)
      if (line && Math.abs(line.userData.t - t) > (day * b.p) / 320) {
        scene.remove(line)
        line.geometry.dispose()
        line.material.dispose()
        line = null
      }
      if (!line) line = track(b, t)
      line.visible = true
      line.position.copy(get(b.parent)).sub(origin).divideScalar(unit)
      line.scale.setScalar(1 / unit)
    }
    if (
      overview &&
      s.labels &&
      (i < 9 ||
        (i === 9 && unit < 1e7) ||
        (b.parent && unit < 1e8 && b.r > 400))
    ) {
      let proj = delta.clone().multiplyScalar(scale).project(cam)
      if (
        proj.z < 0 ||
        proj.z > 1 ||
        Math.abs(proj.x) > 1 ||
        Math.abs(proj.y) > 0.89
      )
        continue
      let tag = tags.get(i)
      if (!tag) {
        tag = document.createElement('button')
        tag.className = 'tag'
        tag.dataset.go = i
        tag.style.setProperty('--dot', '#' + b.color)
        tag.innerHTML = '<i></i><em></em>' + b.n
        document.querySelector('#tags').append(tag)
        tags.set(i, tag)
      }
      let px = ((1 + proj.x) * w) / 2,
        py = ((1 - proj.y) * h) / 2
      if (py < 60 || py > h - 65) continue
      let x = 0,
        y = 0,
        cost = Infinity,
        tw = 16 + b.n.length * 7
      for (let k = 0; k < 8; k++)
        for (let j = 0; j < 12; j++) {
          let a = ((j + (i % 2 ? 0 : 6)) * pi) / 6,
            d = sz + tw * 0.58 + 18 * k
          let tx = clamp(px + d * Math.cos(a) - tw / 2, 5, w - tw - 5),
            ty = clamp(
              py + Math.sin(a) * (sz + 17 + 18 * k) - 11,
              w < 741 ? 112 : 78,
              h - (w < 741 ? 149 : 86),
            )
          let c = Math.hypot(tx + tw / 2 - px, ty + 11 - py) + j * 0.17
          if (
            placed.some(
              ([x0, y0, l]) =>
                tx + tw > x0 - 5 && tx < x0 + l + 5 && Math.abs(ty - y0) < 23,
            )
          )
            c += 500
          if (c < cost) {
            x = tx
            y = ty
            cost = c
          }
        }
      placed.push([x, y, tw])
      tag.hidden = false
      tag.style.left = x + 'px'
      tag.style.top = y + 'px'
      let dx = px - x,
        dy = py - y,
        ax = tw / 2 - dx,
        ay = 11 - dy
      let dot = tag.firstChild.style,
        line = tag.children[1].style
      dot.left = dx - 3 + 'px'
      dot.top = dy - 3 + 'px'
      line.left = dx + 'px'
      line.top = dy + 'px'
      line.width = Math.max(0, Math.hypot(ax, ay) - 13) + 'px'
      line.transform = 'rotate(' + Math.atan2(ay, ax) + 'rad)'
    }
  }
  renderer.render(scene, cam)
}
