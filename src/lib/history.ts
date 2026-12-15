// Meditation over time: the minutes sat and sessions finished each day, gathered into
// weeks (Monday to Sunday, in local time).

export interface DayTotal {
  minutes: number
  sessions: number
}

// by local day ("2026-12-15")
export type DayLog = Record<string, DayTotal>

export interface Day extends DayTotal {
  key: string
  date: Date
}

export interface Week extends DayTotal {
  key: string // the Monday's day key
  start: Date
  days: Day[] // Monday first
}

const pad = (n: number) => String(n).padStart(2, "0")

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d)
}

// counting in calendar days rather than milliseconds keeps clock changes out of it
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function startOfWeek(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7))
}

export function dayTotal(log: DayLog, key: string): DayTotal {
  return log[key] ?? { minutes: 0, sessions: 0 }
}

export function weekOf(log: DayLog, date: Date): Week {
  const start = startOfWeek(date)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i)
    const key = dayKey(d)
    return { key, date: d, ...dayTotal(log, key) }
  })
  return {
    key: dayKey(start),
    start,
    days,
    minutes: days.reduce((sum, d) => sum + d.minutes, 0),
    sessions: days.reduce((sum, d) => sum + d.sessions, 0),
  }
}

// the weeks running up to and including this one, oldest first: `count` of them, or with
// no count every week back to the first with a session in it
export function recentWeeks(log: DayLog, today: Date, count?: number): Week[] {
  const last = startOfWeek(today)
  let first = addDays(last, -7 * ((count ?? 1) - 1))
  if (count == undefined) {
    const earliest = Object.keys(log).filter(k => log[k].sessions > 0).sort()[0]
    if (earliest != undefined && parseDayKey(earliest) < first) {
      first = startOfWeek(parseDayKey(earliest))
    }
  }
  const weeks: Week[] = []
  for (let w = first; w <= last; w = addDays(w, 7)) {
    weeks.push(weekOf(log, w))
  }
  return weeks
}

export interface Summary {
  minutes: number
  sessions: number
  activeDays: number
  streak: number // days in a row with a session, up to today
  bestDay: number // minutes
  bestWeek: number // minutes
}

// summarize sums up the whole log
export function summarize(log: DayLog, today: Date): Summary {
  const days = Object.values(log)
  const weeks = recentWeeks(log, today)
  // today isn't over, so not having sat yet doesn't break the streak
  let day = today
  if (dayTotal(log, dayKey(day)).sessions == 0) {
    day = addDays(day, -1)
  }
  let streak = 0
  while (dayTotal(log, dayKey(day)).sessions > 0) {
    streak++
    day = addDays(day, -1)
  }
  return {
    minutes: days.reduce((sum, d) => sum + d.minutes, 0),
    sessions: days.reduce((sum, d) => sum + d.sessions, 0),
    activeDays: days.filter(d => d.sessions > 0).length,
    streak,
    bestDay: Math.max(0, ...days.map(d => d.minutes)),
    bestWeek: Math.max(0, ...weeks.map(w => w.minutes)),
  }
}

// formatMinutes shows a length of time: "45 min", "1 h", "2 h 30 min"
export function formatMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`
  }
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m == 0 ? `${h} h` : `${h} h ${m} min`
}

export function sessionsText(n: number): string {
  return `${n} session${n == 1 ? "" : "s"}`
}
