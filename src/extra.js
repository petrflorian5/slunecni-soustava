import { playLanding, flightStep, renderLanding } from './landing'
export { flightStep }
import { credits } from './sources'
import { testsPanel, openTest, renderTest, farthest, debugStats } from './tests'
import { state as s, bodies as B } from './data'
import { labPanel, experiment, eclipseT } from './lab'
import {
  $,
  panel,
  btn,
  row,
  pair,
  chip,
  hour,
  dateString,
  dateTime,
  toast,
  refresh,
  closePanel,
  reset,
  update,
  icon,
  mobile,
  select,
} from './main'
import {
  skyPanel,
  openSky,
  skyDraw,
  issPanel,
  tlePanel,
  saveTle,
  predict,
  epoch,
  check,
} from './sky'
import {
  flightKey,
  precision,
  openMission,
  openLocal,
  missionPanel,
  eventPanel,
  jumpBy,
  chase,
  stepMission,
  renderMission,
} from './missions'
export function panelExtra(a) {
  switch (a) {
    case 'landing':
      return playLanding()
    case 'precision':
      return precision()
    case 'sources':
      return credits()
    case 'tests':
      return testsPanel()
    case 'farthest':
      return farthest()
    case 'lab':
      return labPanel()
    case 'stampshadow':
      s.t = eclipseT + 60000 * Number($('#v0').value)
      s.play = false
      return openTest(5, s.t)
    case 'missions':
      return missionPanel()
    case 'sky':
      return skyPanel()
    case 'map':
      return openSky()
    case 'iss':
      return issPanel()
    case 'tle':
      return tlePanel()
    case 'savetle':
    case 'basetle':
      return saveTle(a === 'basetle')
    case 'epoch':
      s.t = epoch()
      s.play = false
      return issPanel()
    case 'predict':
      return predict()
    case 'issnow':
      return openMission(4)
    case 'proof': {
      let sol = check()
      console.log(JSON.stringify(sol))
      panel(
        'pass',
        'Kontrola přeletů',
        '<p>22. 12. 2026 · UTC · původní TLE<br>Stejné souřadnice, výška 0 m, geometrický obzor 0°. Skyfield a python-sgp4 proti satellite.js. Uvedena je největší absolutní odchylka.</p>' +
          sol
            .map(([n, count, d]) =>
              pair(n + ' · ' + count + ' časů', d.toFixed(3) + ' s'),
            )
            .join('') +
          row('iss', 'Přelety ISS'),
      )
      return
    }
    case 'eagle':
      return openLocal(0)
    case 'bolt':
      return openLocal(1)
    case 'longflight':
      return openLocal(2)
    case 'flightpause':
      return flightKey()
    case 'chase':
      return chase()
    case 'prev':
      return jumpBy(-1)
    case 'next':
      return jumpBy(1)
  }
}
export function extraClick(a) {
  if (/^test[0-9]/.test(a)) {
    openTest(+a.slice(4))
    return true
  }
  if (a.startsWith('experiment')) {
    experiment(...a.slice(10).split('_').map(Number))
    return true
  }
  if (a.startsWith('events')) eventPanel(+a.slice(6))
  else if (a.startsWith('jump'))
    openMission(...a.slice(4).split('_').map(Number))
  else if (a.startsWith('pass')) {
    s.t = +a.slice(4)
    s.play = false
    openSky()
  } else return false
  return true
}
export function renderExtra(now) {
  if (s.view === 'landing') return renderLanding()
  if (s.view === 'test') renderTest(now)
  else if (s.view === 'skyview') skyDraw()
  else renderMission(now)
}
export function stepExtra(now, dt) {
  if (s.view === 'landing') return flightStep(dt)
  stepMission(now)
}
export function extraDrag(dx, dy) {
  if (s.view === 'skyview') return true
}
window.stats = debugStats
