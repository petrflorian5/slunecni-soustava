// Keep UTC milliseconds internally, even for the two repeated hours in autumn.
let universal = false
const prague = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Prague',
  timeZoneName: 'longOffset',
  hour: '2-digit',
})
let last, shift
function offset(t) {
  if (universal) return 0
  const key = Math.floor(t / 3600000)
  if (key !== last) {
    const zone = prague
      .formatToParts(t)
      .find((x) => x.type === 'timeZoneName').value
    const [h, m = 0] = zone.slice(3).split(':').map(Number)
    last = key
    shift = (h * 60 + Math.sign(h) * m) * 60000
  }
  return shift
}
export function useUTC(on) {
  universal = on
}
export const zone = (t) =>
  universal
    ? 'UTC'
    : offset(t) === 7200000
      ? 'SELČ'
      : offset(t) === 3600000
        ? 'SEČ'
        : 'Praha'
export function wall(t) {
  return new Date(t + offset(t)).toISOString().slice(0, 19)
}
export function parseWall(text, current) {
  const t = Date.parse(text + 'Z')
  if (!Number.isFinite(t)) return NaN
  for (const d of [offset(current), offset(t - 86400000), offset(t + 86400000)])
    if (offset(t - d) === d) return t - d
  return NaN
}
