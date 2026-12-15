// The maths of the minutes wheel. Its position is a step index, 0 for the smallest value,
// and fractional while it turns. Dragged, it follows the finger and gives a little at
// either end; let go, it carries on in the direction it was flung and settles on a whole
// step.

export interface WheelDrag {
  // the position as dragged, before the ends give
  raw: number
  lastY: number
}

export function startWheelDrag(pos: number, y: number): WheelDrag {
  return { raw: pos, lastY: y }
}

// moveWheelDrag follows the finger to `y`; moving up turns to higher values
export function moveWheelDrag(drag: WheelDrag, y: number, pxPerStep: number): WheelDrag {
  return { raw: drag.raw + (drag.lastY - y) / pxPerStep, lastY: y }
}

// rubberBand lets a position past either end go only a little way, harder the further
// it's pulled, never as much as a step
export function rubberBand(raw: number, max: number): number {
  const give = (over: number) => (0.6 * over) / (1 + over)
  if (raw < 0) {
    return -give(-raw)
  }
  if (raw > max) {
    return max + give(raw - max)
  }
  return raw
}

export interface Sample {
  t: number // ms
  pos: number
}

// velocity is how fast the wheel was turning at the end of a drag, in steps per ms,
// from the moves in the last `windowMs`
export function velocity(samples: Sample[], windowMs = 100): number {
  if (samples.length < 2) {
    return 0
  }
  const last = samples[samples.length - 1]
  let first = last
  for (let i = samples.length - 2; i >= 0 && last.t - samples[i].t <= windowMs; i--) {
    first = samples[i]
  }
  const dt = last.t - first.t
  return dt <= 0 ? 0 : (last.pos - first.pos) / dt
}

// settleTarget is the whole step the wheel comes to rest on when let go at `pos`
// turning at `v` steps a ms: on as far as it would coast, within the ends
export function settleTarget(pos: number, v: number, max: number, coastMs = 250): number {
  return Math.min(max, Math.max(0, Math.round(pos + v * coastMs)))
}

// settleDuration is how long the wheel takes to come to rest, longer the further it goes
export function settleDuration(from: number, to: number): number {
  return Math.min(700, 180 + 90 * Math.sqrt(Math.abs(to - from)))
}

export function easeOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return 1 - Math.pow(1 - c, 3)
}

// settlePos is where the wheel is `elapsed` ms into coming to rest from `from` to `to`
export function settlePos(from: number, to: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) {
    return to
  }
  return from + (to - from) * easeOutCubic(elapsed / duration)
}

export interface ItemLook {
  y: number // in em of the wheel's font size, from the middle; down is positive
  scale: number
  opacity: number
}

// itemLook places the value `d` steps from the middle as if on a drum seen side on: the
// one in the middle full size, those either side smaller and fainter, crowding together
// as they turn away
export function itemLook(d: number): ItemLook {
  const a = Math.abs(d)
  return {
    y: Math.sign(d) * 0.95 * Math.tanh(a * 0.8),
    scale: 0.3 + 0.7 * Math.exp(-1.5 * a * a),
    opacity: Math.max(0, Math.exp(-0.75 * a * a) - 0.02),
  }
}
