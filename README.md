# Lullock — a slow puzzle for switching off

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/vip-mts/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/vip-mts/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a bedtime puzzle that dims you to sleep. One session is one slow
rotating puzzle: drag the ring and bring each glowing light home to its slot.
As the lights settle, the sky darkens, the sound quiets, and the session
closes on a short breathing cue — three slow breaths in and out — then rests.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind-down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network — every file the app loads sits under `game/`.

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Or, from this repository root:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## How it plays

- **Begin** — one click starts the session (and the sound, which browsers
  only allow after a gesture).
- **Drag the ring** with mouse or touch, or nudge it with the ← → arrow keys.
  The ring also drifts on its own, about one turn every five minutes.
- A light settles when the ring turns it onto its hollow slot. It glows, rings
  one soft chime, and rises into the sky as a star.
- Three rounds — *First light*, *Drifting*, *Almost asleep* — each darker and
  quieter than the last. When the last light settles, the breathing cue begins:
  a circle swells for four seconds (breathe in) and shrinks for six (breathe
  out), three breaths, then "Good night."

## Files

- `game/index.html` — the page: canvas, Begin button, screen-reader status.
- `game/src/main.js` — bootstrap: world, input, sound, frame loop.
- `game/src/world.js` — the session state: rounds, motes, slots, dimming.
- `game/src/puzzle.js` — the ring's turning, settling, and the breathing cue.
- `game/src/render.js` — the night sky on canvas: moon, stars, ring, veil.
- `game/src/audio.js` — synthesised sound (WebAudio): soft pad, chimes, breath.
- `game/src/input.js` — pointer drag and arrow keys.
- `game/src/shots.js` — deterministic scenes for screenshots (`?shot=`).
- `game/src/config.js` — constants: palette, pace, the session arc.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the dossier house's library, unchanged.
