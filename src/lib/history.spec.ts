import { dayKey, formatMinutes, recentWeeks, startOfWeek, summarize, weekOf } from "./history"

describe("history", () => {
  // Tuesday 15 December 2026
  const today = new Date(2026, 11, 15, 15, 30)
  const day = (minutes: number, sessions = 1) => ({ minutes, sessions })

  it("starts weeks on Monday", () => {
    expect(dayKey(startOfWeek(today))).toBe("2026-12-14")
    expect(dayKey(startOfWeek(new Date(2026, 11, 20)))).toBe("2026-12-14")
    // across a month and a clock change
    expect(dayKey(startOfWeek(new Date(2026, 10, 1)))).toBe("2026-10-26")
  })

  it("adds up a week's minutes and sessions", () => {
    const week = weekOf({ "2026-12-13": day(60), "2026-12-14": day(30, 2), "2026-12-15": day(10), "2026-12-21": day(5) }, today)
    expect(week.days.map(d => d.minutes)).toEqual([30, 10, 0, 0, 0, 0, 0])
    expect(week.minutes).toBe(40)
    expect(week.sessions).toBe(3)
  })

  it("lists recent weeks, or all of them", () => {
    expect(recentWeeks({}, today, 12)).toHaveLength(12)
    expect(recentWeeks({}, today)).toHaveLength(1)
    expect(recentWeeks({ "2026-11-30": day(5) }, today).map(w => w.key))
      .toEqual(["2026-11-30", "2026-12-07", "2026-12-14"])
  })

  it("sums up everything, with the streak of days up to today", () => {
    const log = {
      "2026-12-01": day(20),
      "2026-12-12": day(10),
      "2026-12-13": day(15, 2),
      "2026-12-14": day(25),
    }
    expect(summarize(log, today)).toEqual({
      minutes: 70, sessions: 5, activeDays: 4, streak: 3, bestDay: 25, bestWeek: 25,
    })
    // having sat today adds to it; a day missed breaks it
    expect(summarize({ ...log, "2026-12-15": day(5) }, today).streak).toBe(4)
    expect(summarize(log, new Date(2026, 11, 16)).streak).toBe(0)
    expect(summarize({}, today)).toEqual({ minutes: 0, sessions: 0, activeDays: 0, streak: 0, bestDay: 0, bestWeek: 0 })
  })

  it("shows lengths of time", () => {
    expect(formatMinutes(0)).toBe("0 min")
    expect(formatMinutes(45)).toBe("45 min")
    expect(formatMinutes(60)).toBe("1 h")
    expect(formatMinutes(150)).toBe("2 h 30 min")
  })
})
