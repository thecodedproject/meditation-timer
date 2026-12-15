import { clampMinutes, DEFAULT_SETTINGS, parseSettings } from "./settings"

describe("settings", () => {
  it("keeps the length to steps of five within range", () => {
    expect(clampMinutes(20)).toBe(20)
    expect(clampMinutes(22)).toBe(20)
    expect(clampMinutes(23)).toBe(25)
    expect(clampMinutes(0)).toBe(5)
    expect(clampMinutes(500)).toBe(120)
  })

  it("reads saved settings, falling back to the defaults", () => {
    expect(parseSettings(JSON.stringify({ minutes: 45 }))).toEqual({ minutes: 45 })
    expect(parseSettings(JSON.stringify({ minutes: 47 }))).toEqual({ minutes: 45 })
    expect(parseSettings(JSON.stringify({ minutes: "x" }))).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings("{")).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
  })
})
