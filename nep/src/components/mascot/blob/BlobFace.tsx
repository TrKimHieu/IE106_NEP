import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { GRAIN, INK, VIEW_BOX, type HuskLeaf } from './art';
import {
  BLINK,
  EXPR_CADENCE,
  EYE_SCALE,
  FACE_PIVOT,
  GRAIN_PATH,
  MOUTH_STROKE,
  POOLS,
  SHAPE_ANCHOR,
  SHAPE_FIT,
  type GrainBodyState,
} from './data';
import { anchorTransform } from './face';
import {
  advanceFrame,
  initialFrame,
  makeEngine,
  MOTION_STRENGTH,
  sameFrame,
  selectExpression,
  type Engine,
  type Frame,
} from './motion';

/**
 * Hạt Nếp's face, drawn natively from Blob Studio's tables (see data.ts).
 *
 * Blob Studio exports a DOM component: it sets attributes on SVG nodes directly, parses its
 * silhouette with innerHTML and reads matchMedia. None of that exists in React Native, so
 * this is a renderer for the same data instead — same spring morph, same sphere projection,
 * same body motion, expressed as react-native-svg props.
 *
 * The maths lives in motion.ts and the artwork in art.ts, so the animate-preview generator in
 * design/mascot-blob renders from the same source. This file is only scheduling and props.
 */

const now = () => performance.now();

export function BlobFace({
  state,
  size,
  ink = INK,
  grain = GRAIN,
  eyeScale = EYE_SCALE,
  husk,
  showMouth = true,
  motionStrength = MOTION_STRENGTH,
}: {
  state: GrainBodyState;
  size: number;
  ink?: string;
  grain?: string;
  eyeScale?: number;
  /** Drawn after the face, in the same body transform: the leaves that cross in front. */
  husk?: HuskLeaf[];
  showMouth?: boolean;
  motionStrength?: number;
}) {
  const still = useReducedMotion();
  const strength = still ? 0 : motionStrength;
  const clipId = `nep-face-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // The engine is mutable animation state, stepped by the frame loop below. It is read and
  // written inside effects only, so it never has to survive a render.
  const engineRef = useRef<Engine | null>(null);

  const [frame, setFrame] = useState<Frame>(() => initialFrame(EYE_SCALE));

  const changeExpression = useCallback((index: number) => {
    const e = engineRef.current;
    if (e) selectExpression(e, index);
  }, []);

  // Engine first, then the state's resting expression.
  useEffect(() => {
    if (!engineRef.current) engineRef.current = makeEngine(state);
    engineRef.current.stateStart = now();
    engineRef.current.lastState = state;
    changeExpression(POOLS[state][0]);
  }, [state, changeExpression]);

  // A state picks at random from its pool on a cadence, which is what makes it unscripted.
  useEffect(() => {
    const [lo, hi] = EXPR_CADENCE[state];
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      timer = setTimeout(
        () => {
          const pool = POOLS[state];
          const current = engineRef.current?.emotion.expression;
          const alternatives = pool.filter(x => x !== current);
          changeExpression(
            alternatives.length
              ? alternatives[Math.floor(Math.random() * alternatives.length)]
              : pool[0],
          );
          tick();
        },
        lo + Math.random() * (hi - lo),
      );
    };
    tick();
    return () => clearTimeout(timer);
  }, [state, changeExpression]);

  useEffect(() => {
    const cadence = BLINK[state];
    if (!cadence) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      timer = setTimeout(
        () => {
          const engine = engineRef.current;
          if (engine) engine.blinkStart = now();
          tick();
        },
        cadence[0] + Math.random() * (cadence[1] - cadence[0]),
      );
    };
    tick();
    return () => clearTimeout(timer);
  }, [state]);

  const strengthRef = useRef(strength);
  useEffect(() => {
    strengthRef.current = strength;
  }, [strength]);

  useEffect(() => {
    let raf = 0;

    const step = (t: number) => {
      raf = requestAnimationFrame(step);
      const engine = engineRef.current;
      if (!engine) return;
      const next = advanceFrame(engine, t, state, strengthRef.current, eyeScale);
      setFrame(prev => (sameFrame(prev, next) ? prev : next));
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [state, eyeScale]);

  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX} aria-hidden>
      <Defs>
        <ClipPath id={clipId}>
          {/* The fit lives on the path: a <g> inside a clip path is ignored. */}
          <Path d={GRAIN_PATH} transform={SHAPE_FIT} />
        </ClipPath>
      </Defs>
      <G transform={frame.body || undefined}>
        <G transform={SHAPE_FIT}>
          <Path d={GRAIN_PATH} fill={grain} />
        </G>
        <G clipPath={`url(#${clipId})`}>
          <G transform={anchorTransform(SHAPE_ANCHOR, FACE_PIVOT)}>
            <Path d={frame.eye0} transform={frame.t0} fill={ink} opacity={frame.o0} />
            <Path d={frame.eye1} transform={frame.t1} fill={ink} opacity={frame.o1} />
            {showMouth && (
              <Path
                d={frame.mouth}
                transform={frame.mt}
                fill="none"
                stroke={ink}
                strokeWidth={MOUTH_STROKE}
                strokeLinecap="round"
                opacity={frame.mo}
              />
            )}
          </G>
        </G>
        {husk?.map((leaf, i) => (
          // Front of the face, welded to the grain: the leaves turn with the head because the
          // whole frame turns, so they never sit still while the eyes move.
          <Path key={i} d={leaf.d} fill={leaf.fill} />
        ))}
      </G>
    </Svg>
  );
}
