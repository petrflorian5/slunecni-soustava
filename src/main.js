import { useUTC, zone, wall, parseWall } from './time'
import { V, rad, pi, clamp, read, unpack, url, renderer } from './core'
import {
  state as s,
  bodies as B,
  position,
  dist,
  fmt,
  period,
  AU,
  J,
  day,
  up,
} from './data'
import { shot, renderSpace, view, texture } from './render'
import {
  Orbit,
  Telescope,
  Rocket,
  FlaskConical,
  ClipboardCheck,
  Search,
  SlidersHorizontal,
  EyeOff,
  Plus,
  Minus,
  Scan,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  CalendarDays,
  Clock3,
  Layers,
  ArrowRight,
  X,
  LocateFixed,
  Info,
  Globe2,
  Compass,
  RotateCcw,
  MoveUpRight,
  Focus,
  Camera,
  Shapes,
  ArrowLeft,
  Check,
  Satellite,
  Radio,
} from 'lucide'
import {
  panelExtra,
  extraClick,
  renderExtra,
  stepExtra,
  flightStep,
  extraDrag,
} from './extra'
export const $ = (q) => document.querySelector(q),
  $$ = (q) => Array.from(document.querySelectorAll(q))
const icons = {
  Orbit,
  Telescope,
  Rocket,
  FlaskConical,
  ClipboardCheck,
  Search,
  SlidersHorizontal,
  EyeOff,
  Plus,
  Minus,
  Scan,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Play,
  Pause,
  CalendarDays,
  Clock3,
  Layers,
  ArrowRight,
  X,
  LocateFixed,
  Info,
  Globe2,
  Compass,
  RotateCcw,
  MoveUpRight,
  Focus,
  Camera,
  Shapes,
  ArrowLeft,
  Check,
  Satellite,
  Radio,
}
export const icon = (name, size = 18) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="' +
  size +
  '" height="' +
  size +
  '">' +
  icons[name]
    .map(
      ([n, a]) =>
        '<' +
        n +
        ' ' +
        Object.entries(a)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
export const btn = (a, ic, title, cls = '', txt = '', z = 18) =>
  '<button data-a="' +
  a +
  '" class="' +
  cls +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  (ic ? icon(ic, z) : '') +
  txt +
  '</button>'
export const row = (a, text, sub = '', ic = 'ChevronRight') =>
  '<button class="line" data-a="' +
  a +
  '"><span>' +
  text +
  (sub ? '<small>' + sub + '</small>' : '') +
  '</span>' +
  icon(ic) +
  '</button>'
export const pair = (a, b) =>
  '<div class="line"><small>' + a + '</small><b>' + b + '</b></div>'
export const chip = (a, txt, on = false) =>
  btn(a, null, txt, on ? 'on' : '', txt)
export const dateString = (t = s.t) =>
    wall(t).slice(0, 10).split('-').reverse().map(Number).join('. '),
  hour = (t = s.t) => wall(t).slice(11),
  dateTime = (t = s.t) => dateString(t) + ' · ' + hour(t) + ' ' + zone(t)
export const mobile = () => innerWidth < 741
export let dirty = true,
  fps = 0
export function refresh() {
  dirty = true
}
const font = new FontFace('Manrope', unpack('font'), { weight: '200 800' })
font.load().then((f) => document.fonts.add(f))
let toastT
export function toast(txt) {
  $('#toast').textContent = txt
  $('#toast').hidden = false
  clearTimeout(toastT)
  toastT = setTimeout(() => ($('#toast').hidden = true), 3300)
}
const sections = [
  ['home', 'Orbit', 'Soustava'],
  ['sky', 'Telescope', 'Obloha'],
  ['missions', 'Rocket', 'Mise'],
  ['lab', 'FlaskConical', 'Laboratoř'],
  ['tests', 'ClipboardCheck', 'Srovnání'],
]
$('nav').innerHTML = sections
  .map(([key, ic, label]) => btn(key, ic, label, '', label, 17))
  .join('')
$('#tools').innerHTML =
  btn('search', 'Search', 'Najít těleso (K)', 'circle') +
  btn('settings', 'SlidersHorizontal', 'Nastavení a zdroje', 'circle') +
  btn('hide', 'EyeOff', 'Skrýt rozhraní (H)', 'circle')
$('#overviewtools').innerHTML =
  btn('inner', null, 'Vnitřní soustava', 'pill', 'Vnitřní planety') +
  btn('overview', null, 'Vnější soustava', 'pill', 'Celá soustava') +
  btn('reset', 'Focus', 'Zaměřit objekt', 'pill', 'Detail')
$('#lens').innerHTML =
  btn('in', 'Plus', 'Přiblížit') +
  btn('out', 'Minus', 'Oddálit') +
  btn('reset', 'Scan', 'Výchozí pohled')
$('#date').innerHTML = btn(
  'time',
  'CalendarDays',
  'Nastavit čas',
  '',
  '<span></span><small></small>',
)
$('#clock').innerHTML =
  btn('slower', 'ChevronsLeft', 'Zpomalit') +
  btn('reverse', 'Play', 'Obrátit čas') +
  btn('play', 'Pause', 'Pauza', 'play') +
  btn('faster', 'ChevronsRight', 'Zrychlit') +
  '<i class="sep"></i>' +
  btn(
    'time',
    null,
    'Rychlost času',
    'speed',
    '<span></span>' + icon('ChevronDown', 14),
  )
$('#clock [data-a=reverse] svg').style.transform = 'rotate(180deg)'
$('#scale').innerHTML =
  btn(
    'overview',
    'Orbit',
    'Zobrazit celou soustavu',
    '',
    '<b>Celá soustava</b>',
  ) +
  '<i class="sep"></i>' +
  btn('layers', 'Layers', 'Zobrazení drah a popisků')
function thumb(b, canvas) {
  let m = new Image()
  m.onload = () => {
    let ctx = canvas.getContext('2d'),
      r = [39, 22, 29, 30, 24, 39, 29, 30, 29, 22, 21][b.i],
      a = b.i
    ctx.translate(68, 48)
    ctx.rotate(-0.29)
    if (a === 0) {
      ctx.shadowColor = '#fc8633'
      ctx.shadowBlur = 15
      ctx.fillStyle = '#ffae3d'
      ctx.beginPath()
      ctx.arc(0, 0, r - 1, 0, 2 * pi)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    function rings(rev) {
      for (let j = 40; j < 65; j++) {
        ctx.strokeStyle =
          j < 45 ? '#cfbd9477' : j === 55 ? '#6a5a4a' : '#d7c8ab'
        ctx.beginPath()
        ctx.ellipse(0, 0, j, j * 0.29, 0, rev ? 0 : pi, rev ? pi : 2 * pi)
        ctx.stroke()
      }
    }
    if (a === 6) rings(false)
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, pi * 2)
    ctx.clip()
    for (let j = -r; j < r; j++) {
      let w = Math.sqrt(r * r - j * j)
      ctx.drawImage(
        m,
        m.width * 0.15,
        (0.5 + Math.asin(j / r) / pi) * m.height,
        m.width * 0.52,
        m.height / (2.3 * r),
        -w,
        j,
        2 * w,
        2.1,
      )
    }
    let g = ctx.createRadialGradient(-r * 0.45, -r * 0.43, 0, 0, 0, r * 1.1)
    g.addColorStop(0, a === 0 ? '#ffe87ac0' : '#ffffff21')
    g.addColorStop(0.62, '#0000')
    g.addColorStop(1, a === 0 ? '#ff8a0090' : '#070918bd')
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
    if (a === 6) rings(true)
  }
  m.src = url((b.i > 9 ? 9 : b.i) + '.webp')
}
for (let i of [0, 1, 2, 3, 9, 4, 5, 6, 7, 8]) {
  let b = B[i],
    btn = document.createElement('button')
  btn.dataset.go = i
  btn.innerHTML = '<canvas width="136" height="96"></canvas>' + b.n
  $('#carousel').append(btn)
  thumb(b, btn.firstChild)
}
let transit = null
export function reset() {
  Object.assign(s, { yaw: 0, tilt: 0, zoom: 1, roll: 0 })
  transit = null
  refresh()
}
export function select(i, fly = true, zoom = 1) {
  const start = s.view === 'body' && view && fly ? view : null
  reset()
  Object.assign(s, { focus: i, view: 'body', zoom })
  closePanel()
  $('#compare').hidden = true
  $('#sky').hidden = true
  $('#space').hidden = false
  $('#status').innerHTML = ''
  if (start)
    transit = {
      from: start,
      time: performance.now(),
      duration: i === start.i ? 900 : 2650,
    }
  update()
}
function fly(p, now) {
  if (!transit) return p
  let a = transit.from,
    u = clamp((now - transit.time) / transit.duration)
  if (u >= 1) {
    transit = null
    return p
  }
  let f = u ** 4 / (u ** 4 + (1 - u) ** 4),
    distance = a.aim.distanceTo(p.aim),
    d = a.from.distanceTo(a.aim),
    d2 = p.from.distanceTo(p.aim)
  let da = a.from.clone().sub(a.aim).normalize(),
    db = p.from.clone().sub(p.aim).normalize()
  let target = a.aim.clone().lerp(p.aim, f)
  let height =
    Math.exp((1 - f) * Math.log(d) + f * Math.log(d2)) +
    Math.sin(f * pi) * distance * 0.37
  let dir = da.lerp(db, f).normalize()
  if (dir.length() < 0.1) dir.set(0, 1, 0)
  let from = target.clone().addScaledVector(dir, height)
  return {
    ...p,
    aim: target,
    from,
    top: a.top.clone().lerp(p.top, f).normalize(),
  }
}
export function update() {
  document.body.classList.toggle('mission', s.view === 'mission')
  let b = B[s.focus],
    body = s.view === 'body',
    home = body && s.zoom < 4,
    panel = s.panel
  if (s.view !== 'mission' && s.view !== 'local') $('#timeline').hidden = true
  if (s.view !== 'mission') $('#marker').hidden = true
  document.body.classList.toggle('overview', body && s.zoom >= 4)
  document.body.classList.toggle('home', home)
  document.body.classList.toggle('open', !!panel)
  document.body.classList.toggle('testing', s.view === 'test')
  $('#hero').hidden = !home || (!!panel && mobile())
  $('#carousel').hidden = !body || !!panel
  $('#lens').hidden = !!panel
  if (home) {
    $('#hero').innerHTML =
      '<div class="eyebrow">' +
      b.type +
      '</div><h1 class="' +
      (b.n.length > 8 ? 'small' : '') +
      '">' +
      b.n +
      '</h1><p>' +
      b.desc +
      '</p>' +
      btn(
        'info',
        null,
        'Podrobnosti o tělese',
        'pill',
        'Podrobnosti ' + icon('ArrowRight', 17),
      )
  }
  $$('#carousel button').forEach((v) => {
    v.classList.toggle('active', +v.dataset.go === s.focus)
    if (v.classList.contains('active') && !panel)
      $('#carousel').scrollLeft =
        v.offsetLeft - $('#carousel').clientWidth / 2 + v.clientWidth / 2
  })
  let active = panel || s.view
  for (let v of $$('nav button'))
    v.classList.toggle(
      'on',
      v.dataset.a ===
        ({
          body: 'home',
          info: 'home',
          search: 'home',
          mission: 'missions',
          local: 'missions',
          test: 'tests',
          experiment: 'lab',
          skyview: 'sky',
          iss: 'missions',
          pass: 'missions',
        }[active] || active),
    )
  if (s.view !== 'body') for (let t of $$('.tag')) t.hidden = true
  $('#clock .play').innerHTML = icon(s.play ? 'Pause' : 'Play')
  $('#clock .play').title = s.play ? 'Pauza' : 'Přehrát'
  $('#clock .play').ariaLabel = $('#clock .play').title
  $('#clock [data-a=reverse]').classList.toggle('on', s.rate < 0)
  $('#clock .speed span').textContent = speed(s.rate)
  refresh()
  tickUI()
}
function tickUI() {
  $('#date span').textContent = dateString()
  $('#date small').textContent = hour() + ' ' + zone(s.t)
  if ($('#range') && view)
    $('#range').textContent = dist(view.aim.distanceTo(view.from))
  if ($('#fps')) $('#fps').textContent = fmt(fps, 1) + ' sn./s'
}
const aside = $('aside')
export function closePanel() {
  aside.hidden = true
  aside.innerHTML = ''
  s.panel = ''
  update()
}
export function panel(id, name, content, wide = false) {
  s.panel = id
  aside.classList.toggle('wide', wide)
  aside.hidden = false
  aside.innerHTML =
    '<div class="head row"><h2>' +
    name +
    '</h2>' +
    btn('close', 'X', 'Zavřít', 'circle') +
    '</div>' +
    content
  aside.scrollTop = 0
  update()
}
const speeds = [
  0.1, 1, 10, 60, 600, 3600, 21600, 86400, 604800, 2592000, 31557600,
]
function speed(r) {
  return (
    (r < 0 ? '−' : '') +
    ([
      '0,1×',
      '1×',
      '10×',
      '1 min/s',
      '10 min/s',
      '1 h/s',
      '6 h/s',
      '1 d/s',
      '7 d/s',
      '30 d/s',
      '1 r/s',
    ][speeds.indexOf(Math.abs(r))] || fmt(Math.abs(r)) + '×')
  )
}
export function setTime(t) {
  s.t = clamp(t, Date.parse('1900-01-02'), Date.parse('2100-12-30'))
  refresh()
}
export function openPanel(id) {
  let b = B[s.focus],
    moons = B.filter((a) => a.parent === b.i && b.i !== 0)
  switch (id) {
    case 'search': {
      panel(
        id,
        'Najít těleso',
        '<input id="query" placeholder="Název nebo kód JPL" autocomplete="off"><div class="chips" id="filters"></div><div id="results"></div>',
      )
      let type = 0
      function list() {
        let q = $('#query').value.toLowerCase(),
          a = B.filter(
            (v) =>
              (v.n + ' ' + v.id + ' ' + (v.code || '') + ' ' + v.type)
                .toLowerCase()
                .includes(q) &&
              (!type ||
                (type === 1 && v.i > 0 && v.i < 9) ||
                (type === 2 && v.parent) ||
                (type === 3 && v.i >= 10 && v.i < 15)),
          )
        $('#filters').innerHTML = ['Vše', 'Planety', 'Měsíce', 'Trpasličí']
          .map(
            (l, i) =>
              '<button class="' +
              (i === type ? 'on' : '') +
              '" data-filter="' +
              i +
              '">' +
              l +
              '</button>',
          )
          .join('')
        $('#results').innerHTML =
          '<small>' +
          a.length +
          ' těles</small>' +
          a.map((v) => row('go' + v.i, v.n, v.type)).join('')
      }
      $('#filters').onclick = (e) => {
        if (e.target.dataset.filter) {
          type = +e.target.dataset.filter
          list()
        }
      }
      $('#query').oninput = list
      list()
      if (!mobile()) $('#query').focus()
      break
    }
    case 'info':
      panel(
        id,
        b.n,
        '<div class="eyebrow">' +
          b.type +
          '</div><p>' +
          b.desc +
          '</p>' +
          pair(
            'Střední průměr',
            b.guess ? 'Neznámý' : fmt(2 * b.r, 2) + ' km',
          ) +
          (b.i
            ? pair('Velká poloosa', dist(b.a)) + pair('Doba oběhu', period(b.p))
            : '') +
          (b.gm
            ? pair(
                'Gravitace na povrchu',
                fmt((1000 * b.gm) / b.r ** 2, 3) + ' m/s²',
              )
            : '') +
          pair('Vzdálenost kamery', '<span id="range"></span>') +
          (b.code
            ? pair(b.code === 'IAUC 9091' ? 'Oznámení' : 'Kód JPL', b.code) +
              pair('Objev · ' + b.year, b.discoverer) +
              pair('Excentricita', fmt(b.e, 4))
            : '') +
          '<p>' +
          (b.map
            ? 'Mapa NASA/JPL, orientace přibližná. '
            : b.i >= 10
              ? 'Povrch je ilustrační. '
              : '') +
          (b.guess ? 'Pro zobrazení používáme náhradní poloměr 1 km. ' : '') +
          (b.code === 'IAUC 9091'
            ? 'Ilustrační pohyb v prstenci.'
            : b.i > 14 && !(b.parent === 5 && +b.code <= 504)
              ? 'Přibližná dráha ze středních elementů JPL, bez poruch.'
              : b.i > 10
                ? 'Interpolace vektorů JPL Horizons.'
                : 'Výpočet polohy · Astronomy Engine.') +
          '</p>' +
          (b.parent
            ? row('go' + b.parent, B[b.parent].n, 'Mateřské těleso')
            : '') +
          (b.i === 9
            ? row('eagle', 'Moře klidu', 'Letět k modulu Apollo 11', 'Rocket')
            : '') +
          (b.i === 3
            ? row('iss', 'ISS', 'Stanice a předpověď přeletů', 'Satellite')
            : '') +
          (moons.length
            ? '<h3>Měsíce · ' +
              moons.length +
              '</h3>' +
              moons.map((v) => row('go' + v.i, v.n, period(v.p))).join('')
            : ''),
      )
      break
    case 'time':
      panel(
        id,
        'Čas simulace',
        '<div class="chips">' +
          chip('zoneCZ', 'Český čas', zone(s.t) !== 'UTC') +
          chip('zoneUTC', 'UTC', zone(s.t) === 'UTC') +
          '</div><label>Datum a čas · ' +
          zone(s.t) +
          ' · 1900–2100</label><input id="when" type="datetime-local" step="1" min="1900-01-02T00:00" max="2100-12-30T00:00" value="' +
          wall(s.t) +
          '"><div class="chips">' +
          chip('apply', 'Nastavit') +
          chip('now', 'Právě teď') +
          '</div><h3>Rychlost času</h3><div class="chips">' +
          speeds
            .map((x, i) => chip('rate' + i, speed(x), Math.abs(s.rate) === x))
            .join('') +
          '</div><div class="chips">' +
          chip('reverse', 'Pozpátku', s.rate < 0) +
          chip('play', s.play ? 'Pozastavit' : 'Spustit') +
          '</div>',
      )
      break
    case 'settings':
    case 'layers':
      panel(
        id,
        'Zobrazení',
        row(
          'overview',
          'Celá soustava',
          'Pohled shora na oběžné dráhy',
          'Orbit',
        ) +
          row(
            'trails',
            'Dráhy v celkovém pohledu',
            s.trails ? 'Zobrazené' : 'Skryté',
            s.trails ? 'Check' : 'Plus',
          ) +
          row(
            'labels',
            'Popisky v celkovém pohledu',
            s.labels ? 'Zobrazené' : 'Skryté',
            s.labels ? 'Check' : 'Plus',
          ) +
          '<label>Expozice</label><input type="range" id="ex" min=".25" max="2" step=".05" value="' +
          s.exposure +
          '"><h3>Rozlišení</h3><div class="chips">' +
          [0.65, 1, 1.5]
            .map((x, i) =>
              chip(
                'quality' + x,
                ['Úsporné', 'Běžné', 'Vysoké'][i],
                x === s.quality,
              ),
            )
            .join('') +
          '</div><p>Táhnutím otáčíte, dvěma prsty nebo kolečkem měníte vzdálenost. Skryté panely vrátíte klepnutím. Mezerník zastaví čas, K otevře hledání.</p>' +
          row(
            'sources',
            'Zdroje a přesnost',
            'Použité licence a omezení',
            'Info',
          ),
      )
      $('#ex').oninput = (e) => {
        s.exposure = +e.target.value
        refresh()
      }
      break
    default:
      panelExtra(id)
  }
}
export function act(a) {
  if (a === 'gps') return
  if (a.startsWith('go')) return select(+a.slice(2))
  if (a === 'autoFilm' && s.view === 'mission' && s.film) {
    s.autoFilm = !s.autoFilm
    s.rate = Math.sign(s.rate)
    update()
    return
  }
  if (a === 'play' && !s.play && s.view === 'mission' && s.film) {
    if (s.t >= s.film.end && s.rate > 0) s.t = s.film.start
    else if (s.t <= s.film.start && s.rate < 0) s.t = s.film.end
  }
  if (a === 'slower' || a === 'faster' || a.startsWith('rate')) {
    if (s.autoFilm && s.view === 'mission') s.rate = Math.sign(s.rate)
    s.autoFilm = false
  }
  if (a.startsWith('rate')) {
    s.rate = Math.sign(s.rate) * speeds[+a.slice(4)]
    s.play = true
    closePanel()
    return
  }
  if (a.startsWith('quality')) {
    s.quality = +a.slice(7)
    size()
    openPanel('settings')
    return
  }
  switch (a) {
    case 'home':
      if (s.view === 'body' && s.panel) closePanel()
      else select(s.focus, false)
      break
    case 'close':
      closePanel()
      break
    case 'hide':
      document.body.classList.toggle('clean')
      break
    case 'play':
      s.play = !s.play
      break
    case 'reverse':
      s.rate *= -1
      s.play = true
      break
    case 'slower':
    case 'faster':
      s.rate =
        Math.sign(s.rate) *
        speeds[
          clamp(
            speeds.indexOf(Math.abs(s.rate)) + (a === 'slower' ? -1 : 1),
            0,
            speeds.length - 1,
          )
        ]
      s.play = true
      break
    case 'now':
      s.t = Date.now()
      s.rate = 1
      s.play = true
      closePanel()
      break
    case 'zoneCZ':
    case 'zoneUTC':
      useUTC(a === 'zoneUTC')
      break
    case 'apply':
      if (!Number.isFinite(parseWall($('#when').value, s.t)))
        return toast('Zadejte platné datum')
      setTime(parseWall($('#when').value, s.t))
      s.play = false
      closePanel()
      break
    case 'reset':
      reset()
      break
    case 'in':
      zoom(0.64)
      break
    case 'out':
      zoom(1.7)
      break
    case 'overview':
    case 'inner':
      select(0, false, (a === 'inner' ? 323 : 6100) * (mobile() ? 1.33 : 1))
      s.tilt = 1.28
      break
    case 'trails':
    case 'labels':
      s[a] = !s[a]
      openPanel('settings')
      break
    default:
      if (!extraClick(a)) openPanel(a)
      return
  }
  if (s.panel === 'time') openPanel('time')
  update()
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('button')
  if (!b) return
  if (b.dataset.go) select(+b.dataset.go)
  else if (b.dataset.a) act(b.dataset.a)
})
let held = new Map(),
  moved = false
