import { useEffect, useRef, useState } from "react"
import { HistoryView } from "./components/history_view"
import { PlayButton } from "./components/play_button"
import { ThemeToggle } from "./components/theme_toggle"
import { TimerView } from "./components/timer_view"
import { useRoute } from "./components/use_route"
import { useSpaceToggle } from "./components/use_space_toggle"
import { WeekCard } from "./components/week_card"
import { Bell } from "./lib/bell"
import { dayKey, DayLog, formatMinutes } from "./lib/history"
import { clearRunning, loadLog, loadRunning, logSession, saveLog, saveRunning } from "./lib/log"
import { applyTheme, loadSettings, loadTheme, saveSettings, Settings, Theme } from "./lib/settings"
import { isFinished, MINUTE_MS, remainingMs, Session, startSession } from "./lib/timer"
import "./App.css"

// ?fast in the address makes every minute a second, for trying it out (the locked
// phone especially) without waiting
const UNIT_MS = new URLSearchParams(window.location.search).has("fast") ? 1000 : MINUTE_MS

const timeOfDay = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })

export default function App(): JSX.Element {
  const route = useRoute()
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [log, setLog] = useState<DayLog>(loadLog)
  const [running, setRunning] = useState<Session>()
  const [notice, setNotice] = useState<string>()
  const [error, setError] = useState<string>()

  const bell = useRef<Bell>()
  if (bell.current == undefined) {
    bell.current = new Bell()
  }
  // the session being finished, so it is only ever counted once
  const finishing = useRef<Session>()
  // a session picked up again after a reload, whose closing bell isn't booked yet
  const rejoining = useRef(false)

  useEffect(() => saveSettings(settings), [settings])
  useEffect(() => applyTheme(theme), [theme])

  // a session counts on the day it started; a test run doesn't count at all
  const record = (session: Session) => {
    if (session.test) {
      return
    }
    setLog(l => {
      const updated = logSession(l, dayKey(new Date(session.startAt)), session.minutes)
      saveLog(updated)
      return updated
    })
  }

  const complete = (session: Session) => {
    if (finishing.current == session) {
      return
    }
    finishing.current = session
    rejoining.current = false
    bell.current!.finish()
    clearRunning()
    record(session)
    setRunning(undefined)
    setNotice(session.test
      ? "Test session complete · not counted"
      : `Session complete · ${formatMinutes(session.minutes)}`)
  }

  // a session that was running when the page was last closed: counted if it has ended
  // since, and otherwise picked up again (its closing bell is booked at the next tap or
  // key press, as sound can only be started from one)
  useEffect(() => {
    const saved = loadRunning()
    if (saved == undefined) {
      return
    }
    if (isFinished(saved, Date.now())) {
      clearRunning()
      record(saved)
      setNotice(saved.test
        ? `Test session finished at ${timeOfDay(saved.endAt)} · not counted`
        : `Session finished at ${timeOfDay(saved.endAt)} · ${formatMinutes(saved.minutes)}`)
    } else {
      rejoining.current = true
      setRunning(saved)
    }
  }, [])

  // a phone often closes a page left in the background, so a session picked up again
  // after a reload is a common case. The first tap or key press books its closing bell
  // and keeps the audio awake again; pointerup and touchend rather than pointerdown, as
  // a touch only counts as a tap (one that lets audio start) once the finger lifts.
  useEffect(() => {
    if (running == undefined || !rejoining.current) {
      return
    }
    const events = ["pointerup", "touchend", "click", "keydown"]
    const arm = () => {
      const left = remainingMs(running, Date.now())
      if (!rejoining.current || left <= 0) {
        return
      }
      rejoining.current = false
      try {
        bell.current!.rejoin(left / 1000)
      } catch {
        // no audio: it runs on silently
      }
    }
    events.forEach(e => window.addEventListener(e, arm, true))
    return () => events.forEach(e => window.removeEventListener(e, arm, true))
  }, [running])

  // the clock is checked often while it runs, and straight away whenever the page comes
  // back into view: a locked phone may not have let it check for a while
  useEffect(() => {
    if (running == undefined) {
      return
    }
    const check = () => {
      if (isFinished(running, Date.now())) {
        complete(running)
      }
    }
    const onVisible = () => {
      if (document.visibilityState == "visible") {
        bell.current!.resume()
        check()
      }
    }
    const timer = setInterval(check, 250)
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("pageshow", check)
    window.addEventListener("focus", check)
    check()
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("pageshow", check)
      window.removeEventListener("focus", check)
    }
  }, [running])

  useEffect(() => () => bell.current?.dispose(), [])

  const toggle = () => {
    if (running != undefined) {
      // stopped early: it doesn't count
      rejoining.current = false
      bell.current!.cancel()
      clearRunning()
      setRunning(undefined)
      setNotice(undefined)
      return
    }
    try {
      const session = startSession(Date.now(), settings.minutes, UNIT_MS)
      bell.current!.begin((session.endAt - session.startAt) / 1000)
      saveRunning(session)
      setRunning(session)
      setNotice(undefined)
      setError(undefined)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const preview = () => {
    try {
      bell.current!.preview()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  useSpaceToggle(() => {
    if (route.screen == "timer") {
      toggle()
    }
  })

  return (
    <div className={`app ${route.screen}Screen`}>
      <header className="appHeader">
        <button
          type="button"
          className="headerButton"
          aria-label="Hear the bell"
          title="Hear the bell"
          onClick={preview}
          disabled={running != undefined}
        >
          <BellIcon />
        </button>
        <ThemeToggle theme={theme} onChange={setTheme} />
      </header>

      {route.screen == "history"
        ? <main className="appPage"><HistoryView log={log} /></main>
        : (
          <main className="appMain">
            <TimerView
              minutes={settings.minutes}
              onChange={minutes => setSettings(s => ({ ...s, minutes }))}
              running={running}
            />
            <div className="startArea">
              <PlayButton playing={running != undefined} onToggle={toggle} />
              <p className="notice" aria-live="polite">
                {error ?? notice ?? (running != undefined ? `Ends at ${timeOfDay(running.endAt)}` : "")}
              </p>
            </div>
            <WeekCard log={log} />
          </main>
        )}
    </div>
  )
}

function BellIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.5 10.5h17a8.5 7.5 0 0 1-17 0z" />
      <path d="M9 20.5h6" />
      <path d="M8.5 6.5c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0" />
    </svg>
  )
}
