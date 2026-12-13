import { FACE_CENTRE, GAZE_TRAVEL, SPHERE_C, SPHERE_R, type Ring } from './data';

/**
 * Blob Studio's maths, lifted out of its DOM renderer unchanged.
 *
 * Body motion lives in body.ts and the emotion layer in emotion.ts; this file is the shared
 * geometry both of them — and the renderer — work in.
 */

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export const toPath = (ring: Ring) =>
  'M' + ring.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';

export const clone = (rings: Ring[]): Ring[] =>
  rings.map(r => r.map(p => [p[0], p[1]] as [number, number]));

export const ringCentre = (ring: Ring): [number, number] => {
  let x = 0;
  let y = 0;
  for (const p of ring) {
    x += p[0];
    y += p[1];
  }
  return [x / ring.length, y / ring.length];
};

/**
 * The mouth hangs off the eyes: centred under the pair, tilted with them, and pushed clear
 * of whichever eye is tallest, so it stays coherent as the eyes move.
 */
export function mouthFrame(rings: Ring[], spec: number[]) {
  const c0 = ringCentre(rings[0]);
  const c1 = ringCentre(rings[1]);
  const theta = Math.atan2(c1[1] - c0[1], c1[0] - c0[0]);
  let halfHeight = 0;
  for (const ring of rings) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of ring) {
      if (p[1] < lo) lo = p[1];
      if (p[1] > hi) hi = p[1];
    }
    halfHeight = Math.max(halfHeight, (hi - lo) / 2);
  }
  const drop = halfHeight + spec[2];
  return {
    x: (c0[0] + c1[0]) / 2 - Math.sin(theta) * drop,
    y: (c0[1] + c1[1]) / 2 + Math.cos(theta) * drop,
    angle: theta + (spec[3] * Math.PI) / 180,
  };
}

export function mouthPath(frame: { x: number; y: number; angle: number }, spec: number[]) {
  const ca = Math.cos(frame.angle);
  const sa = Math.sin(frame.angle);
  const at = (lx: number, ly: number) =>
    [frame.x + lx * ca - ly * sa, frame.y + lx * sa + ly * ca] as [number, number];
  const a = at(-spec[0], 0);
  const c = at(0, spec[1]);
  const b = at(spec[0], 0);
  return (
    'M' + a[0].toFixed(2) + ' ' + a[1].toFixed(2) +
    ' Q' + c[0].toFixed(2) + ' ' + c[1].toFixed(2) +
    ' ' + b[0].toFixed(2) + ' ' + b[1].toFixed(2)
  );
}

/** Face-space transform placing the face inside the silhouette. */
export const anchorTransform = (
  a: { x: number; y: number; scale: number },
  pivot: [number, number] = FACE_CENTRE,
) => `translate(${a.x} ${a.y}) scale(${a.scale}) translate(${-pivot[0]} ${-pivot[1]})`;

/* ----------------------------------------------------------------- helpers */

export function displayed(e: { current: Ring[]; target: Ring[]; morph: number }): Ring[] {
  const m = clamp(e.morph, 0, 1);
  return e.current.map((ring, eye) =>
    ring.map(
      (p, i) =>
        [
          p[0] + (e.target[eye][i][0] - p[0]) * m,
          p[1] + (e.target[eye][i][1] - p[1]) * m,
        ] as [number, number],
    ),
  );
}

export function displayedMouth(e: {
  currentMouth: number[];
  targetMouth: number[];
  morph: number;
}) {
  const m = clamp(e.morph, 0, 1);
  return e.currentMouth.map((v, i) => v + (e.targetMouth[i] - v) * m);
}

export function displayedGaze(e: {
  currentGaze: number[];
  targetGaze: number[];
  morph: number;
}) {
  const m = clamp(e.morph, 0, 1);
  return e.currentGaze.map((v, i) => v + (e.targetGaze[i] - v) * m);
}

export function blinkScale(e: { blinkStart: number | null }, now: number) {
  if (e.blinkStart === null) return 1;
  const t = (now - e.blinkStart) / 320;
  if (t >= 1) {
    e.blinkStart = null;
    return 1;
  }
  // Fast close, slower open.
  return Math.max(t < 0.42 ? 1 - t / 0.42 : (t - 0.42) / 0.58, 0.04);
}

/**
 * One eye's path plus the transform that puts it on the sphere. `turn` is a head turn in
 * radians; the eye's own longitude decides how much of that turn it feels.
 */
export function eyeFrame(
  ring: Ring,
  gaze: { x: number; y: number } = { x: 0, y: 0 },
  blink = 1,
  turn = 0,
  scale: [number, number] = [1, 1],
) {
  const c = ringCentre(ring);
  const baseLongitude = Math.asin(clamp((c[0] - SPHERE_C) / SPHERE_R, -1, 1));
  const longitude = baseLongitude + turn;
  const depth = Math.cos(longitude);
  const perspective = Math.max(depth, 0.02) / Math.max(Math.cos(baseLongitude), 0.02);
  return {
    d: toPath(ring),
    transform:
      `translate(${(SPHERE_C + SPHERE_R * Math.sin(longitude) + gaze.x).toFixed(2)} ${(
        c[1] + gaze.y
      ).toFixed(2)}) scale(${clamp(perspective * scale[0], 0.02, 2.4).toFixed(4)} ${clamp(
        blink * scale[1],
        0.02,
        2.4,
      ).toFixed(4)}) translate(${(-c[0]).toFixed(2)} ${(-c[1]).toFixed(2)})`,
    opacity: depth > 0.02 ? 1 : 0,
  };
}

/**
 * How far the eyes may travel, in face units: right and down only.
 *
 * The husk sits in front of the face, so a glance up or to the left either hides the eyes
 * behind it or reads as a head turn the leaf cannot follow. Right-and-down is the one
 * direction where the face, the grain and the husk agree.
 */
export const LOOK_LIMIT = { right: 8, down: 4 };

/**
 * The one look this mascot is allowed: an expression's own glance, the resting gaze, both
 * clamped to the safe quadrant, plus 0..1 values for whatever leans with it.
 */
export function lookOffset(
  expressionGaze: number[],
  lookAround: number,
  rest: { x: number; y: number },
) {
  const x = clamp(expressionGaze[0] * lookAround + rest.x * GAZE_TRAVEL.x, 0, LOOK_LIMIT.right);
  const y = clamp(expressionGaze[1] * lookAround + rest.y * GAZE_TRAVEL.y, 0, LOOK_LIMIT.down);
  return { x, y, nx: x / LOOK_LIMIT.right, ny: y / LOOK_LIMIT.down };
}