const gesture = () => {
  let [a, b] = held.values()
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}
function zoom(f) {
  transit = null
  s.zoom = clamp(
    s.zoom * f,
    s.view === 'body' ? 0.000001 : 0.015,
    s.view === 'body' ? 4e10 : 2e5,
  )
  update()
}
for (let canvas of [$('#space'), $('#sky')]) {
  canvas.onpointerdown = (e) => {
    held.set(e.pointerId, { x: e.clientX, y: e.clientY })
    canvas.setPointerCapture(e.pointerId)
    moved = false
  }
  canvas.onpointermove = (e) => {
    let a = held.get(e.pointerId)
    if (!a) return
    let len = gesture(),
      dx = e.clientX - a.x,
      dy = e.clientY - a.y
    a.x += dx
    a.y += dy
    if (len) {
      zoom(len / Math.max(1, gesture()))
      moved = true
      return
    }
    if (Math.abs(dx) + Math.abs(dy) > 1) moved = true
    transit = null
    if (!extraDrag(dx, dy)) {
      s.yaw -= dx * 0.006
      s.tilt = clamp(s.tilt + dy * 0.005, -1.76, 1.36)
    }
    refresh()
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    held.delete(e.pointerId)
    if (!moved) {
      if (document.body.classList.contains('clean')) act('hide')
      else if (s.panel) closePanel()
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY * 0.0019, -0.85, 0.85)))
  }
}
window.onkeydown = (e) => {
  if (s.view === 'landing') return
  if (e.key === 'Escape') {
    document.body.classList.remove('clean')
    closePanel()
    return
  }
  if (e.target.matches('input,textarea,select')) return
  let a = { ' ': 'play', h: 'hide', k: 'search', '+': 'in', '-': 'out' }[e.key]
  if (a) {
    e.preventDefault()
    act(a)
  }
}
let adaptive = 1,
  slow = 0,
  fast = 0
