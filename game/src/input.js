// Lullock — the touch: drag the ring to turn it, or nudge it with arrows.
// Dragging is the whole game, so it stays simple: one pointer, one angle,
// a little inertia that eases away. Nothing here can fail or rush the player.

import { CENTER } from './config.js';
import { PHASE_PLAY, PHASE_REST, PHASE_TITLE } from './world.js';

/**
 * Wire the canvas and the Begin button to the world.
 * `hooks` carries onBegin (first gesture: start audio and the session) and
 * onRestart (after the session has rested).
 */
export function bindInput(canvas, beginButton, world, hooks) {
  let dragging = false;
  let lastPointerAngle = 0;

  const angleOf = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width) - CENTER.x;
    const y = (event.clientY - rect.top) * (canvas.height / rect.height) - CENTER.y;
    return Math.atan2(y, x);
  };

  const startDrag = (event) => {
    if (world.phase !== PHASE_PLAY) return;
    dragging = true;
    lastPointerAngle = angleOf(event);
    canvas.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event) => {
    if (!dragging || world.phase !== PHASE_PLAY) return;
    const a = angleOf(event);
    let delta = a - lastPointerAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    // The drag only says how far the ring still has to turn: the ring itself
    // turns at its own gentle pace, however fast the pointer is.
    world.dragDelta += delta;
    lastPointerAngle = a;
  };

  const endDrag = () => {
    dragging = false;
  };

  canvas.addEventListener('pointerdown', startDrag);
  canvas.addEventListener('pointermove', moveDrag);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Arrow keys turn the ring a gentle step; Space or Enter begins.
  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (world.phase !== PHASE_PLAY) return;
      event.preventDefault();
      world.dragDelta += event.key === 'ArrowLeft' ? -0.35 : 0.35;
    }
    if ((event.key === ' ' || event.key === 'Enter') && world.phase === PHASE_TITLE) {
      event.preventDefault();
      if (hooks.onBegin) hooks.onBegin();
    }
  });

  // The Begin button is the visible way in; after rest it becomes Begin again.
  beginButton.addEventListener('click', () => {
    if (world.phase === PHASE_TITLE && hooks.onBegin) hooks.onBegin();
    else if (world.phase === PHASE_REST && hooks.onRestart) hooks.onRestart();
  });
}
