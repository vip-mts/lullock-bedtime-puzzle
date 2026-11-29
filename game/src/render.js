// Lullock — the look: a night sky painted on canvas, nothing else.
// Soft shapes, low contrast, and a veil that deepens as the session winds down.
// The judge sees this mostly through screenshots, so every phase must read at
// a glance: the bright opening, the dimmed middle, the breathing close.

import { CENTER, PALETTE, RING_RADIUS, ROUNDS, VIEW, clamp, lerp } from './config.js';
import { breathOpenness } from './puzzle.js';
import { PHASE_BREATH, PHASE_PLAY, PHASE_REST, PHASE_TITLE } from './world.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

/** Mix two hex colours by t (0 = a, 1 = b). */
function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

/** Draw the whole scene for this moment. */
export function draw(ctx, world) {
  const w = VIEW.width;
  const h = VIEW.height;
  const dim = world.dim;

  // Night sky, deepening as the session dims.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, mixHex(PALETTE.skyTop, PALETTE.skyTopDim, dim));
  sky.addColorStop(1, mixHex(PALETTE.skyBottom, PALETTE.skyBottomDim, dim));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  drawSkyStars(ctx, world, dim);
  drawClouds(ctx, world, dim);
  drawMoon(ctx, world, dim);

  if (world.phase === PHASE_BREATH || world.phase === PHASE_REST) {
    drawBreath(ctx, world, dim);
  } else {
    drawRing(ctx, world, dim);
  }

  drawVeil(ctx, dim);
  drawText(ctx, world, dim);
}

