// The record of finished sessions, and the session in progress, kept in the browser
// between visits. The one in progress is kept so that if the phone closes the page while
// it runs, it still counts when the page is opened again after it would have ended.

import { DAY_KEY, DayLog } from "./history"
import { parseSession, Session } from "./timer"

const LOG_KEY = "meditation.log"
const RUNNING_KEY = "meditation.running"

export function parseLog(saved: string | null): DayLog {
  let raw: any
  try {
    raw = saved == null ? {} : JSON.parse(saved)
  } catch {
    return {}
  }
  const log: DayLog = {}
  if (raw == null || typeof raw != "object") {
    return log
  }
  const count = (v: unknown) => typeof v == "number" && isFinite(v) && v > 0 ? Math.round(v) : 0
  for (const [key, day] of Object.entries<any>(raw)) {
    if (DAY_KEY.test(key) && day != null && typeof day == "object") {
      const sessions = count(day.sessions)
      if (sessions > 0) {
        log[key] = { minutes: count(day.minutes), sessions }
      }
    }
  }
  return log
}

// logSession counts one more session of `minutes` on the given day
export function logSession(log: DayLog, day: string, minutes: number): DayLog {
  const old = log[day] ?? { minutes: 0, sessions: 0 }
  return { ...log, [day]: { minutes: old.minutes + minutes, sessions: old.sessions + 1 } }
}

// storage can be missing or blocked (a private window, say), in which case nothing is
// remembered
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | undefined) {
  try {
    if (value == undefined) {
      window.localStorage.removeItem(key)
    } else {
      window.localStorage.setItem(key, value)
    }
  } catch {
    // not remembered
  }
}

export const loadLog = (): DayLog => parseLog(read(LOG_KEY))
export const saveLog = (log: DayLog) => write(LOG_KEY, JSON.stringify(log))

export const loadRunning = (): Session | undefined => parseSession(read(RUNNING_KEY))
export const saveRunning = (session: Session) => write(RUNNING_KEY, JSON.stringify(session))
export const clearRunning = () => write(RUNNING_KEY, undefined)
