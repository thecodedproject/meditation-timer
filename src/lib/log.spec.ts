import { logSession, parseLog } from "./log"

describe("the log", () => {
  it("counts sessions and minutes by day", () => {
    let log = logSession({}, "2026-12-15", 20)
    log = logSession(log, "2026-12-15", 10)
    log = logSession(log, "2026-12-16", 5)
    expect(log).toEqual({
      "2026-12-15": { minutes: 30, sessions: 2 },
      "2026-12-16": { minutes: 5, sessions: 1 },
    })
  })

  it("keeps what is good of a damaged save", () => {
    expect(parseLog(null)).toEqual({})
    expect(parseLog("not json")).toEqual({})
    expect(parseLog("[1,2]")).toEqual({})
    expect(parseLog(JSON.stringify({
      "2026-12-15": { minutes: 20, sessions: 1 },
      "2026-12-16": { minutes: "lots", sessions: 2 },
      "2026-12-17": { minutes: 10, sessions: 0 },
      "yesterday": { minutes: 10, sessions: 1 },
      "2026-12-18": null,
    }))).toEqual({
      "2026-12-15": { minutes: 20, sessions: 1 },
      "2026-12-16": { minutes: 0, sessions: 2 },
    })
  })
})