function size() {
  renderer.setPixelRatio(
    Math.max(
      0.5,
      adaptive * Math.min(2.2, s.quality * Math.min(1.65, devicePixelRatio)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  refresh()
}
window.onresize = size
let prev = performance.now(),
  count = 0,
  start = prev,
  uiTime = 0
function frame(now) {
  let dt = Math.min(8, Math.max(0, (now - prev) / 1000))
  prev = now
  if (s.play) {
    if (s.view === 'mission' && s.film && s.autoFilm)
      setTime(s.film.advance(s.t, dt * Math.sign(s.rate)))
    else setTime(s.t + dt * s.rate * 1000)
    if (s.t <= Date.parse('1900-01-02') || s.t >= Date.parse('2100-12-30')) {
      s.play = false
      update()
    }
  }
  if ((s.play && s.view === 'mission') || s.view === 'landing') {
    const target = mobile() ? 30 : 50
    slow = dt > 1.17 / target ? slow + 1 : Math.max(0, slow - 1)
    fast = dt < 0.9 / target ? fast + 1 : 0
    if (slow >= 7 && adaptive > 0.49) {
      adaptive = Math.max(0.48, adaptive * 0.8)
      slow = 0
      size()
    }
    if (fast >= 130 && adaptive < 1) {
      adaptive = Math.min(1, adaptive + 0.08)
      fast = 0
      size()
    }
  } else if (adaptive !== 1) {
    adaptive = 1
    slow = fast = 0
    size()
  }
  stepExtra(now, dt)
  if (dirty || transit || !window.ready || s.panel === 'tests') {
    dirty = false
    if (s.view === 'body') renderSpace(fly(shot(), now))
    else renderExtra(now)
    if (!s.first) s.first = performance.now()
    count++
  }
  if (now - uiTime > 190) {
    tickUI()
    uiTime = now
  }
  if (now - start >= 1100) {
    fps = (count * 1000) / (now - start)
    count = 0
    start = now
    window.ready = true
  }
  requestAnimationFrame(frame)
}
window.app = { s, act, flightStep, select, openPanel, update, refresh }
update()
requestAnimationFrame(frame)
