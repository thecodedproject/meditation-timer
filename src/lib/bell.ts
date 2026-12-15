// The bell that opens and closes a meditation, and keeping the page alive in between.
//
// A locked phone runs the page's code only now and then, so the closing bell isn't left
// to it: both bells are booked on the audio clock the moment the session starts, and the
// audio plays them on time with no help from the page. To keep the phone from shutting
// the audio down during the silence between, a sound too quiet to hear plays on a loop
// throughout. The page's own check against the wall clock (see App) is the backstop: if
// the booked bell didn't get to ring, it rings it then.

const BELL_SECONDS = 15
const PEAK = 0.4
// the closing bell is left to the audio clock if it is due within this long
const BOOKED_GRACE = 2

interface Booked {
  source: AudioBufferSourceNode
  time: number // on the audio clock
}

export class Bell {

  private ctx?: AudioContext
  private output?: GainNode
  private sound?: AudioBuffer
  private keepAlive?: AudioBufferSourceNode
  private booked?: Booked

  // begin rings the opening bell now and books the closing one `durationSec` away. Like
  // every start of sound it must be called from a tap or click: browsers (iOS Safari
  // especially) only let audio start from one.
  begin(durationSec: number) {
    const ctx = this.wake()
    this.startKeepAlive()
    this.ring(ctx.currentTime + 0.05)
    this.book(ctx.currentTime + durationSec)
  }

  // rejoin picks up a session that was already running when the page was reloaded: it
  // books the closing bell `remainingSec` away and keeps the audio awake, without the
  // opening bell. It too must be called from a tap or key press.
  rejoin(remainingSec: number) {
    const ctx = this.wake()
    this.startKeepAlive()
    this.book(ctx.currentTime + remainingSec)
  }

  // finish is called once the wall clock says the session is over. If the audio clock
  // got there too, the booked bell has rung (or is about to); if it fell behind (the
  // audio was suspended for a while) the booked bell is let go and it rings now instead.
  finish() {
    const ctx = this.ctx
    const booked = this.booked
    this.booked = undefined
    this.stopKeepAlive()
    if (ctx == undefined) {
      return
    }
    // the audio clock only moves while the audio runs, so if it has got past the booked
    // time the bell rang, even if the audio has been stopped since (a phone call, say)
    const rang = booked != undefined && (
      booked.time <= ctx.currentTime
      || (ctx.state == "running" && booked.time - ctx.currentTime < BOOKED_GRACE))
    if (!rang) {
      try { booked?.source.stop() } catch { /* never started */ }
      ctx.resume()
      this.ring(ctx.currentTime + 0.05)
    }
  }

  // cancel stops a session early: the closing bell is called off and anything still
  // ringing fades away
  cancel() {
    this.booked = undefined
    this.stopKeepAlive()
    const ctx = this.ctx
    const old = this.output
    if (ctx == undefined || old == undefined) {
      return
    }
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
    setTimeout(() => old.disconnect(), 1500)
    this.output = ctx.createGain()
    this.output.connect(ctx.destination)
  }

  // preview rings the bell once, to hear it
  preview() {
    const ctx = this.wake()
    this.ring(ctx.currentTime + 0.05)
  }

  // resume picks up again after the page comes back from the background, where the
  // audio may have been interrupted (a phone call, say)
  resume() {
    if (this.ctx != undefined && this.ctx.state != "running") {
      this.ctx.resume()
    }
  }

  dispose() {
    this.cancel()
    this.ctx?.close()
    this.ctx = undefined
  }

  private wake(): AudioContext {
    if (this.ctx == undefined) {
      const Context = typeof AudioContext != "undefined"
        ? AudioContext : (window as any).webkitAudioContext
      if (Context == undefined) {
        throw new Error("this browser cannot play audio")
      }
      const ctx: AudioContext = new Context()
      this.ctx = ctx
      this.output = ctx.createGain()
      this.output.connect(ctx.destination)
      this.sound = bellSound(ctx)
    }
    // iOS stays silent with the ringer switched off unless told this is playback
    // rather than incidental sound, and playback carries on with the phone locked
    const session = (navigator as any).audioSession
    if (session != undefined) {
      try { session.type = "playback" } catch { /* older browsers */ }
    }
    this.ctx.resume()
    return this.ctx
  }

