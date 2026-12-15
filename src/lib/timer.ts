// A meditation session, timed by the wall clock. Its start and end are fixed when it
// starts, so however rarely the page gets to check (a locked phone may only let it run
// now and then) it can never drift: it is over once the clock reaches the end.

export interface Session {
  startAt: number // ms since the epoch, as Date.now()
  endAt: number
  minutes: number // what it counts as on the tracker
  // a test run, its minutes shortened (?fast): it doesn't count on the tracker
  test: boolean
}

export const MINUTE_MS = 60_000

// startSession begins a session of `minutes` now; `unitMs` is how long a minute lasts,
// shortened only when testing, which makes it a test run
export function startSession(now: number, minutes: number, unitMs = MINUTE_MS): Session {
  return { startAt: now, endAt: now + minutes * unitMs, minutes, test: unitMs != MINUTE_MS }
}

export function remainingMs(session: Session, now: number): number {
  return Math.max(0, session.endAt - now)
}

export function isFinished(session: Session, now: number): boolean {
  return now >= session.endAt
}

// elapsedFraction is how far through it is, from 0 to 1
export function elapsedFraction(session: Session, now: number): number {
  const length = session.endAt - session.startAt
  return length <= 0 ? 1 : Math.min(1, Math.max(0, (now - session.startAt) / length))
}

// formatRemaining shows the time left as m:ss, or h:mm:ss from an hour; it counts the
// seconds up, so it shows 0:00 only once it is over
export function formatRemaining(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

// parseSession reads a session saved earlier, or undefined if there isn't a good one
export function parseSession(saved: string | null): Session | undefined {
  let raw: any
  try {
    raw = saved == null ? undefined : JSON.parse(saved)
  } catch {
    return undefined
  }
  const isNum = (v: unknown): v is number => typeof v == "number" && isFinite(v)
  if (raw == null || typeof raw != "object"
    || !isNum(raw.startAt) || !isNum(raw.endAt) || !isNum(raw.minutes)
    || raw.endAt < raw.startAt || raw.minutes <= 0) {
    return undefined
  }
  return { startAt: raw.startAt, endAt: raw.endAt, minutes: Math.round(raw.minutes), test: raw.test === true }
}
