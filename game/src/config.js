// Lullock — shared constants: the look, the pace, the session arc.
// Everything here is chosen for calm: slow motion, low contrast, no surprises.

export const VIEW = { width: 1280, height: 720 };
export const CENTER = { x: 640, y: 360 };
export const RING_RADIUS = 205;

// One slow turn: the ring drifts on its own at this rate (radians per second).
// A full turn takes about five minutes; the player does most of the turning.
export const DRIFT_RATE = 0.021;
export const SETTLE_TOLERANCE = 0.055;

// The session arc: three rounds, each darker and quieter than the last.
export const ROUNDS = [
  { name: 'First light', motes: 5, dim: 0.12, hint: 'Drag the ring, slowly. Bring each light home.' },
  { name: 'Drifting', motes: 4, dim: 0.42, hint: 'Unhurried. The sky is dimming.' },
  { name: 'Almost asleep', motes: 3, dim: 0.72, hint: 'Nearly there. Let the last lights settle.' },
];

export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;
export const FINAL_DIM = 0.92;

// Mote colours, one per mote in a round, always warm and soft.
export const MOTE_COLOURS = ['#f5c98a', '#e8a2a2', '#a8c8a0', '#9db8d9', '#c4b0d8'];

// Palette: deep indigo night, a warm moon, soft text.
export const PALETTE = {
  skyTop: '#161d38',
  skyBottom: '#2b3a5f',
  skyTopDim: '#070a16',
  skyBottomDim: '#141b31',
  moon: '#f2e6c9',
  ring: 'rgba(224, 228, 246, 0.34)',
  ringTick: 'rgba(224, 228, 246, 0.20)',
  slot: 'rgba(224, 228, 246, 0.30)',
  slotSettled: 'rgba(245, 201, 138, 0.55)',
  text: '#d9deec',
  textFaint: 'rgba(217, 222, 236, 0.62)',
  dimVeil: '#05070f',
};

/** A small seeded random generator, so a screenshot seed always gives the same sky. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

/** Shortest signed distance from angle `a` to angle `b`. */
export function angleTo(a, b) {
  return wrapAngle(b - a);
}

/** Linear interpolation. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Clamp a number into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
