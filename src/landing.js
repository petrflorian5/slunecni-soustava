import { pilotedSurface } from './terrain'
import * as T from 'three'
import { clamp, drawMap, renderer, V, random } from './core'
import { fmt, state as s } from './data'
import { $, closePanel, icon, refresh, select } from './main'
import { local, camera, sun, moveEagle } from './eagle'
import { prepare, missionPanel } from './missions'
import {
  initial,
  integrate,
  command,
  route,
  degree,
  reserve,
  outcome,
} from './dynamics'
import { ground } from './rocks'

let q,
  mode,
  level = 0,
  display,
  powder,
  elapsed = 0,
  threshold
const keys = new Set()
const keymap = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ' ': 'brake',
  Shift: 'trim',
}
const names = ['Výcvik', 'Pilot', 'Velitel']
const help = [
  'Po přeletu kráteru držte Brzdit. Počítač hlídá klesání. Šipkami můžete místo doladit.',
  'Šipkami nahoru a dolů volíte rychlost klesání. U země ji snižte pod 1,8 m/s.',
  'Řídíte přímo tah motoru. Vis nastaví tah pro nulové zrychlení. Dosedněte pod 1,2 m/s.',
]
const limits = [
  '2,4 m/s dolů · 1,8 m/s do strany · 11°',
  '1,8 m/s dolů · 1,3 m/s do strany · 8°',
  '1,2 m/s dolů · 1 m/s do strany · 6°',
]
const vibrate = (t) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(t)
}
const tool = (id, name, ic) =>
  '<button data-op="' +
  id +
  '" aria-label="' +
  name +
  '" title="' +
  name +
  '">' +
  icon(ic) +
  '</button>'
const control = (key, caption, hint) =>
  '<button data-control="' +
  key +
  '" title="' +
  hint +
  '" aria-label="' +
  hint +
  '">' +
  caption +
  '</button>'
