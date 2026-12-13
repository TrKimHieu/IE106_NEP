import { bodyTransform } from './body';
import { MOTION, SPHERE_C, type GrainBodyState } from './data';
import {
  faceFor,
  emotionAt,
  makeEmotionTrack,
  setEmotion,
  shownEmotion,
  stepEmotion,
  type EmotionTrack,
} from './emotion';
import { blinkScale } from './face';

/**
 * The composition: one emotion track (the face) and one body animation (the state), sampled
 * into a single frame.
 *
 * Body motion lives in body.ts and the emotion layer in emotion.ts. Keeping the two apart is
 * what makes them interchangeable: the state picks an animation, the emotion decides the
 * feeling, and neither knows the other's timeline.
 *
 * React lives in BlobFace, which only schedules this. The animate-preview generator in
 * design/mascot-blob steps the same layers over a fixed timeline, so the preview cannot
 * drift from what the app draws.
 */

/** Blob Studio's default body-motion strength. */
export const MOTION_STRENGTH = 0.6;

/**
 * The glance carries the body, or the mascot reads as a face sliding inside a still shell:
 * the grain leans into the look (pivoting near its base) and sinks a little when looking
 * down. The husk is part of that body, so it tilts with the head instead of standing still.
 */
const LEAN_MAX = 3.2; // degrees
const SINK_MAX = 2.2; // face units
const LEAN_PIVOT_Y = 232; // near the bottom of the grain, in face units

/** A frame only changes when something a path or transform uses changes. */
export type Frame = {
  eye0: string;
  t0: string;
  o0: number;
  eye1: string;
  t1: string;
  o1: number;
  mouth: string;
  mt: string;
  mo: number;
  body: string;
};

export type Engine = {
  /** The face: which emotion, how far the morph is, the eyes it draws. */
  emotion: EmotionTrack;
  blinkStart: number | null;
  last: number;
  stateStart: number;
  lastState: GrainBodyState;
};

export function makeEngine(state: GrainBodyState): Engine {
  return {
    emotion: makeEmotionTrack(0),
    blinkStart: null,
    last: 0,
    stateStart: 0,
    lastState: state,
  };
}

/** Start morphing the face towards expression `index`. */
export function selectExpression(e: Engine, index: number) {
  setEmotion(e.emotion, index);
}

export const sameFrame = (a: Frame, b: Frame) =>
  a.eye0 === b.eye0 &&
  a.t0 === b.t0 &&
  a.o0 === b.o0 &&
  a.eye1 === b.eye1 &&
  a.t1 === b.t1 &&
  a.o1 === b.o1 &&
  a.mouth === b.mouth &&
  a.mt === b.mt &&
  a.mo === b.mo &&
  a.body === b.body;

/** Body transform: the state's own motion, then the lean and sink the glance adds. */
function bodyWithLook(stateBody: string, nx: number, ny: number) {
  const parts = [stateBody];
  if (ny > 0.01) parts.push(`translate(0 ${(ny * SINK_MAX).toFixed(2)})`);
  if (nx > 0.01) {
    parts.push(`rotate(${(nx * LEAN_MAX).toFixed(2)} ${SPHERE_C} ${LEAN_PIVOT_Y})`);
  }
  return parts.filter(Boolean).join(' ');
}

/** The frame before the loop starts: the resting expression, no body motion. */
export function initialFrame(eyeScale: number): Frame {
  const { face, look } = faceFor(emotionAt(0), 1, eyeScale);
  return { ...face, body: bodyWithLook('', look.nx, look.ny) };
}

/**
 * One step of the animation at `now` (milliseconds): advance the emotion spring, take the
 * look the eyes now have, and add the state's body animation. Mutates `e`, which callers own.
 */
export function advanceFrame(
  e: Engine,
  now: number,
  state: GrainBodyState,
  strength: number,
  eyeScale: number,
): Frame {
  const dt = Math.min((now - e.last) / 1000, 0.1);
  e.last = now;

  stepEmotion(e.emotion, dt);

  const { face, look } = faceFor(shownEmotion(e.emotion), blinkScale(e, now), eyeScale);

  if (state !== e.lastState) {
    e.lastState = state;
    e.stateStart = now;
  }
  const stateBody = bodyTransform(MOTION[state] ?? {}, now - e.stateStart, strength);

  return { ...face, body: bodyWithLook(stateBody, look.nx, look.ny) };
}
