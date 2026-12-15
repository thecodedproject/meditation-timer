import { elapsedFraction, formatRemaining, isFinished, parseSession, remainingMs, startSession } from "./timer"

describe("timer", () => {
  const t0 = Date.UTC(2026, 11, 15, 7, 0)

  it("ends a fixed time after it starts, by the clock", () => {
    const s = startSession(t0, 20)
    expect(s.endAt - s.startAt).toBe(20 * 60_000)
    expect(isFinished(s, s.endAt - 1)).toBe(false)
    expect(isFinished(s, s.endAt)).toBe(true)
    // however late it is checked
    expect(isFinished(s, s.endAt + 3_600_000)).toBe(true)
    expect(remainingMs(s, s.endAt + 5)).toBe(0)
    expect(remainingMs(s, t0 + 90_000)).toBe(18.5 * 60_000)
  })

  it("can run its minutes as seconds", () => {
    const s = startSession(t0, 5, 1000)
    expect(s.endAt - s.startAt).toBe(5000)
    expect(s.minutes).toBe(5)
    // which makes it a test run, and it stays one when saved and read back
    expect(s.test).toBe(true)
    expect(startSession(t0, 5).test).toBe(false)
    expect(parseSession(JSON.stringify(s))?.test).toBe(true)
    expect(parseSession(JSON.stringify({ ...s, test: undefined }))?.test).toBe(false)
  })

  it("knows how far through it is", () => {
    const s = startSession(t0, 10)
    expect(elapsedFraction(s, t0 - 100)).toBe(0)
    expect(elapsedFraction(s, t0 + 5 * 60_000)).toBe(0.5)
    expect(elapsedFraction(s, s.endAt + 100)).toBe(1)
  })

  it("shows the time left", () => {
    expect(formatRemaining(20 * 60_000)).toBe("20:00")
    expect(formatRemaining(19 * 60_000 + 41_200)).toBe("19:42")
    expect(formatRemaining(400)).toBe("0:01")
    expect(formatRemaining(0)).toBe("0:00")
    expect(formatRemaining(-50)).toBe("0:00")
    expect(formatRemaining(65 * 60_000)).toBe("1:05:00")
  })

  it("reads back a saved session, or nothing for a bad one", () => {
    const s = startSession(t0, 15)
    expect(parseSession(JSON.stringify(s))).toEqual(s)
    expect(parseSession(null)).toBeUndefined()
    expect(parseSession("{nope")).toBeUndefined()
    expect(parseSession(JSON.stringify({ startAt: t0 }))).toBeUndefined()
    expect(parseSession(JSON.stringify({ startAt: t0, endAt: t0 - 1, minutes: 5 }))).toBeUndefined()
  })
})