function instruments() {
  display = document.createElement('section')
  display.id = 'pilot'
  display.innerHTML =
    '<div class="cockpit glass"><div class="row">' +
    tool('leave', 'Zpět k misím', 'ArrowLeft') +
    '<b>Eagle <small> / Moře klidu</small></b><span></span>' +
    tool('retry', 'Od začátku · R', 'RotateCcw') +
    tool('pause', 'Pauza · P', 'Pause') +
    '</div><div id="dials">' +
    ['Výška · m', 'Svisle · m/s', 'Bokem · m/s', 'Palivo · kg']
      .map(
        (l, i) =>
          '<div><small>' +
          l +
          '</small><strong id="dial' +
          i +
          '"></strong></div>',
      )
      .join('') +
    '</div><div class="tank"><i></i></div><div class="aux"><span id="seconds"></span><span id="angle"></span><span id="power"></span></div></div>' +
    '<div id="airDust"></div><div class="console"><div id="advice"></div><canvas id="scope" width="1200" height="166"></canvas><div class="handles">' +
    control('left', '←', 'Náklon vlevo') +
    control('right', '→', 'Náklon vpravo') +
    control('brake', 'Brzdit', 'Brzdit · mezerník') +
    control('trim', 'Vis', 'Vis · Shift') +
    control('down', '↓', 'Ubrat tah') +
    control('up', '↑', 'Přidat tah') +
    '</div></div><div class="brief glass"></div>'
  document.body.append(display)
  display.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.level != null) {
      level = Number(b.dataset.level)
      restart('ready')
    }
    const op = b.dataset.op
    if (op === 'leave') leave()
    if (!q) return
    if (op === 'start') state('run')
    if (op === 'retry') restart('run')
    if (op === 'menu') restart('ready')
    if (op === 'pause') pause()
  }
  for (let b of display.querySelectorAll('[data-control]')) {
    const k = b.dataset.control
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      setKey(k, true)
    }
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        () => setKey(k, false)
  }
}
function setKey(k, on) {
  if (mode !== 'run') return
  if (on) keys.add(k)
  else keys.delete(k)
  $('[data-control="' + k + '"]').classList.toggle('pressed', on)
}
function state(m) {
  keys.clear()
  display
    .querySelectorAll('.pressed')
    .forEach((b) => b.classList.remove('pressed'))
  mode = m
  const panel = $('.brief')
  panel.hidden = m === 'run'
  display.dataset.mode = m
  $('[data-op=pause]').innerHTML = icon(m === 'run' ? 'Pause' : 'Play')
  $('[data-op=pause]').disabled = !['run', 'paused'].includes(m)
  $('[data-op=retry]').disabled = !q
  const menu =
    '<div class="levels">' +
    names
      .map(
        (n, i) =>
          '<button class="' +
          (i === level ? 'active' : '') +
          '" data-level="' +
          i +
          '">' +
          n +
          '</button>',
      )
      .join('') +
    '</div>'
  const action = (id, txt) =>
    '<button class="ignite" data-op="' + id + '">' + txt + '</button>'
  const more = '<button data-op="menu">Změnit obtížnost</button>'
  if (m === 'wait')
    panel.innerHTML =
      '<h2>Připravujeme Eagle</h2><p>Načítáme snímky a výšky terénu z LROC.</p>'
  if (m === 'error')
    panel.innerHTML =
      '<h2>Chybí podklady</h2><p>Zkontrolujte připojení a vraťte se k misím.</p>'
  if (m === 'ready')
    panel.innerHTML =
      '<div class="eyebrow">Apollo 11 · simulátor</div><h2>Přistaňte s Eaglem</h2><p>Přeleťte West a najděte rovinu na tyrkysové části profilu.</p>' +
      menu +
      '<p>' +
      help[level] +
      '</p><small>' +
      limits[level] +
      '</small><small class="bindings">← → náklon · ↑ ↓ tah · mezerník brzda · P pauza</small>' +
      action('start', 'Převzít řízení  →') +
      '<small>Terén LROC · let a balvany jsou odhad</small>'
  if (m === 'paused')
    panel.innerHTML =
      '<div class="eyebrow">' +
      names[level] +
      ' · pauza</div><h2>Let pozastaven</h2><p>' +
      help[level] +
      '</p><small>' +
      limits[level] +
      '</small><p>Brzdit ruší pohyb do strany. Vis ovládá svislý tah. Po uvolnění šipek trysky modul narovnají.</p>' +
      action('start', 'Pokračovat') +
      more
  if (m === 'done') {
    const result = q.done
    panel.innerHTML =
      '<div class="eyebrow">' +
      names[level] +
      ' · ' +
      fmt(q.age, 1) +
      ' s</div><h2>' +
      (result.ok ? 'Eagle přistál' : result.cause) +
      '</h2>' +
      (result.outside
        ? '<p>Vraťte se do pásu dlouhého 1,86 km.</p>'
        : '<p>' +
          (result.ok
            ? 'Bezpečně na povrchu. Zbývá ' + fmt(q.fuel) + ' kg paliva.'
            : 'Příště dodržte limity a zvolte rovný povrch bez balvanů.') +
          '</p><div class="compareFlight"><span>Dotyk</span><b>Váš let</b><span>Armstrong</span><span>Svisle</span><b>' +
          fmt(Math.abs(q.vy), 2) +
          ' m/s</b><span>0,52 m/s</span><span>Do strany</span><b>' +
          fmt(Math.abs(q.vx), 2) +
          ' m/s</b><span>0,64 m/s</span></div><p>Náklon ' +
          fmt(Math.abs(q.pitch) / degree, 1) +
          '° · svah ' +
          fmt(result.slope, 1) +
          '°</p><small>NASA · Apollo 11 Mission Report</small>') +
      action('retry', 'Další pokus  ↻') +
      more
  }
  refresh()
}
function pause() {
  if (mode === 'run' || mode === 'paused')
    state(mode === 'run' ? 'paused' : 'run')
}
function restart(m) {
  q = initial(level, ground)
  elapsed = 0
  threshold = 60
  state(m)
}
export async function playLanding() {
  if (display) return
  s.play = false
  s.view = 'landing'
  closePanel()
  $('#space').hidden = false
  $('#sky').hidden = true
  document.body.classList.add('landing')
  instruments()
  state('wait')
  const current = display
  await prepare()
  if (current !== display) return
  if (!local.userData.rig) return state('error')
  moveEagle(369940, 0)
  local.userData.surface.geometry = pilotedSurface(true, route)
  if (!powder) powder = makeDust()
  restart('ready')
}
function leave() {
  if (powder) powder.visible = false
  if (q) {
    const { lower, upper } = local.userData.rig
    lower.rotation.z = upper.rotation.z = 0
    local.userData.surface.geometry = pilotedSurface(false)
    sun.target.position.set(0, 0, 0)
    sun.target.updateMatrixWorld()
    local.userData.light = -150
    moveEagle(369940, 0)
  }
  keys.clear()
  display.remove()
  display = null
  q = null
  mode = ''
  document.body.classList.remove('landing')
  select(9, false)
  missionPanel()
}
window.addEventListener('keydown', (e) => {
  if (!display) return
  if (e.key === 'Escape') {
    leave()
    return
  }
  if (!q) return
  if (e.key in keymap) {
    e.preventDefault()
    setKey(keymap[e.key], true)
  }
  if (e.repeat) return
  if (e.code === 'KeyR') restart('run')
  if (e.code === 'KeyP') pause()
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
    if (mode === 'done') restart('run')
    else if (mode === 'ready' || mode === 'paused') state('run')
  }
})
window.addEventListener('keyup', (e) => {
  if (display && e.key in keymap) setKey(keymap[e.key], false)
})
const suspend = () => {
  if (mode === 'run') pause()
}
window.addEventListener('blur', suspend)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
})
export function flightStep(dt) {
  if (mode !== 'run') return
  elapsed += Math.min(0.2, dt)
  const delta = 1 / 60
  while (elapsed >= delta && !q.done) {
    integrate(q, delta, command(q, keys, delta), ground)
    elapsed -= delta
  }
  if (threshold && reserve(q.fuel) <= threshold) {
    vibrate(threshold === 60 ? [70, 40, 70] : [180, 80, 180])
    threshold -= 30
  }
  if (q.done) {
    vibrate(q.done.ok ? 90 : [100, 100, 300])
    state('done')
  }
  refresh()
}
function makeDust() {
  const cloud = new T.Group(),
    rnd = random(19)
  const sprite = drawMap(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#e1dbd3bc')
    g.addColorStop(0.6, '#a8a39c64')
    g.addColorStop(1, '#b2ada700')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  for (let j = 0; j < 52; j++) {
    let p = new T.Sprite(
      new T.SpriteMaterial({
        map: sprite,
        depthWrite: false,
        transparent: true,
      }),
    )
    p.userData = { a: rnd() * 6.28, phi: rnd(), u: rnd() }
    cloud.add(p)
  }
  local.add(cloud)
  return cloud
}
function scope() {
  const canvas = $('#scope'),
    c = canvas.getContext('2d'),
    n = canvas.width
  c.clearRect(0, 0, n, 166)
  let width = clamp(150 + q.h * 3 + Math.abs(q.vx) * 16, 160, 770),
    cx = 0.62 * n
  const px = (x) => cx + ((x - q.x) * n) / width
  const y0 = ground(q.x)
  const py = (y) => 107 - (y - y0) * Math.min(3.2, 116 / Math.max(33, q.h + 30))
  c.lineWidth = 4
  c.font = '600 25px Arial'
  c.fillStyle = '#b9ccdc'
  c.fillText('← ZÁPAD', 26, 33)
  c.fillText(fmt(width) + ' m', n - 122, 33)
  c.beginPath()
  for (let i = 0; i < n; i += 3) {
    let x = q.x + ((i - cx) * width) / n,
      y = py(ground(x))
    c.lineTo(i, y)
  }
  c.lineTo(n, 166)
  c.lineTo(0, 166)
  c.closePath()
  c.fillStyle = '#253949'
  c.fill()
  for (let i = 0; i < n; i += 5) {
    const x = q.x + ((i - cx) * width) / n
    const land = outcome({ ...q, x, pitch: 0, vx: 0, vy: 0 }, ground)
    c.fillStyle = land.ok ? '#68e5d6' : '#f29a64'
    c.fillRect(i, py(ground(x)) - 2, 5.4, 5)
  }
  if (px(558) > 75 && px(558) < n - 75) {
    c.fillStyle = '#ffc49c'
    c.fillText('WEST', px(558) - 38, py(ground(558)) - 30)
  }
  let cy = Math.max(15, py(q.y))
  c.setLineDash([6, 7])
  c.strokeStyle = '#fffb'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx, 107)
  c.stroke()
  c.setLineDash([])
  c.save()
  c.translate(cx, cy)
  c.rotate(-q.pitch)
  c.beginPath()
  c.moveTo(0, -15)
  c.lineTo(13, 11)
  c.lineTo(-13, 11)
  c.closePath()
  c.fillStyle = '#fff'
  c.fill()
  c.restore()
}
function drawDials() {
  const t = reserve(q.fuel)
  const put = (id, t) => {
    const a = $(id)
    if (a.textContent !== t) a.textContent = t
  }
  put('#dial0', fmt(q.h, q.h < 10 ? 2 : 1))
  put('#dial1', (q.vy < 0 ? '↓ ' : '↑ ') + fmt(Math.abs(q.vy), 1))
  put('#dial2', (q.vx < 0 ? '← ' : '→ ') + fmt(Math.abs(q.vx), 1))
  put('#dial3', fmt(q.fuel))
  $('.tank i').style.width = (100 * q.fuel) / [665, 550, 455][level] + '%'
  display.dataset.warn = t <= 30 ? 'danger' : t <= 60 ? 'warn' : ''
  put('#angle', 'Náklon ' + fmt(Math.abs(q.pitch) / degree, 1) + '°')
  put(
    '#seconds',
    (t <= 30 ? '30 s! · ' : t <= 60 ? '60 s! · ' : '') + 'Vis ' + fmt(t) + ' s',
  )
  put('#power', 'Tah ' + fmt(100 * q.thrust) + ' %')
  const rough = !outcome({ ...q, pitch: 0, vx: 0, vy: 0 }, ground).ok
  put(
    '#advice',
    q.done
      ? ''
      : q.fuel <= 0
        ? 'Palivo vyčerpáno'
        : q.h < 15 && q.vy < -1.85
          ? 'Přidejte tah'
          : q.x > 445
            ? 'Přeleťte kráter West ←'
            : Math.abs(q.vx) > 1
              ? 'Přidržte Brzdit'
              : rough
                ? 'Nerovnost · posuňte se stranou'
                : q.h < 9
                  ? 'Rovný povrch · dosedněte zlehka'
                  : 'Rovný povrch pod modulem',
  )
  scope()
}
export function renderLanding() {
  if (!q) return
  const { lower, upper } = local.userData.rig
  for (let g of [lower, upper]) {
    g.rotation.z = q.pitch
    g.position.set(
      q.x + 3.1 * Math.sin(q.pitch),
      q.y + 3.1 * (1 - Math.cos(q.pitch)),
      route,
    )
  }
  const shade = clamp((16 - q.h) / 15) * clamp(q.thrust * 4) * (q.done ? 0 : 1)
  powder.visible = shade > 0
  $('#airDust').style.opacity = shade * 0.68
  if (powder.visible)
    for (let p of powder.children) {
      const { a, phi, u } = p.userData,
        k = (phi + q.age * 1.14) % 1,
        r = k * 17 + 1
      p.position.set(
        q.x + r * Math.cos(a),
        ground(q.x) + 0.55 + k * (2.5 * u),
        route + r * Math.sin(a),
      )
      p.scale.set(9 + k * 9, 0.8 + 2.5 * k, 1)
      p.material.opacity = shade * 0.56 * (1 - k)
    }
  const w = innerWidth,
    h = innerHeight,
    ratio = w / h
  camera.clearViewOffset()
  camera.aspect = ratio
  camera.near = 0.1
  camera.far = 29000
  camera.fov = 43
  const desktop = w >= 875,
    summary = mode !== 'run'
  const dist =
    (29 + clamp(q.h / 36) * 12) *
    Math.max(1, 0.62 / ratio, mode === 'run' ? 660 / h : 1)
  const angle =
    0.18 + (0.35 + 0.44 * clamp((q.x - 310) / 200)) * clamp(q.h / 33)
  const look = V(q.x - 0.6, q.y + 1.5, route)
  camera.position
    .copy(look)
    .addScaledVector(
      V(0.38 * Math.cos(angle), Math.sin(angle), 0.925 * Math.cos(angle)),
      dist,
    )
  camera.lookAt(look)
  const vertical = summary ? (desktop ? -0.076 : h > 680 ? 0.118 : 0) : 0.018
  camera.setViewOffset(
    w,
    h,
    summary && desktop ? -0.228 * w : 0,
    vertical * h,
    w,
    h,
  )
  sun.target.position.set(q.x, q.y, route)
  sun.target.updateMatrixWorld()
  sun.position.copy(sun.target.position).add(V(45, 10, -8))
  sun.castShadow = q.h < 18
  if (sun.castShadow) renderer.shadowMap.needsUpdate = true
  renderer.render(local, camera)
  drawDials()
}