  // book schedules the closing bell, keeping the time it was scheduled for
  private book(time: number) {
    this.booked = { source: this.ring(time), time }
  }

  private ring(time: number): AudioBufferSourceNode {
    const source = this.ctx!.createBufferSource()
    source.buffer = this.sound!
    source.connect(this.output!)
    source.start(time)
    return source
  }

  private startKeepAlive() {
    this.stopKeepAlive()
    const ctx = this.ctx!
    const source = ctx.createBufferSource()
    source.buffer = hushSound(ctx)
    source.loop = true
    source.connect(ctx.destination)
    source.start()
    this.keepAlive = source
  }

  private stopKeepAlive() {
    try { this.keepAlive?.stop() } catch { /* never started */ }
    this.keepAlive?.disconnect()
    this.keepAlive = undefined
  }
}

// a partial of the bowl: its pitch against the lowest, how loud, how long it rings (the
// time to die away to about a third), and how fast it beats against its near twin
interface Partial {
  ratio: number
  level: number
  decay: number
  beat: number
}

const FUNDAMENTAL = 196 // G below middle C
const PARTIALS: Partial[] = [
  { ratio: 1, level: 1, decay: 5.5, beat: 0.7 },
  { ratio: 2.76, level: 0.5, decay: 3.4, beat: 1.1 },
  { ratio: 5.4, level: 0.22, decay: 1.8, beat: 1.7 },
  { ratio: 8.93, level: 0.08, decay: 1.0, beat: 2.3 },
]

// bellSound makes a struck singing bowl: a few partials that don't sit in a harmonic
// series, which is what makes it a bell and not a note, each a pair a fraction of a
// hertz apart so it shimmers as it dies away. It's struck softly (no click) and the
// higher partials fade first, leaving the low hum. Made once, it sounds the same every
// time.
export function bellSound(ctx: BaseAudioContext): AudioBuffer {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * BELL_SECONDS)
  const buffer = ctx.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  const attack = 0.06
  const fadeFrom = BELL_SECONDS - 2
  for (const p of PARTIALS) {
    const f = FUNDAMENTAL * p.ratio
    const w1 = 2 * Math.PI * (f - p.beat / 2) / rate
    const w2 = 2 * Math.PI * (f + p.beat / 2) / rate
    const fall = Math.exp(-1 / (p.decay * rate))
    let env = p.level
    for (let i = 0; i < length; i++) {
      const tone = 0.65 * Math.sin(w1 * i) + 0.35 * Math.sin(w2 * i)
      data[i] += env * tone
      env *= fall
    }
  }
  let peak = 0
  for (let i = 0; i < length; i++) {
    const t = i / rate
    // a soft mallet: rising over a few hundredths of a second rather than at once
    if (t < attack) {
      data[i] *= 0.5 - 0.5 * Math.cos(Math.PI * t / attack)
    }
    // the very end taken down to nothing, so it never stops with a click
    if (t > fadeFrom) {
      data[i] *= 0.5 + 0.5 * Math.cos(Math.PI * (t - fadeFrom) / (BELL_SECONDS - fadeFrom))
    }
    peak = Math.max(peak, Math.abs(data[i]))
  }
  const scale = peak > 0 ? PEAK / peak : 1
  for (let i = 0; i < length; i++) {
    data[i] *= scale
  }
  return buffer
}

// hushSound is a second of noise some 80dB down: nothing anyone can hear, but not
// silence, so the phone sees sound playing and keeps the audio running
function hushSound(ctx: BaseAudioContext): AudioBuffer {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * 1e-4
  }
  return buffer
}
