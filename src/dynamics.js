// Planar, west-east flight. SI units. NASA TN D-7143, pp. 7–8.
// Rated 10,500 lbf, operational FTP 92.5%, Isp at end of duty cycle 305 s.
export const gravity = 1.62,
  rated = 10500 * 4.44822161526,
  exhaust = 305 * 9.80665,
  dry = 7200,
  route = 103,
  degree = Math.PI / 180
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
export const reserve = (f) => (exhaust / gravity) * Math.log1p(f / dry)
export function initial(level, ground) {
  const fuel = [665, 550, 455][level],
    thrust = ((dry + fuel) * gravity) / rated
  return {
    level,
    x: 713,
    y: 150 + ground(713),
    vx: -15,
    vy: -2.7,
    fuel,
    thrust,
    lever: thrust,
    pitch: 0,
    omega: 0,
    age: 0,
    h: 150,
    done: false,
    velocity: -2.7,
  }
}
// Four pads projected onto the vertical flight plane, plus the belly clearance.
// Terrain supplies the same height field and estimated rocks as the rendered scene.
export function footprint(x, pitch, ground) {
  const s = Math.sin(pitch),
    c = Math.cos(pitch)
  let a = ground(x - 4.2 * c, 0),
    b = ground(x + 4.2 * c, 0),
    n = ground(x, -4.2),
    f = ground(x, 4.2),
    m = ground(x, 0) - 0.5
  const slope = Math.atan2(Math.max(a, b, n, f, m) - Math.min(a, b, n, f), 8.4)
  return { floor: Math.max(a + 4.2 * s, b - 4.2 * s, n, f, m), slope }
}
export function outcome(q, ground) {
  const { slope } = footprint(q.x, q.pitch, ground)
  const limits = [
    [2.4, 1.8, 11, 10],
    [1.8, 1.3, 8, 8],
    [1.2, 1, 6, 6],
  ][q.level]
  const cause =
    q.x >= 440 && q.x <= 665
      ? 'Kráter West a jeho okraj'
      : ground.rock?.(q.x)
        ? 'Balvan pod podvozkem'
        : slope > limits[3] * degree
          ? 'Příliš prudký svah'
          : Math.abs(q.pitch) > limits[2] * degree
            ? 'Velký náklon'
            : Math.abs(q.vy) > limits[0]
              ? 'Příliš tvrdý dopad'
              : Math.abs(q.vx) > limits[1]
                ? 'Velká boční rychlost'
                : ''
  return { slope: slope / degree, cause, ok: !cause }
}
export function throttle(u) {
  return u > 0.61 ? 0.925 : clamp(u, 0.1, 0.6)
}
export function command(q, keys, dt) {
  const vertical = Number(keys.has('up')) - Number(keys.has('down'))
  const tilt = Number(keys.has('left')) - Number(keys.has('right'))
  // Commanded attitude, not angular velocity. Releasing the controls requests level flight.
  const brake = keys.has('brake')
  let pitch = tilt * 0.46
  if (brake)
    pitch = clamp(0.19 * (q.vx - 1.6 * q.pitch - 0.65 * q.omega), -0.46, 0.46)
  const hover = ((dry + q.fuel) * gravity) / rated
  if (q.level === 2) {
    q.lever = clamp(q.lever + vertical * dt * 0.061, 0.1, 0.62)
    if (keys.has('trim')) q.lever = hover / Math.cos(q.pitch)
    return { pitch, thrust: throttle(q.lever) }
  }
  if (q.level === 1)
    q.velocity = clamp(q.velocity + vertical * dt * 1.35, -7, 4)
  else
    q.velocity =
      vertical > 0
        ? 1.75
        : vertical < 0
          ? -5
          : -Math.min(3.12, 0.42 + 0.058 * q.h)
  if (keys.has('trim')) q.velocity = 0
  const acceleration = clamp((q.velocity - q.vy) * 1.1, -0.96, 1.5)
  return {
    pitch,
    thrust: (hover * (1 + acceleration / gravity)) / Math.cos(q.pitch),
  }
}
export function integrate(q, dt, order, ground) {
  if (q.done) return
  // Simplified RCS torque from opposed 100 lbf jets, estimated inertia and arm.
  const limit = (4 * 445 * 2.15) / 24500
  let alpha = clamp(
    2.6 * (order.pitch - q.pitch) - 3.1 * q.omega,
    -limit,
    limit,
  )
  q.pitch += dt * (q.omega + 0.5 * alpha * dt)
  q.omega += alpha * dt
  q.thrust += (throttle(order.thrust) - q.thrust) * -Math.expm1(-dt / 0.24)
  const burn = Math.min(q.fuel, (q.thrust * rated * dt) / exhaust)
  const dv = exhaust * Math.log1p(burn / (dry + q.fuel - burn))
  q.fuel -= burn
  if (q.fuel <= 0) q.thrust = 0
  let dx = -Math.sin(q.pitch) * dv,
    dy = Math.cos(q.pitch) * dv - gravity * dt
  q.x += dt * (q.vx + 0.5 * dx)
  q.y += dt * (q.vy + 0.5 * dy)
  q.vx += dx
  q.vy += dy
  q.age += dt
  const floor = footprint(q.x, q.pitch, ground).floor
  q.h = Math.max(0, q.y - floor)
  if (q.h <= 0) {
    q.y = floor
    q.done = outcome(q, ground)
  } else if (Math.abs(q.x) > 933 || q.y > 520)
    q.done = { ok: false, cause: 'Mimo přistávací oblast', outside: true }
}
