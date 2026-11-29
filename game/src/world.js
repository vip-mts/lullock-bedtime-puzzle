// Lullock — the world: one session's state, and nothing else.
// A session is a slow rotating puzzle in three rounds, then a breathing cue,
// then rest. There is no score, no timer and no fail state.

import { CENTER, RING_RADIUS, ROUNDS, mulberry32, wrapAngle } from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_REST = 'rest';

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.time = 0;
    this.phase = PHASE_TITLE;
    this.round = 0;
    this.angle = 0; // the ring's rotation, radians
    // How far the ring still has to turn for the player's drag, signed and
    // unwrapped: a full circle of dragging is a full turn, not none at all.
    this.dragDelta = 0;
    this.dim = 0; // 0 = first light, 1 = fully dimmed
    this.dimTarget = 0;
    this.motes = []; // { offset, colour, settled, settleTime, rise }
    this.slots = []; // { angle, settled }
    this.stars = []; // settled motes that drifted up: { x, y, colour, alpha }
    this.settledCount = 0;
    this.roundDoneAt = -1; // time the round completed, for the gentle pause
    this.breathIndex = 0;
    this.breathPhase = 'in';
    this.breathTime = 0;
    this.begun = false;
    this.buildSky();
    this.buildRound(0);
  }

  /** The fixed night sky: stars and clouds placed once per session. */
  buildSky() {
    this.skyStars = [];
    for (let i = 0; i < 110; i += 1) {
      this.skyStars.push({
        x: this.rng() * 1280,
        y: this.rng() * 720,
        r: 0.6 + this.rng() * 1.5,
        twinkle: this.rng() * Math.PI * 2,
        speed: 0.4 + this.rng() * 0.8,
      });
    }
    this.clouds = [];
    for (let i = 0; i < 5; i += 1) {
      this.clouds.push({
        x: this.rng() * 1280,
        y: 60 + this.rng() * 260,
        rx: 120 + this.rng() * 140,
        ry: 16 + this.rng() * 18,
        speed: 1.5 + this.rng() * 2.5,
      });
    }
  }

  /** Lay out one round: motes on the ring, slots fixed in the sky. */
  buildRound(roundIndex) {
    const round = ROUNDS[roundIndex];
    const n = round.motes;
    this.motes = [];
    this.slots = [];
    this.settledCount = 0;
    // Slots sit at spread angles around the ring; each mote starts offset from
    // its slot by a different turn, so the player settles them one at a time.
    const base = this.rng() * Math.PI * 2;
    for (let i = 0; i < n; i += 1) {
      const slotAngle = base + (i * Math.PI * 2) / n + (this.rng() - 0.5) * 0.5;
      const offset = slotAngle + Math.PI * (0.7 + this.rng() * 0.8) * (i % 2 === 0 ? 1 : -1);
      this.slots.push({ angle: wrapAngle(slotAngle), settled: false });
      this.motes.push({
        offset: wrapAngle(offset),
        colour: ['#f5c98a', '#e8a2a2', '#a8c8a0', '#9db8d9', '#c4b0d8'][i % 5],
        settled: false,
        settleTime: 0,
        rise: 0,
      });
    }
    this.dimTarget = round.dim;
  }

  /** A mote's current angle in the sky, following the ring. */
  moteAngle(mote) {
    return wrapAngle(this.angle + mote.offset);
  }

  /** Where a mote sits on the ring, in screen space. */
  motePosition(mote) {
    const a = this.moteAngle(mote);
    return {
      x: CENTER.x + Math.cos(a) * RING_RADIUS,
      y: CENTER.y + Math.sin(a) * RING_RADIUS,
    };
  }

  /** Where a slot sits, in screen space. */
  slotPosition(slot) {
    return {
      x: CENTER.x + Math.cos(slot.angle) * RING_RADIUS,
      y: CENTER.y + Math.sin(slot.angle) * RING_RADIUS,
    };
  }

  /** How far through the whole session the player is, 0 to 1. */
  get progress() {
    const roundShare = (this.round + this.settledCount / Math.max(1, this.motes.length)) / ROUNDS.length;
    if (this.phase === PHASE_BREATH || this.phase === PHASE_REST) return 1;
    return Math.min(1, roundShare);
  }

  /** Start the session from the title screen. */
  begin() {
    if (this.phase !== PHASE_TITLE) return;
    this.phase = PHASE_PLAY;
    this.begun = true;
  }

  /** Start over after the session has rested. */
  restart() {
    const seed = this.seed;
    const fresh = new World(seed);
    Object.assign(this, fresh);
  }
}
