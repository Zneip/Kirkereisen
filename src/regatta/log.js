// Best elapsed hundredths for one complete lap of Ytterøy.
export function bestRegatta(...times) {
  const valid = times.filter((t) => Number.isSafeInteger(t) && t >= 5000 && t <= 8640000)
  return valid.length ? Math.min(...valid) : 0
}
