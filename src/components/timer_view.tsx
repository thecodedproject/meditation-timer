import { useEffect, useState } from "react"
import { clampMinutes, MAX_MINUTES, MIN_MINUTES, STEP_MINUTES } from "../lib/settings"
import { elapsedFraction, formatRemaining, remainingMs, Session } from "../lib/timer"
import { HoldButton } from "./hold_button"
import { MinuteWheel } from "./minute_wheel"
import "./timer_view.css"

interface Props {
  minutes: number
  onChange: (minutes: number) => void
  running?: Session
}

// TimerView is the length of the session on a wheel with − and + either side, and once
// it is running, the time left, counted down from the wall clock
export function TimerView({ minutes, onChange, running }: Props): JSX.Element {
  return (
    <div className="timerView">
      {running == undefined
        ? (
          <div className="timerSet">
            <HoldButton
              className="timerStep"
              label="Shorter"
              onStep={() => onChange(clampMinutes(minutes - STEP_MINUTES))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
            </HoldButton>
            <MinuteWheel
              value={minutes}
              min={MIN_MINUTES}
              max={MAX_MINUTES}
              step={STEP_MINUTES}
              label="Length of the meditation, in minutes"
              onChange={onChange}
            />
            <HoldButton
              className="timerStep"
              label="Longer"
              onStep={() => onChange(clampMinutes(minutes + STEP_MINUTES))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14 M12 5v14" /></svg>
            </HoldButton>
          </div>
        )
        : <Countdown session={running} />}
      <div className="timerUnit">{running == undefined ? "MIN" : `OF ${running.minutes} MIN`}</div>
    </div>
  )
}

// Countdown shows the time left in a ring that empties as it goes. It is worked out
// afresh from the clock each time, so it is right as soon as the page is seen again.
function Countdown({ session }: { session: Session }): JSX.Element {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])

  const left = remainingMs(session, now)
  const done = elapsedFraction(session, now)
  const r = 46
  const circumference = 2 * Math.PI * r
  return (
    <div className="countdown" role="timer" aria-label={`${formatRemaining(left)} left`}>
      <svg className="countdownRing" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ringTrack" cx="50" cy="50" r={r} />
        <circle
          className="ringFill"
          cx="50"
          cy="50"
          r={r}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * done}
        />
      </svg>
      <span className="countdownTime">{formatRemaining(left)}</span>
    </div>
  )
}
