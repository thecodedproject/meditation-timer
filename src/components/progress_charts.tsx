import { dayKey, formatMinutes, sessionsText, Week } from "../lib/history"
import "./progress.css"

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]

export function shortDate(date: Date): string {
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" })
}

// DayBars shows a week's minutes day by day, the minutes over each day that has any
export function DayBars({ week, today }: { week: Week, today: Date }): JSX.Element {
  const todayKey = dayKey(today)
  const max = Math.max(20, ...week.days.map(d => d.minutes))
  return (
    <div
      className="dayBars"
      role="img"
      aria-label={week.days.map(d => `${d.date.toLocaleDateString(undefined, { weekday: "long" })} ${formatMinutes(d.minutes)}`).join(", ")}
    >
      {week.days.map((d, i) => {
        const future = d.key > todayKey
        return (
          <div
            key={d.key}
            className={`dayBar${d.key == todayKey ? " today" : ""}${future ? " future" : ""}`}
            title={`${d.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}: ${formatMinutes(d.minutes)}, ${sessionsText(d.sessions)}`}
          >
            <div className="dayBarPlot">
              {d.minutes > 0 && <span className="dayBarValue">{d.minutes}</span>}
              <span className="dayBarFill" style={{ height: `${(d.minutes / max) * 100}%` }} />
            </div>
            <span className="dayBarLabel">{DAY_LETTERS[i]}</span>
          </div>
        )
      })}
    </div>
  )
}

interface WeekBarsProps {
  weeks: Week[]
  selected: string
  onSelect: (key: string) => void
}

// WeekBars shows a run of weeks' minutes; picking a week shows its days
export function WeekBars({ weeks, selected, onSelect }: WeekBarsProps): JSX.Element {
  const max = Math.max(60, ...weeks.map(w => w.minutes)) * 1.05
  return (
    <div className="weekChart">
      <div className="weekPlot" style={{ gap: weeks.length > 30 ? 2 : 6 }}>
        {weeks.map(w => {
          const text = `Week of ${shortDate(w.start)}: ${formatMinutes(w.minutes)}, ${sessionsText(w.sessions)}`
          return (
            <button
              key={w.key}
              type="button"
              className={`weekBar${w.key == selected ? " selected" : ""}`}
              onClick={() => onSelect(w.key)}
              title={text}
              aria-label={text}
              aria-pressed={w.key == selected}
            >
              <span className="weekBarFill" style={{ height: `${(w.minutes / max) * 100}%` }} />
            </button>
          )
        })}
      </div>
      <div className="weekAxis">
        <span>{shortDate(weeks[0].start)}</span>
        <span>{weeks.length > 1 ? "This week" : ""}</span>
      </div>
    </div>
  )
}
