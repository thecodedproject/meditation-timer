// The timer's settings, and remembering them from one visit to the next.

export const THEMES = ["light", "dark"] as const
export type Theme = typeof THEMES[number]

export const MIN_MINUTES = 5
export const MAX_MINUTES = 120
export const STEP_MINUTES = 5

export interface Settings {
  minutes: number
}

export const DEFAULT_SETTINGS: Settings = {
  minutes: 10,
}

const SETTINGS_KEY = "meditation.settings"
const THEME_KEY = "meditation.theme"

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

// clampMinutes keeps a duration to a whole number of steps within the range allowed
export function clampMinutes(minutes: number): number {
  return clamp(Math.round(minutes / STEP_MINUTES) * STEP_MINUTES, MIN_MINUTES, MAX_MINUTES)
}

// parseSettings reads settings saved earlier, keeping whatever of them is still good and
// taking the default for the rest, so a missing or damaged save never breaks the page
export function parseSettings(saved: string | null): Settings {
  let raw: any
  try {
    raw = saved == null ? {} : JSON.parse(saved)
  } catch {
    raw = {}
  }
  if (raw == null || typeof raw != "object") {
    raw = {}
  }
  const ok = typeof raw.minutes == "number" && isFinite(raw.minutes)
  return {
    minutes: ok ? clampMinutes(raw.minutes) : DEFAULT_SETTINGS.minutes,
  }
}

// storage can be missing or blocked (a private window, say), in which case settings just
// aren't remembered
export function loadSettings(): Settings {
  try {
    return parseSettings(window.localStorage.getItem(SETTINGS_KEY))
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // not remembered
  }
}

// the theme chosen on an earlier visit, or else whichever the device is set to
export function loadTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    if ((THEMES as readonly (string | null)[]).includes(stored)) {
      return stored as Theme
    }
  } catch {
    // fall through
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export const THEME_COLOURS: Record<Theme, string> = { light: "#f6f4ef", dark: "#121413" }

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLOURS[theme])
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // not remembered
  }
}
