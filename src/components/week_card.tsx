import { dayKey, dayTotal, DayLog, formatMinutes, sessionsText, weekOf } from "../lib/history"
import { DayBars } from "./progress_charts"
import { go } from "./use_route"

// WeekCard is this week under the timer; it opens the full history
export function WeekCard({ log }: { log: DayLog }): JSX.Element {
  const today = new Date()
  const week = weekOf(log, today)
  const todays = dayTotal(log, dayKey(today))
  return (
    <button type="button" className="weekCard" onClick={() => go({ screen: "history" })}>
      <span className="weekCardHead">
        <span className="weekCardTitle">This week</span>
        <span className="weekCardCount">
          <strong>{formatMinutes(week.minutes)}</strong> <span aria-hidden="true">›</span>
        </span>
      </span>
      <DayBars week={week} today={today} />
      <span className="weekCardNote">
        {todays.sessions == 0
          ? "Nothing yet today"
          : `Today: ${formatMinutes(todays.minutes)} · ${sessionsText(todays.sessions)}`}
      </span>
    </button>
  )
}
