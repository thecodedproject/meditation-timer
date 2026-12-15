import { useMemo, useState } from "react"
import {
  addDays, dayKey, DayLog, formatMinutes, parseDayKey, recentWeeks, sessionsText,
  startOfWeek, summarize, weekOf,
} from "../lib/history"
import { DayBars, shortDate, WeekBars } from "./progress_charts"
import { go } from "./use_route"

const RECENT_WEEKS = 12

// HistoryView is meditation over time: any week day by day, recent weeks or every week,
// and totals
export function HistoryView({ log }: { log: DayLog }): JSX.Element {
  const today = new Date()
  const [range, setRange] = useState<"recent" | "all">("recent")
  const [selected, setSelected] = useState(() => dayKey(startOfWeek(today)))

  // worked out again on a new day too, should the page be left open past midnight
  const todayKey = dayKey(today)
  const allWeeks = useMemo(() => recentWeeks(log, today), [log, todayKey])
  const recent = useMemo(() => recentWeeks(log, today, RECENT_WEEKS), [log, todayKey])
  const shown = range == "all" && allWeeks.length > 1 ? allWeeks : recent
  const summary = summarize(log, today)

  const thisWeek = dayKey(startOfWeek(today))
  const earliest = allWeeks.length > recent.length ? allWeeks[0].key : recent[0].key
  const week = weekOf(log, parseDayKey(selected))
  const isThisWeek = week.key == thisWeek
  const step = (weeks: number) => setSelected(dayKey(addDays(week.start, 7 * weeks)))

  return (
    <div className="historyView">
      <button type="button" className="backLink" onClick={() => go({ screen: "timer" })}>← Timer</button>
      <h1>Your practice</h1>

      <section className="progressPanel">
        <div className="weekNav">
          <button type="button" className="iconButton" onClick={() => step(-1)} disabled={week.key <= earliest} aria-label="Week before">‹</button>
          <span className="weekNavTitle">
            <strong>{isThisWeek ? "This week" : `Week of ${shortDate(week.start)}`}</strong>
            <span>{shortDate(week.start)} – {shortDate(addDays(week.start, 6))}</span>
          </span>
          <button type="button" className="iconButton" onClick={() => step(1)} disabled={isThisWeek} aria-label="Week after">›</button>
        </div>
        <div className="weekTotal">
          <strong>{formatMinutes(week.minutes)}</strong>
          <span>{sessionsText(week.sessions)}</span>
        </div>
        <DayBars week={week} today={today} />
      </section>

      <section className="progressPanel">
        <div className="panelHead">
          <h2>Weeks</h2>
          <div className="segmented">
            <button type="button" className={range == "recent" ? "selected" : ""} onClick={() => setRange("recent")}>{RECENT_WEEKS} weeks</button>
            <button type="button" className={range == "all" ? "selected" : ""} onClick={() => setRange("all")}>All time</button>
          </div>
        </div>
        <WeekBars weeks={shown} selected={week.key} onSelect={setSelected} />
      </section>

      <section className="statGrid" aria-label="All time">
        <Stat value={formatMinutes(summary.minutes)} label="in all" />
        <Stat value={summary.sessions} label={summary.sessions == 1 ? "session" : "sessions"} />
        <Stat value={summary.activeDays} label={summary.activeDays == 1 ? "day meditated" : "days meditated"} />
        <Stat value={summary.streak} label={summary.streak == 1 ? "day streak" : "days in a row"} />
        <Stat value={formatMinutes(summary.bestDay)} label="best day" />
        <Stat value={formatMinutes(summary.bestWeek)} label="best week" />
      </section>
      <p className="hintText">A session counts once it has run to the end. Stopping one early leaves it out.</p>
    </div>
  )
}

function Stat({ value, label }: { value: number | string, label: string }): JSX.Element {
  return (
    <div className="stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}
