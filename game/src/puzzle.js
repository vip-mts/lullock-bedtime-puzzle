// Lullock — the puzzle: a slow ring the player turns, lights that settle home.
// A mote settles when the ring turns it onto its slot. Nothing hurries: the
// ring drifts on its own, the player drags it, and a mote that passes its slot
// is caught gently even if the drag was quick.

import {
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  DRIFT_RATE,
  FINAL_DIM,
  ROUNDS,
  SETTLE_TOLERANCE,
  angleTo,
  clamp,
} from './config.js';
import { PHASE_BREATH, PHASE_PLAY, PHASE_REST, PHASE_TITLE } from './world.js';

const ROUND_PAUSE = 2.2; // seconds of stillness between rounds
const RISE_SECONDS = 7; // a settled mote takes this long to become a star
// The ring never turns faster than this, however hard the player drags:
// the piece turns at a gentle pace, by design.
const MAX_TURN_RATE = 0.55;

/**
 * Advance the world by `dt` seconds. `onSettle` is called with the mote's
 * index when one settles; `onRound` when a round completes; `onBreath` when
 * the breathing cue begins. All three are optional.
 */
export function stepWorld(world, dt, hooks) {
  world.time += dt;
  const onSettle = hooks && hooks.onSettle;
  const onRound = hooks && hooks.onRound;
  const onBreath = hooks && hooks.onBreath;

  // The dim follows its target slowly, never in a jump.
  const dimRate = 0.05 * dt;
  if (world.dim < world.dimTarget) world.dim = Math.min(world.dimTarget, world.dim + dimRate);
  else if (world.dim > world.dimTarget) world.dim = Math.max(world.dimTarget, world.dim - dimRate);

  if (world.phase === PHASE_TITLE) {
    world.angle += DRIFT_RATE * dt;
    return;
  }

  if (world.phase === PHASE_PLAY) {
    // The ring turns toward the drag's target at a gentle pace, or drifts
    // on its own when the player lets go. It can never spin fast.
    const before = world.angle;
    if (world.dragDelta !== 0) {
      const step = clamp(world.dragDelta, -MAX_TURN_RATE * dt, MAX_TURN_RATE * dt);
      world.angle += step;
      world.dragDelta -= step;
      if (Math.abs(world.dragDelta) < 0.002) world.dragDelta = 0;
    } else {
      world.angle += DRIFT_RATE * dt;
    }

    // A mote settles when it reaches its slot: either it is close now, or it
    // crossed the slot between this frame and the last.
    for (let i = 0; i < world.motes.length; i += 1) {
      const mote = world.motes[i];
      if (mote.settled) continue;
      const slot = world.slots[i];
      const prev = before + mote.offset;
      const now = world.angle + mote.offset;
      const crossed = Math.sign(angleTo(prev, slot.angle)) !== Math.sign(angleTo(now, slot.angle))
        && Math.abs(angleTo(now, slot.angle)) < 0.6;
      if (crossed || Math.abs(angleTo(now, slot.angle)) < SETTLE_TOLERANCE) {
        settleMote(world, i);
        if (onSettle) onSettle(i);
      }
    }

    // Settled motes rise slowly and become stars in the sky.
    for (const mote of world.motes) {
      if (mote.settled) mote.rise = Math.min(1, mote.rise + dt / RISE_SECONDS);
    }
    for (const star of world.stars) {
      star.y -= 2.2 * dt;
      star.alpha = clamp(star.alpha + dt * 0.12, 0, 0.9);
    }

    // When every mote has settled, pause, then the next round — or the breath.
    if (world.settledCount === world.motes.length && world.roundDoneAt < 0) {
      world.roundDoneAt = world.time;
      if (onRound) onRound(world.round);
    }
    if (world.roundDoneAt >= 0 && world.time - world.roundDoneAt > ROUND_PAUSE) {
      world.roundDoneAt = -1;
      if (world.round + 1 < ROUNDS.length) {
        world.round += 1;
        world.buildRound(world.round);
      } else {
        world.phase = PHASE_BREATH;
        world.dimTarget = FINAL_DIM;
        world.breathIndex = 0;
        world.breathPhase = 'in';
        world.breathTime = 0;
        if (onBreath) onBreath();
      }
    }
    return;
  }

  if (world.phase === PHASE_BREATH) {
    stepBreath(world, dt);
  }
}

/** Lock a mote into its slot and start it rising toward the sky. */
function settleMote(world, index) {
  const mote = world.motes[index];
  const slot = world.slots[index];
  mote.settled = true;
  mote.settleTime = world.time;
  slot.settled = true;
  world.settledCount += 1;
  const pos = world.slotPosition(slot);
  world.stars.push({ x: pos.x, y: pos.y, colour: mote.colour, alpha: 0 });
}

/** The closing breathing cue: slow breaths in and out, then rest. */
function stepBreath(world, dt) {
  world.breathTime += dt;
  if (world.breathPhase === 'in' && world.breathTime >= BREATH_IN_SECONDS) {
    world.breathPhase = 'out';
    world.breathTime = 0;
  } else if (world.breathPhase === 'out' && world.breathTime >= BREATH_OUT_SECONDS) {
    world.breathIndex += 1;
    world.breathPhase = 'in';
    world.breathTime = 0;
    if (world.breathIndex >= BREATH_COUNT) {
      world.phase = PHASE_REST;
      world.dimTarget = FINAL_DIM;
    }
  }
}

/** How open the breathing circle is right now, 0 (small) to 1 (full). */
export function breathOpenness(world) {
  if (world.phase !== PHASE_BREATH) return 0;
  if (world.breathPhase === 'in') {
    const t = clamp(world.breathTime / BREATH_IN_SECONDS, 0, 1);
    return t * t * (3 - 2 * t); // smooth inhale
  }
  const t = clamp(world.breathTime / BREATH_OUT_SECONDS, 0, 1);
  return 1 - t * t * (3 - 2 * t); // smooth exhale
}
