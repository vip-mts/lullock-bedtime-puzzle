// Lullock — the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, steered by a simple autopilot that turns the ring toward the next
// light's slot, so the frame is what a real session looks like and the same
// seed always gives the same frame.

import { angleTo } from './config.js';
import { stepWorld } from './puzzle.js';
import { PHASE_BREATH, PHASE_PLAY, PHASE_TITLE } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 6;
const MAX_SIM_SECONDS = 600;

/** Point the ring at the nearest unsettled light's slot; it turns gently. */
function autopilot(world) {
  let best = null;
  let bestDistance = Infinity;
  for (let i = 0; i < world.motes.length; i += 1) {
    const mote = world.motes[i];
    if (mote.settled) continue;
    const d = Math.abs(angleTo(world.moteAngle(mote), world.slots[i].angle));
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  if (best === null) {
    world.dragDelta = 0;
    return;
  }
  const mote = world.motes[best];
  const slot = world.slots[best];
  world.dragDelta = angleTo(world.moteAngle(mote), slot.angle);
}

/**
 * Set `world` to the named scene and return the phase to show:
 * start — the title screen, first light; play — mid-session, second round,
 * some lights home and the sky half dimmed; end — the breathing cue.
 */
export function stageShot(name, world) {
  const steps = (seconds) => Math.round(seconds / STEP);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < steps(START_SECONDS); i += 1) stepWorld(world, STEP);
    return { phase: PHASE_TITLE };
  }

  // Play a real session forward: begin, then let the pilot settle lights.
  world.begin();
  let guard = 0;
  const playTarget = () => world.phase === PHASE_PLAY && world.round === 1 && world.settledCount >= 2;
  while (!playTarget() && guard < steps(MAX_SIM_SECONDS)) {
    autopilot(world);
    stepWorld(world, STEP);
    guard += 1;
    if (world.phase === PHASE_BREATH) break;
  }
  if (name === 'play') return { phase: PHASE_PLAY };

  // End: keep playing until the breathing cue, then rest mid-inhale.
  guard = 0;
  while (world.phase !== PHASE_BREATH && guard < steps(MAX_SIM_SECONDS)) {
    autopilot(world);
    stepWorld(world, STEP);
    guard += 1;
  }
  let inhaleSteps = 0;
  while (world.phase === PHASE_BREATH && world.breathPhase === 'in' && world.breathTime < 2 && inhaleSteps < steps(10)) {
    stepWorld(world, STEP);
    inhaleSteps += 1;
  }
  return { phase: PHASE_BREATH };
}
