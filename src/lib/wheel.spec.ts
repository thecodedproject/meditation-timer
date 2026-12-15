import { itemLook, moveWheelDrag, rubberBand, settleDuration, settlePos, settleTarget, startWheelDrag, velocity } from "./wheel"

describe("the minutes wheel", () => {
  it("turns a step for each so many pixels, sliding up turning it up", () => {
    let d = startWheelDrag(3, 400)
    d = moveWheelDrag(d, 300, 50)
    expect(d.raw).toBe(5)
    d = moveWheelDrag(d, 375, 50)
    expect(d.raw).toBe(3.5)
  })

  it("gives only a little past either end", () => {
    expect(rubberBand(4.2, 23)).toBe(4.2)
    expect(rubberBand(-1, 23)).toBeCloseTo(-0.3)
    expect(rubberBand(-100, 23)).toBeGreaterThan(-0.6)
    expect(rubberBand(30, 23)).toBeLessThan(23.6)
    expect(rubberBand(23.5, 23)).toBeGreaterThan(23)
  })

  it("measures how fast it was turning at the end", () => {
    expect(velocity([])).toBe(0)
    expect(velocity([{ t: 0, pos: 1 }])).toBe(0)
    // an old move long before is left out
    expect(velocity([{ t: 0, pos: 0 }, { t: 500, pos: 2 }, { t: 550, pos: 3 }, { t: 600, pos: 4 }])).toBeCloseTo(0.02)
    // held still a while before letting go, it isn't turning at all
    expect(velocity([{ t: 500, pos: 2 }, { t: 550, pos: 3 }, { t: 600, pos: 4 }, { t: 900, pos: 4 }])).toBe(0)
    // let go straight away, it still is
    expect(velocity([{ t: 500, pos: 2 }, { t: 550, pos: 3 }, { t: 600, pos: 4 }, { t: 610, pos: 4 }])).toBeGreaterThan(0.01)
  })

  it("comes to rest on a whole step, further when flung, never past the ends", () => {
    expect(settleTarget(4.4, 0, 23)).toBe(4)
    expect(settleTarget(4.6, 0, 23)).toBe(5)
    expect(settleTarget(4, 0.02, 23)).toBe(9)
    expect(settleTarget(4, -0.02, 23)).toBe(0)
    expect(settleTarget(20, 0.1, 23)).toBe(23)
    expect(settleTarget(-0.3, 0, 23)).toBe(0)
  })

  it("eases to rest", () => {
    const duration = settleDuration(2, 6)
    expect(settlePos(2, 6, 0, duration)).toBe(2)
    expect(settlePos(2, 6, duration / 2, duration)).toBeGreaterThan(4)
    expect(settlePos(2, 6, duration, duration)).toBe(6)
    expect(settleDuration(2, 20)).toBeGreaterThan(duration)
  })

  it("draws the middle value full size and those around it smaller and fainter", () => {
    const mid = itemLook(0)
    expect(mid).toEqual({ y: 0, scale: 1, opacity: 0.98 })
    const below = itemLook(1)
    const above = itemLook(-1)
    expect(below.y).toBeGreaterThan(0)
    expect(above.y).toBeCloseTo(-below.y)
    expect(below.scale).toBeLessThan(0.6)
    expect(itemLook(2).opacity).toBeLessThan(below.opacity)
  })
})
