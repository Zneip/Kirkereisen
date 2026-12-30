import { mowerSpeed } from './lawn.js'
const clamp = (n, max) => Math.min(max, Math.max(-max, n))
const axis = (n) => Math.sign(n) * Math.max(0, (Math.min(1, Math.abs(n)) - 0.13) / 0.87)

// The tractor points along local +Z. Its right is -X. Full lock makes a
// headland turn about one row wide. Reversing reverses the steering response.
function steerVehicle(v, dt, dx, dz, profile) {
  const side = axis(dx),
    throttle = -axis(dz)
  const steer = side * (0.48 + 0.52 * Math.abs(side))
  const lock = Math.abs(steer)
  const { speed, reverse, crawl, radius, turn, acceleration, brake } = profile
  const forward = speed - lock * (speed - crawl)
  const target = throttle < 0 ? throttle * reverse : Math.max(throttle * forward, lock * crawl)
  const braking = Math.sign(target) !== Math.sign(v.speed) || Math.abs(target) < Math.abs(v.speed)
  v.speed += clamp(target - v.speed, dt * (braking ? brake : acceleration))
  v.steering = -0.6 * steer
  v.angle -= steer * clamp(v.speed / radius, turn) * dt
}

const tractorControl = {
  speed: 5.35,
  reverse: 2.9,
  crawl: 2.63,
  radius: 1.23,
  turn: 2.15,
  acceleration: 9,
  brake: 16,
}
export function steerTractor(v, dt, dx, dz) {
  steerVehicle(v, dt, dx, dz, tractorControl)
}

// A U-turn now spans approximately one cutting width on either lawn.
const mowerControl = {
  speed: mowerSpeed,
  reverse: 2.1,
  crawl: 1.34,
  radius: 0.55,
  turn: 2.5,
  acceleration: 12,
  brake: 24,
}
export function steerMower(v, dt, dx, dz) {
  steerVehicle(v, dt, dx, dz, mowerControl)
  return [Math.sin(v.angle) * v.speed * dt, Math.cos(v.angle) * v.speed * dt]
}
