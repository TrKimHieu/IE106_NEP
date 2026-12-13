import { BODY_GROUND, FACE_BOX, type BodyMotion } from './data';

/**
 * The body's animation, split into independent layers.
 *
 * Blob Studio authors a state as a bag of motions (`{ bob: [6, 900], sway: [3.4, 1900] }`) and
 * applies them all in one pass. Each of those motions is really its own animation, so here
 * each one is a function of (elapsed, strength) that contributes the same six numbers. That
 * makes two things possible that a single pass did not: an animation can be played on its own
 * (the animate-preview page shows every one in isolation), and any set of them — in any order
 * of authorship — composes by summing translations and multiplying scales, which is exactly
 * what the one-pass version computed.
 *
 * `motionTerms(MOTION[state], ...)` therefore still reproduces the authored state bit for bit.
 */

export type MotionTerms = {
  dx: number;
  dy: number;
  rotation: number;
  scale: number;
  sx: number;
  sy: number;
};

export const REST_TERMS: MotionTerms = {
  dx: 0,
  dy: 0,
  rotation: 0,
  scale: 1,
  sx: 1,
  sy: 1,
};

/** Every animation Blob Studio's `BodyMotion` can carry, one layer each. */
export type AnimationName =
  | 'tilt'
  | 'bob'
  | 'circle'
  | 'sway'
  | 'pulse'
  | 'jitter'
  | 'enter'
  | 'settle'
  | 'dash'
  | 'scale';

export const ANIMATIONS: AnimationName[] = [
  'tilt',
  'bob',
  'circle',
  'sway',
  'pulse',
  'jitter',
  'enter',
  'settle',
  'dash',
  'scale',
];

const TAU = Math.PI * 2;
const SETTLE_MS = 1400;

const easeOutBack = (t: number) => {
  const c = 1.7;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

/** A figure-eight flight path, shared with the `sending` / `receiving` states. */
const dashPoint = (radius: number, period: number, elapsed: number) => {
  const a = (elapsed / period) * TAU;
  return { x: Math.cos(a) * radius, y: Math.sin(a * 2) * radius * 0.44 };
};

const wave = (elapsed: number, period: number, phase = 0) =>
  Math.sin((elapsed / period) * TAU + phase);

/**
 * One animation on its own. Squash is part of `bob`: it has no phase of its own, it is how the
 * bob reacts at the bottom of its arc.
 */
export function animationTerms(
  name: AnimationName,
  motion: BodyMotion,
  elapsed: number,
  strength: number,
): MotionTerms {
  const terms = { ...REST_TERMS };

  switch (name) {
    case 'tilt': {
      if (motion.tilt) terms.rotation += motion.tilt * strength;
      break;
    }
    case 'bob': {
      if (!motion.bob) break;
      const [amplitude, period] = motion.bob;
      const p = wave(elapsed, period);
      terms.dy -= amplitude * strength * p;
      if (motion.squash) {
        // Squash at the bottom of the arc, stretch at the top. Volume roughly conserved.
        const amount = motion.squash * strength * Math.max(0, -p);
        terms.sy = 1 - amount * 0.5;
        terms.sx = 1 + amount * 0.5;
      }
      break;
    }
    case 'circle': {
      if (!motion.circle) break;
      const [radius, period] = motion.circle;
      terms.dx += radius * strength * wave(elapsed, period);
      terms.dy += radius * strength * wave(elapsed, period, Math.PI / 2);
      break;
    }
    case 'sway': {
      if (!motion.sway) break;
      const [degrees, period] = motion.sway;
      terms.rotation += degrees * strength * wave(elapsed, period);
      break;
    }
    case 'pulse': {
      if (!motion.pulse) break;
      const [fraction, period] = motion.pulse;
      terms.scale *= 1 + fraction * strength * wave(elapsed, period);
      break;
    }
    case 'jitter': {
      if (!motion.jitter) break;
      const [amplitude, period] = motion.jitter;
      // Two incommensurate waves read as nervous rather than metronomic.
      terms.dx += amplitude * strength * wave(elapsed, period);
      terms.dy += amplitude * strength * wave(elapsed, period * 0.63, 1.1);
      break;
    }
    case 'enter': {
      if (!motion.enter) break;
      const [from, duration] = motion.enter;
      const t = elapsed / duration;
      terms.scale *= t >= 1 ? 1 : from + (1 - from) * easeOutBack(Math.max(t, 0));
      break;
    }
    case 'settle': {
      if (motion.settle === undefined) break;
      const t = Math.min(Math.max(elapsed / SETTLE_MS, 0), 1);
      terms.scale *= 1 + (motion.settle - 1) * easeInOut(t) * strength;
      break;
    }
    case 'dash': {
      if (!motion.dash) break;
      const [radius, period] = motion.dash;
      const p = dashPoint(radius * strength, period, elapsed);
      terms.dx += p.x;
      terms.dy += p.y;
      break;
    }
    case 'scale': {
      if (motion.scale === undefined) break;
      // Eased by strength so `motion={0}` still gives the state's resting silhouette.
      terms.scale *= 1 + (motion.scale - 1) * strength;
      break;
    }
  }

  return terms;
}

/** Every layer the motion carries, composed. Order does not matter: sums and products. */
export function motionTerms(
  motion: BodyMotion,
  elapsed: number,
  strength: number,
): MotionTerms {
  const out = { ...REST_TERMS };
  for (const name of ANIMATIONS) {
    const terms = animationTerms(name, motion, elapsed, strength);
    out.dx += terms.dx;
    out.dy += terms.dy;
    out.rotation += terms.rotation;
    out.scale *= terms.scale;
    out.sx *= terms.sx;
    out.sy *= terms.sy;
  }
  return out;
}

/** The composed transform, in the order Blob Studio writes it. */
export function termsToTransform(terms: MotionTerms): string {
  const centre = FACE_BOX / 2;
  const ground = BODY_GROUND;
  const parts: string[] = [];

  if (terms.dx || terms.dy) {
    parts.push(`translate(${terms.dx.toFixed(2)} ${terms.dy.toFixed(2)})`);
  }
  if (terms.rotation) {
    parts.push(`rotate(${terms.rotation.toFixed(2)} ${centre} ${centre})`);
  }
  if (terms.scale !== 1) {
    parts.push(
      `translate(${centre} ${centre}) scale(${terms.scale.toFixed(4)}) translate(${-centre} ${-centre})`,
    );
  }
  if (terms.sx !== 1 || terms.sy !== 1) {
    // Squash pivots on the ground, not the middle — otherwise it floats instead of landing.
    parts.push(
      `translate(${centre} ${ground}) scale(${terms.sx.toFixed(4)} ${terms.sy.toFixed(4)}) translate(${-centre} ${-ground})`,
    );
  }

  return parts.join(' ');
}

/**
 * The body's transform for this frame. `elapsed` is time since the state was entered, which
 * is what one-shot entrances need.
 */
export function bodyTransform(motion: BodyMotion, elapsed: number, strength: number): string {
  if (strength <= 0) return '';
  return termsToTransform(motionTerms(motion, elapsed, strength));
}
