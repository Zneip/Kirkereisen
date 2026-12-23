import { christmas } from './timber.js'
import { christmasOpen, churchTrees } from './christmas.js'

// C. E. F. Weyse, 1833. Du grønne, glitrende tre, god dag.
// E-flat, 6/8. Each pair is a MIDI note and a duration in sixteenths.
const verse = [
  [58,2],
  [67,4],[63,2],[68,3],[67,1],[65,2],
  [70,3],[72,1],[70,2],[67,4],[63,2],
  [72,4],[70,2],[70,3],[68,1],[67,2],
  [65,4],[60,2],[63,2],[62,2],[58,2],
  [67,4],[63,2],[68,3],[67,1],[65,2],
  [70,4],[67,2],[65,4],[70,2],
  [72,4],[63,2],[62,2],[65,2],[70,2],
  [70,2],[74,2],[72,2],[72,2],[70,2],[58,2],
  [62,4],[63,2],[67,2],[65,2],[64,2],
  [65,4],[67,2],[70,2],[68,2],[65,2],
  [67,4],[67,2],[67,3],[68,1],[67,2],
  [67,4],[68,2],[72,2],[70,2],[68,2],
  [67,6],[65,6], [70,10],[63,2],
  [67,6],[65,6], [63,10],
]

// A single music box follows the nearest tree. Schedule a short window on
// the audio clock, independent of frame rate, with silence between verses.
export function musicBox(output, partial, target) {
  let index = 0, next = 0, volume = 0, left = -Infinity
  return (time, [x,z], plots, now) => {
    let distance = 8
    if (plots && christmasOpen(now)) for (const { tree: [a,b] } of churchTrees)
      distance = Math.min(distance, Math.hypot(a-x,b-z))
    if (plots) for (const [a,b,,kind] of plots)
      if (kind === christmas) distance = Math.min(distance, Math.hypot(a-x,b-z))
    const gain = Math.min(1, (8-distance) / 4.5)
    if (gain !== volume) {
      target(output.gain, gain, gain ? 0.13 : 0.07)
      if (!gain) left = time
      else if (!volume && time - left > 1.5) {
        index = 0
        next = time + 0.08
      }
      volume = gain
    }
    if (!gain) return
    next = Math.max(time, next)
    while (next < time + 0.25) {
      const [key, beats] = verse[index++]
      const f = 440 * 2 ** ((key + 12 - 69) / 12)
      const delay = next - time, length = 1.18 + beats * 0.15
      partial(f, 0.069, length, delay, output)
      partial(f * 2.006, 0.018, 0.67, delay, output)
      partial(f * 3.02, 0.008, 0.34, delay, output)
      if (beats >= 4) partial(f / 2, 0.023, length, delay + 0.014, output)
      next += beats * 0.152 // 66 dotted quarter notes per minute in 6/8
      if (index === verse.length) {
        index = 0
        next += 9
      }
    }
  }
}
