// Point mass in still air. Positions in Kirkereisen coordinates, speeds in m/s,
// angles in radians. North = -Z. One isotropic scale preserves the glide ratio.
export const scale = 0.69
const g = 9.81,
  mass = 102,
  area = 15.2,
  density = 1.18
const pressure = (0.5 * density * area) / mass
const polar = (cl) => 0.027 + 0.062 * cl * cl
const trimCL = 0.8,
  slope = 4.65,
  offset = 0.24
const glide = -Math.atan(polar(trimCL) / trimCL)
export const trimSpeed = Math.sqrt((g * Math.cos(glide)) / (pressure * trimCL))
export const trimSlope = Math.tan(glide)
const neutral = glide + (trimCL - offset) / slope
export const clamp = (x, low, high) => Math.max(low, Math.min(high, x))
export const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function launch(route) {
  return {
    ...route.start,
    speed: route.start.speed ?? trimSpeed,
    pitch: neutral,
    gamma: glide,
    bank: 0,
    stall: false,
    recovery: false,
  }
}

// Stick deflection trims the pitch attitude, not the vertical velocity. As the
// flight path catches up, incidence changes. A bank redirects lift sideways.
export function glideStep(s, side, pull, dt) {
  const v = s.speed
  const desiredBank = clamp(side, -1, 1) * 0.71
  s.bank += (desiredBank - s.bank) * (1 - Math.exp(-dt * 3.45))
  const stick = clamp(pull, -1, 1)
  // A stalled flex wing pitches down. Unload it until airspeed returns.
  if (v < 8.95 || s.pitch - s.gamma > 0.248) s.recovery = true
  if (s.recovery && v > 10.6 && s.pitch - s.gamma < 0.19) s.recovery = false
  const demand = neutral + stick * (stick > 0 ? 0.33 : 0.41)
  const target = s.recovery ? Math.min(demand, s.gamma + 0.102, -0.14) : demand
  s.pitch += (target - s.pitch) * (1 - Math.exp(-dt * (s.recovery ? 7 : 3.7)))
  const alpha = s.pitch - s.gamma,
    critical = 0.235
  const separated = Math.max(0, alpha - critical)
  const cl = clamp(offset + slope * Math.min(alpha, critical) - 3.35 * separated, -0.39, 1.34)
  const cd = polar(cl) + Math.min(0.6, separated * 1.15) + Math.max(0, -alpha - 0.09) * 0.23
  const lift = pressure * v * v * cl,
    drag = pressure * v * v * cd
  const cos = Math.cos(s.gamma)
  s.stall = s.recovery || alpha > critical
  s.speed = Math.max(0.01, v - dt * (drag + g * Math.sin(s.gamma)))
  s.gamma = clamp(s.gamma + (dt * (lift * Math.cos(s.bank) - g * cos)) / v, -1.37, 1.37)
  s.yaw += (dt * lift * Math.sin(s.bank)) / (v * cos)
  const step = dt * scale * s.speed,
    length = step * Math.cos(s.gamma)
  s.x += Math.sin(s.yaw) * length
  s.z -= Math.cos(s.yaw) * length
  s.y += Math.sin(s.gamma) * step
}
