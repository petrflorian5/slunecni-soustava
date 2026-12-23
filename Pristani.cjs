const assert = require('node:assert/strict')
const build = require('esbuild').buildSync
const load = (name) => {
  const { outputFiles } = build({
    entryPoints: ['src/' + name + '.js'],
    bundle: true,
    format: 'cjs',
    write: false,
  })
  const m = { exports: {} }
  new Function('module', outputFiles[0].text)(m)
  return m.exports
}
const {
  command,
  integrate,
  initial,
  rated,
  exhaust,
  dry,
  gravity,
  outcome,
  throttle,
  reserve,
} = load('dynamics')
const ground = () => 0
const delta = 1 / 60
function simulate(q, seconds, order) {
  for (let i = 0; i < Math.round(seconds / delta) && !q.done; i++)
    integrate(q, delta, order(q), ground)
  return q
}
const near = (a, b, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, a + ' and ' + b)
let start = initial(0, ground)
let free = simulate({ ...start, fuel: 0 }, 2, () => ({ pitch: 0, thrust: 0.5 }))
near(free.y, start.y + 2 * start.vy - 2 * gravity)
near(free.vy, start.vy - 2 * gravity)
near(free.vx, start.vx)
assert.equal(free.thrust, 0)
const powered = simulate({ ...start, thrust: 0.43 }, 3, () => ({
  pitch: 0,
  thrust: 0.43,
}))
near(start.fuel - powered.fuel, (3 * 0.43 * rated) / exhaust)
near(
  powered.vy,
  start.vy +
    exhaust * Math.log((dry + start.fuel) / (dry + powered.fuel)) -
    3 * gravity,
)
assert.equal(throttle(0.7), 0.925)
assert.equal(throttle(0.02), 0.1)
assert.ok(reserve(455) > 60 && reserve(100) < 30)
for (const level of [0, 1, 2]) {
  let q = { ...initial(level, ground), x: 55, vy: -0.51, vx: 0.64 }
  assert.ok(outcome(q, ground).ok)
  for (let bad of [{ pitch: 0.36 }, { vy: -4 }, { vx: 5 }, { x: 550 }])
    assert.ok(!outcome({ ...q, ...bad }, ground).ok)
}
for (const brake of [false, true]) {
  let keys = new Set()
  let q = simulate({ ...start }, 130, (q) => {
    if (brake && q.age > 20) keys.add('brake')
    return command(q, keys, delta)
  })
  assert.equal(q.done.ok, brake)
  assert.ok(q.fuel < start.fuel && q.fuel > 0)
}
console.log(
  'OK · volný pád, raketová rovnice, řízení tahu, palivo, 3 úrovně, 2 sestupy',
)
const hoverFlight = { ...initial(2, ground), vx: 0, vy: 0 }
const hover = new Set(['trim'])
const expected = reserve(hoverFlight.fuel)
let warnings = [60, 30]
simulate(hoverFlight, expected + 2, (q) => {
  if (reserve(q.fuel) <= warnings[0])
    near(q.age, expected - warnings.shift(), 0.1)
  return command(q, hover, delta)
})
assert.deepEqual(warnings, [])
assert.equal(hoverFlight.fuel, 0)
assert.equal(hoverFlight.thrust, 0)
console.log('OK · doba visu, hranice 60 a 30 s, vyčerpání paliva')
const { solve, steer } = load('guidance')
const ridge = (x) => 0.2 * Math.sin(x / 5)
ridge.rock = (x) => Math.abs(x - 210) <= 5
for (const level of [0, 1, 2]) {
  for (const x of [558, 210, 73]) {
    const q = initial(level, ridge),
      before = { ...q }
    const choice = solve(q, x, ridge)
    assert.deepEqual(q, before)
    assert.ok(choice.end?.done?.ok)
    if (x === 558) assert.ok(choice.target <= 438)
    if (x === 210) assert.ok(Math.abs(choice.target - x) > 5)
    simulateOnRidge(q, choice)
    near(q.x, choice.end.x)
    near(q.age, choice.end.age)
    near(q.fuel, choice.end.fuel)
    near(q.vy, choice.end.vy)
    assert.ok(q.done.ok)
  }
}
function simulateOnRidge(q, choice) {
  for (let i = 0; i < 10000 && !q.done; i++)
    integrate(q, delta, steer(q, choice), ridge)
}
assert.equal(solve({ ...start, fuel: 0 }, 111, ground).end, undefined)
console.log('OK · devět předpovědí a sestupů, překážky, odmítnutí bez paliva')
