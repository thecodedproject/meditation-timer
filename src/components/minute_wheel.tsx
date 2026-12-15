import { useEffect, useRef, useState } from "react"
import {
  itemLook, moveWheelDrag, rubberBand, Sample, settleDuration, settlePos, settleTarget,
  startWheelDrag, velocity, WheelDrag,
} from "../lib/wheel"
import "./minute_wheel.css"

interface Props {
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  label: string
}

// how far the finger moves to turn the wheel a step, against the size of its figures
const PX_PER_STEP_EM = 0.55
// how many values are drawn either side of the one in the middle
const SHOWN = 2

// MinuteWheel is a number on a drum: press on it and slide up or down to turn it, and fling
// it to spin it on; it comes to rest on a whole step. The mouse wheel and arrow keys turn
// it a step at a time.
export function MinuteWheel(props: Props): JSX.Element {
  const { value, min, max, step } = props
  const last = Math.round((max - min) / step)
  const indexOf = (v: number) => Math.round((v - min) / step)

  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPosState] = useState(() => indexOf(value))
  const posRef = useRef(pos)
  const drag = useRef<WheelDrag & { pointer: number, pxPerStep: number, samples: Sample[] }>()
  const frame = useRef<number>()
  // the step the wheel is coming to rest on, while it is
  const settling = useRef<number>()
  const [dragging, setDragging] = useState(false)

  const latest = useRef(props)
  latest.current = props

  // report sets the value to the step nearest `p`
  const report = (p: number) => {
    const l = latest.current
    const lastIndex = Math.round((l.max - l.min) / l.step)
    const v = l.min + Math.min(lastIndex, Math.max(0, Math.round(p))) * l.step
    if (v != l.value) {
      l.onChange(v)
    }
  }

  const setPos = (p: number) => {
    posRef.current = p
    setPosState(p)
  }

  const stopSettling = () => {
    if (frame.current != undefined) {
      cancelAnimationFrame(frame.current)
      frame.current = undefined
    }
    settling.current = undefined
  }

  // settleTo turns the wheel round to rest on `target`; the value is that from the start
  const settleTo = (target: number) => {
    stopSettling()
    settling.current = target
    report(target)
    const from = posRef.current
    const duration = settleDuration(from, target)
    const start = performance.now()
    const tick = (now: number) => {
      setPos(settlePos(from, target, now - start, duration))
      if (now - start < duration) {
        frame.current = requestAnimationFrame(tick)
      } else {
        frame.current = undefined
        settling.current = undefined
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  const turnBy = (steps: number) => {
    const target = Math.min(last, Math.max(0, (settling.current ?? Math.round(posRef.current)) + steps))
    settleTo(target)
  }

  // changed from outside (the − and + buttons): turn round to it
  useEffect(() => {
    const target = indexOf(value)
    if (drag.current == undefined && target != (settling.current ?? Math.round(posRef.current))) {
      settleTo(target)
    }
  }, [value])

  useEffect(() => stopSettling, [])

  // the wheel turns a step a notch, and a trackpad a step for so far scrolled
  useEffect(() => {
    const el = ref.current!
    let scrolled = 0
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaMode == 0 ? e.deltaY : e.deltaY * 40
      scrolled += Math.max(-40, Math.min(40, delta))
      const steps = Math.trunc(scrolled / 40)
      if (steps != 0) {
        scrolled -= steps * 40
        turnBy(-steps)
      }
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [])

  // endDrag lets go at time `t`; held still a moment before, it isn't flung
  const endDrag = (t: number) => {
    const d = drag.current
    if (d == undefined) {
      return
    }
    drag.current = undefined
    setDragging(false)
    const p = posRef.current
    settleTo(settleTarget(p, velocity([...d.samples, { t, pos: p }]), last))
  }

  const items: JSX.Element[] = []
  const centre = Math.round(pos)
  for (let i = Math.max(0, centre - SHOWN - 1); i <= Math.min(last, centre + SHOWN + 1); i++) {
    // higher values come up from below, so sliding up turns the wheel up
    const look = itemLook(i - pos)
    if (look.opacity <= 0) {
      continue
    }
    items.push(
      <span
        key={i}
        className={`wheelItem${i == centre ? " current" : ""}`}
        aria-hidden="true"
        style={{
          transform: `translateY(-50%) translateY(${look.y}em) scale(${look.scale})`,
          opacity: look.opacity,
        }}
      >
        {min + i * step}
      </span>
    )
  }

  return (
    <div
      ref={ref}
      className={`minuteWheel${dragging ? " dragging" : ""}`}
      role="spinbutton"
      tabIndex={0}
      aria-label={props.label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={`${value} minutes`}
      onPointerDown={e => {
        if (e.button != 0 || drag.current != undefined) {
          return
        }
        e.preventDefault()
        stopSettling()
        e.currentTarget.focus({ preventScroll: true })
        e.currentTarget.setPointerCapture(e.pointerId)
        const em = parseFloat(getComputedStyle(e.currentTarget).fontSize) || 100
        drag.current = {
          ...startWheelDrag(posRef.current, e.clientY),
          pointer: e.pointerId,
          pxPerStep: em * PX_PER_STEP_EM,
          samples: [{ t: e.timeStamp, pos: posRef.current }],
        }
        setDragging(true)
      }}
      onPointerMove={e => {
        const d = drag.current
        if (d == undefined || d.pointer != e.pointerId) {
          return
        }
        const moved = moveWheelDrag(d, e.clientY, d.pxPerStep)
        const p = rubberBand(moved.raw, last)
        const samples = [...d.samples, { t: e.timeStamp, pos: p }].slice(-8)
        drag.current = { ...d, ...moved, samples }
        setPos(p)
        report(p)
      }}
      onPointerUp={e => {
        if (drag.current?.pointer == e.pointerId) {
          endDrag(e.timeStamp)
        }
      }}
      onPointerCancel={e => {
        if (drag.current?.pointer == e.pointerId) {
          endDrag(e.timeStamp)
        }
      }}
      onKeyDown={e => {
        const steps: Record<string, number> = {
          ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3,
        }
        if (e.key in steps) {
          e.preventDefault()
          turnBy(steps[e.key])
        } else if (e.key == "Home") {
          e.preventDefault()
          settleTo(0)
        } else if (e.key == "End") {
          e.preventDefault()
          settleTo(last)
        }
      }}
    >
      {items}
    </div>
  )
}