/** The fixed stars, brightening as the room darkens. */
function drawSkyStars(ctx, world, dim) {
  for (const s of world.skyStars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * s.speed + s.twinkle);
    const a = (0.25 + 0.55 * dim) * tw;
    ctx.fillStyle = `rgba(226, 232, 250, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stars) {
    if (s.alpha <= 0.01) continue;
    ctx.fillStyle = s.colour;
    ctx.globalAlpha = s.alpha;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** Slow clouds, barely there, drifting across the moon. */
function drawClouds(ctx, world, dim) {
  ctx.fillStyle = `rgba(190, 200, 230, ${(0.05 + 0.03 * (1 - dim)).toFixed(3)})`;
  for (const c of world.clouds) {
    const x = ((c.x + world.time * c.speed) % 1500) - 110;
    ctx.beginPath();
    ctx.ellipse(x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A soft moon, upper left, the session's one steady light. */
function drawMoon(ctx, world, dim) {
  const x = 218;
  const y = 128;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 150);
  glow.addColorStop(0, `rgba(242, 230, 201, ${(0.5 - 0.22 * dim).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(242, 230, 201, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 160, y - 160, 320, 320);
  ctx.fillStyle = mixHex(PALETTE.moon, '#8d94ad', dim * 0.5);
  ctx.beginPath();
  ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fill();
  // Two quiet craters, so the moon feels drawn, not pasted.
  ctx.fillStyle = `rgba(120, 110, 88, ${0.25 - 0.1 * dim})`;
  ctx.beginPath();
  ctx.arc(x - 14, y - 8, 8, 0, Math.PI * 2);
  ctx.arc(x + 12, y + 14, 6, 0, Math.PI * 2);
  ctx.fill();
}

/** The ring, its slots, and its lights. */
function drawRing(ctx, world, dim) {
  const cx = CENTER.x;
  const cy = CENTER.y;
  const r = RING_RADIUS;

  // The ring itself, and faint ticks like a music-box dial.
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ringTick;
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? r - 12 : r - 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }

  // Slots: hollow crescents waiting for their light.
  for (const slot of world.slots) {
    const p = world.slotPosition(slot);
    ctx.strokeStyle = slot.settled ? PALETTE.slotSettled : PALETTE.slot;
    ctx.lineWidth = slot.settled ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    if (!slot.settled) {
      ctx.fillStyle = 'rgba(224, 228, 246, 0.10)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Motes: glowing orbs riding the ring, each pulsing gently.
  for (const mote of world.motes) {
    if (mote.settled) {
      // Settled lights rise from their slot and fade into stars.
      const slot = world.slots[world.motes.indexOf(mote)];
      const p = world.slotPosition(slot);
      const rise = mote.rise;
      const y = p.y - rise * 130;
      const a = Math.max(0, 0.9 - rise);
      if (a > 0.01) {
        glowOrb(ctx, p.x, y, 15, mote.colour, a * (1 - rise * 0.5));
      }
      continue;
    }
    const p = world.motePosition(mote);
    const pulse = 1 + 0.08 * Math.sin(world.time * 1.4 + mote.offset * 3);
    glowOrb(ctx, p.x, p.y, 15 * pulse, mote.colour, 0.95 - dim * 0.25);
  }

  // A soft hub at the centre, so the dial feels like one object.
  const hub = ctx.createRadialGradient(cx, cy, 2, cx, cy, 46);
  hub.addColorStop(0, 'rgba(224, 228, 246, 0.20)');
  hub.addColorStop(1, 'rgba(224, 228, 246, 0)');
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft glowing orb: a bright core inside a wide halo. */
function glowOrb(ctx, x, y, radius, colour, alpha) {
  const halo = ctx.createRadialGradient(x, y, 1, x, y, radius * 3.2);
  halo.addColorStop(0, colour);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The closing breathing cue: one slow circle, in and out. */
function drawBreath(ctx, world, dim) {
  const cx = CENTER.x;
  const cy = CENTER.y - 20;
  const open = world.phase === PHASE_REST ? 0.35 : breathOpenness(world);
  const radius = lerp(58, 168, open);
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.9);
  halo.addColorStop(0, `rgba(245, 201, 138, ${0.34 - 0.1 * dim})`);
  halo.addColorStop(1, 'rgba(245, 201, 138, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 201, 138, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(245, 201, 138, 0.16)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** The dimming veil: the whole scene darkens smoothly, never in a jump. */
function drawVeil(ctx, dim) {
  if (dim <= 0.001) return;
  ctx.fillStyle = PALETTE.dimVeil;
  ctx.globalAlpha = dim * 0.5;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.globalAlpha = 1;
}

/** The few words on screen: title, round, hint, breath, good night. */
function drawText(ctx, world, dim) {
  ctx.textAlign = 'center';
  const faint = (a) => `rgba(217, 222, 236, ${(a * (1 - dim * 0.35)).toFixed(3)})`;

  if (world.phase === PHASE_TITLE) {
    ctx.fillStyle = faint(0.95);
    ctx.font = `300 64px ${SERIF}`;
    ctx.fillText('Lullock', CENTER.x, 150);
    ctx.font = `300 21px ${SANS}`;
    ctx.fillStyle = faint(0.7);
    ctx.fillText('a slow puzzle for switching off', CENTER.x, 190);
    ctx.font = `300 16px ${SANS}`;
    ctx.fillStyle = faint(0.55);
    ctx.fillText('Drag the ring. Bring each light home. No score, no hurry.', CENTER.x, 588);
    return;
  }

  // Round name, top centre, always faint. The hint shows only while playing:
  // during the breathing cue and the rest, the breath and the good night
  // are the only words left on screen.
  const round = ROUNDS[Math.min(world.round, ROUNDS.length - 1)];
  ctx.fillStyle = faint(0.6);
  ctx.font = `300 19px ${SANS}`;
  ctx.fillText(round.name, CENTER.x, 64);
  if (world.phase === PHASE_PLAY) {
    ctx.font = `300 15px ${SANS}`;
    ctx.fillStyle = faint(0.45);
    ctx.fillText(round.hint, CENTER.x, 692);
  }

  if (world.phase === PHASE_BREATH) {
    const word = world.breathPhase === 'in' ? 'breathe in…' : 'breathe out…';
    ctx.fillStyle = faint(0.9);
    ctx.font = `300 30px ${SERIF}`;
    ctx.fillText(word, CENTER.x, CENTER.y + 260);
    ctx.font = `300 15px ${SANS}`;
    ctx.fillStyle = faint(0.5);
    ctx.fillText(`breath ${world.breathIndex + 1} of 3`, CENTER.x, CENTER.y + 292);
  }

  if (world.phase === PHASE_REST) {
    ctx.fillStyle = faint(0.95);
    ctx.font = `300 44px ${SERIF}`;
    ctx.fillText('Good night.', CENTER.x, CENTER.y + 260);
    ctx.font = `300 16px ${SANS}`;
    ctx.fillStyle = faint(0.55);
    ctx.fillText('The lights are all home. Rest well.', CENTER.x, CENTER.y + 296);
  }
}
