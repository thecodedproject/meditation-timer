# Meditation Timer

A simple meditation timer that works in the browser and as an app saved to a phone's home
screen.

- **Length**: press on the number and slide it up or down like a wheel. Flick it to spin it
  on; it settles on a whole step. The − / + buttons step it by five minutes (hold to keep
  going), and the mouse wheel and arrow keys work too. 5–120 minutes, in fives.
- **Start**: a singing-bowl bell rings, then silence until the end, when it rings again.
  **Space** starts and stops it. The bowl at the top left rings the bell once so you can
  hear it.
- **Tracker**: under the timer, this week's minutes day by day. Tap it for your history:
  any week day by day, the last 12 weeks or all time, and totals (time, sessions, days
  meditated, days in a row, best day, best week). A session counts on the day it started,
  and only if it runs to the end. Stopping early leaves it out.
- The length, the history and the light/dark choice are kept in `localStorage`.
- The bell is made with Web Audio when the page loads (`src/lib/bell.ts`), so there are no
  sound files. It's a few partials of a struck bowl that aren't in a harmonic series, each
  a pair a fraction of a hertz apart so it shimmers, with a soft attack and a slow fade.

## With the phone locked

A locked phone lets a page's code run only now and then, which is why the metronome slows
down when locked. So the timer doesn't count anything itself:

- **The wall clock decides.** When it starts it notes the time it ends (`Date.now()` +
  length) and keeps checking whether that time has come. However rarely the page gets to
  check, it can't drift, and the countdown is right as soon as you look again.
- **The closing bell is booked ahead.** Both bells are scheduled on the audio clock when
  you press start. The audio system plays them on time even when the page's code isn't
  running.
- **The audio is kept awake.** Until the end, a sound some 80 dB down (far too quiet to
  hear) plays on a loop, so the phone sees audio playing and doesn't shut it down during
  the silence. Like the metronome, it asks iOS to treat the sound as playback
  (`navigator.audioSession`, iOS 17+), so it plays with the ringer switch off and with
  the phone locked.
- **The page's own check is the backstop.** If it finds the session over but the booked
  bell didn't get to ring (the audio was stopped for a while), it rings it then.
- **If the phone closes the page**, the running session is saved. Open it again after the
  end time and the session still counts. Open it before then and the countdown carries
  on; the first tap anywhere books its closing bell again (sound can only be started
  from a tap). A page can't wake itself, though, so a page that stays closed rings no
  bell.

The screen is left to sleep as usual. Add `?fast` to the address to make every minute a
second, for trying this out without waiting. These test sessions don't count on the
tracker.

## Building

    yarn install
    yarn test
    yarn start        # builds into dist/ and serves it on http://127.0.0.1:8080
    yarn build:prod   # a minified build

`public/` is copied into `dist/` as it is, as in the metronome. It holds the web app
manifest, the icons and `sw.js`, a service worker that lets the saved app open offline.
To put it on an iPhone's home screen, open it in Safari, then Share → Add to Home Screen.
Service workers (and so offline use) need the site served over https, or from localhost.
Pushing to `main` deploys to GitHub Pages (`.github/workflows/pages.yml`).

The icons are drawn by `scripts/make_icons.py` (it needs Pillow):

    python3 scripts/make_icons.py public/icons

## Licence

GNU General Public License v3.0 or later: see `LICENSE`.
