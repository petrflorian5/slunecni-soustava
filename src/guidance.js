import { gravity, rated, dry, integrate, outcome } from './dynamics'
const clip = (v, l, h) => Math.max(l, Math.min(v, h))

// Re-evaluate the steering law for *every* physics tick, both in rehearsal
// and in flight. No modification of position, velocity or landing results.
export function steer(q, plan) {
  const { target, altitude, braking, sink } = plan
  const d = target - q.x,
    r = Math.abs(d)
  const sign = Math.sign(d)
  // A braking envelope, smoothly handed over to proportional control.
  const desired = sign * Math.min(15, Math.sqrt(2 * braking * r), 0.31 * r)
  const ax = clip(
    0.94 * (desired - q.vx) + 1.62 * (0.95 * q.pitch + 0.28 * q.omega),
    -1.08,
    1.08,
  )
  // Keep room for braking and clear the rim on long traverses.
  const clearance = Math.max(
    0,
    Math.min(90, (r - 2) * 0.14),
    Math.abs(q.vx) * 1.62 - 0.45,
  )
  let v = clip(-0.43 - 0.072 * (q.y - altitude - clearance), -sink, 3)
  if ((r > 6 || Math.abs(q.vx) > 1) && q.h < 15)
    v = Math.max(v, (9 - q.h) * 0.7)
  const ay = clip(gravity + 1.12 * (v - q.vy), 0.77, 3.04)
  const pitch = clip(-Math.atan2(ax, ay), -0.53, 0.53)
  const thrust = ((dry + q.fuel) * ay) / (rated * Math.cos(q.pitch))
  return { pitch, thrust }
}
export function rehearse(q, plan, ground, dt = 1 / 60) {
  const state = { ...q },
    trail = [[q.x, q.y]]
  for (let i = 0; i < 165 / dt && !state.done; i++) {
    integrate(state, dt, steer(state, plan), ground)
    if (i % Math.round(0.8 / dt) === 0) trail.push([state.x, state.y])
  }
  trail.push([state.x, state.y])
  return { state, trail }
}
const unsafe = (q, x, ground) =>
  outcome({ ...q, x, pitch: 0, vx: 0, vy: 0 }, ground)
export function solve(q, requested, ground) {
  const blocked = unsafe(q, requested, ground).cause
  const candidates = []
  for (let distance = 0; distance <= 190 && candidates.length < 5; distance++) {
    for (let x of distance
      ? [requested - distance, requested + distance]
      : [requested]) {
      if (
        Math.abs(x) > 915 ||
        x > 438 ||
        candidates.some((v) => Math.abs(v - x) < 6)
      )
        continue
      if ([0, -1, 1].every((d) => unsafe(q, x + d, ground).ok))
        candidates.push(x)
    }
  }
  let best
  for (const x of candidates) {
    for (const [braking, sink] of [
      [0.45, 3.6],
      [0.6, 4.35],
      [0.38, 2.85],
    ]) {
      const plan = { target: x, altitude: ground(x), braking, sink }
      // A coarse pass rejects infeasible approaches. A candidate is only
      // offered after a separate run at the exact timestep of the live game.
      const trial = rehearse(q, plan, ground, 0.1).state
      if (!trial.done?.ok || Math.abs(trial.x - x) > 3 || trial.fuel < 1)
        continue
      const { state, trail } = rehearse(q, plan, ground)
      if (!state.done?.ok || Math.abs(state.x - x) > 2 || state.fuel < 1)
        continue
      if (!best || state.fuel > best.end.fuel)
        best = { ...plan, requested, blocked, end: state, trail }
    }
    if (best) break
  }
  return (
    best || {
      requested,
      blocked,
      reason: blocked || 'Chybí prostor nebo palivo pro bezpečný manévr',
    }
  )
}
