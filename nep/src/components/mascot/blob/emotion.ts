import {
  EXPRESSIONS,
  EXPRESSION_COUNT,
  GAZE,
  MOUTHS,
  SPHERE_C,
  SPHERE_R,
  type Ring,
} from './data';
import {
  clamp,
  displayed,
  displayedGaze,
  displayedMouth,
  eyeFrame,
  lookOffset,
  mouthFrame,
  mouthPath,
} from './face';

/**
 * The face's animation: an emotion is one expression's eyes, mouth and glance, and the track
 * moves between emotions with Blob Studio's spring.
 *
 * Nothing here knows about body motion. An emotion can be played while any animation runs —
 * `motion.ts` is the only place the two meet — which is what lets a state change its body and
 * its feelings independently.
 */

/** How much of each expression's own look-direction to apply. */
export const LOOK_AROUND = 0.35;
/** Blob Studio's resting gaze: slightly off-centre reads as alive. */
export const REST_GAZE = { x: 0.22, y: 0 };
/** Expression spring, as authored. */
const SPRING = 7;

/** Where the eyes end up once the glance is applied, and 0..1 values for the body lean. */
export type Look = { x: number; y: number; nx: number; ny: number };

/** One emotion: a still frame of face data, straight out of the expression tables. */
export type Emotion = {
  expression: number;
  rings: Ring[];
  mouth: number[];
  gaze: number[];
};

export function emotionAt(index: number): Emotion {
  const i = ((index % EXPRESSION_COUNT) + EXPRESSION_COUNT) % EXPRESSION_COUNT;
  return { expression: i, rings: EXPRESSIONS[i], mouth: MOUTHS[i], gaze: GAZE[i] };
}

/** The same shape BlobFace's engine has always exposed, so the helpers in face.ts apply. */
export type EmotionTrack = {
  current: Ring[];
  target: Ring[];
  currentMouth: number[];
  targetMouth: number[];
  currentGaze: number[];
  targetGaze: number[];
  expression: number;
  morph: number;
  velocity: number;
};

export function makeEmotionTrack(index = 0): EmotionTrack {
  const e = emotionAt(index);
  return {
    current: e.rings,
    target: e.rings,
    currentMouth: e.mouth,
    targetMouth: e.mouth,
    currentGaze: e.gaze,
    targetGaze: e.gaze,
    expression: e.expression,
    morph: 1,
    velocity: 0,
  };
}

/** Start morphing towards `index`, from wherever the morph currently is. */
export function setEmotion(track: EmotionTrack, index: number) {
  const e = emotionAt(index);
  if (e.expression === track.expression && track.morph >= 1) return;
  track.current = displayed(track);
  track.currentMouth = displayedMouth(track);
  track.currentGaze = displayedGaze(track);
  track.target = e.rings;
  track.targetMouth = e.mouth;
  track.targetGaze = e.gaze;
  track.expression = e.expression;
  track.morph = 0;
  track.velocity = 0;
}

/** One step of the spring, by hand so a morph is never cut when props change mid-flight. */
export function stepEmotion(track: EmotionTrack, dt: number) {
  track.velocity += (-2 * SPRING * track.velocity - SPRING * SPRING * (track.morph - 1)) * dt;
  track.morph += track.velocity * dt;
  if (!Number.isFinite(track.morph)) {
    track.morph = 1;
    track.velocity = 0;
  } else if (track.morph > 0.999 && Math.abs(track.velocity) < 1e-3) {
    track.morph = 1;
    track.velocity = 0;
  }
}

/** The emotion the track is showing right now, mid-morph included. */
export function shownEmotion(track: EmotionTrack): Emotion {
  return {
    expression: track.expression,
    rings: displayed(track),
    mouth: displayedMouth(track),
    gaze: displayedGaze(track),
  };
}

/** The paths and transforms two eyes and a mouth need, in face-space units. */
export type FaceFrame = {
  eye0: string;
  t0: string;
  o0: number;
  eye1: string;
  t1: string;
  o1: number;
  mouth: string;
  mt: string;
  mo: number;
};

/**
 * Draw an emotion: the glance is applied to the rings (so no second offset can slip an eye
 * behind the husk), then the sphere projection places eyes and mouth.
 */
export function faceFor(
  emotion: Emotion,
  blink: number,
  eyeScale: number,
): { face: FaceFrame; look: Look } {
  const look = lookOffset(emotion.gaze, LOOK_AROUND, REST_GAZE);
  const rings = emotion.rings.map(
    ring => ring.map(pt => [pt[0] + look.x, pt[1] + look.y] as [number, number]) as Ring,
  );

  const eye = (i: number) => eyeFrame(rings[i], undefined, blink, 0, [eyeScale, 1]);
  const e0 = eye(0);
  const e1 = eye(1);

  // The mouth takes the same sphere projection as the eyes, but blinking never touches it.
  const geom = mouthFrame(rings, emotion.mouth);
  const baseLongitude = Math.asin(clamp((geom.x - SPHERE_C) / SPHERE_R, -1, 1));
  const depth = Math.cos(baseLongitude);
  const perspective = Math.max(depth, 0.02) / Math.max(Math.cos(baseLongitude), 0.02);

  return {
    look,
    face: {
      eye0: e0.d,
      t0: e0.transform,
      o0: e0.opacity,
      eye1: e1.d,
      t1: e1.transform,
      o1: e1.opacity,
      mouth: mouthPath(geom, emotion.mouth),
      mt:
        `translate(${(SPHERE_C + SPHERE_R * Math.sin(baseLongitude)).toFixed(2)} ${geom.y.toFixed(
          2,
        )}) scale(${clamp(perspective, 0.02, 2.4).toFixed(4)} 1) translate(${(-geom.x).toFixed(
          2,
        )} ${(-geom.y).toFixed(2)})`,
      mo: depth > 0.02 ? 1 : 0,
    },
  };
}
