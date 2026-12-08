import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Hạt Nếp: the app's own mascot, a white rice grain held in its brown husk.
 * Drawn here (no vendor data). Lively the way animated mascots are: it blinks,
 * glances around, and each mood has its own eyes, mouth and body motion.
 */
export type MascotState =
  | 'sleeping'
  | 'idle'
  | 'bored'
  | 'working'
  | 'thinking'
  | 'progress'
  | 'uploading'
  | 'celebrate'
  | 'proud'
  | 'happy'
  | 'alerting'
  | 'sad'
  | 'confused'
  | 'listening'
  | 'excited';

// Fixed colours: the mascot reads as a rice grain in every theme and accent.
const GRAIN = '#FFFFFF';
const HUSK = '#B97A56';
const INK = '#1E1E1E';
const VIEW_BOX = '-11 0 122 122';
/** Eye line, as a fraction of the box height: blinking squashes around it. */
const EYE_ORIGIN = '50% 37%';

const GRAIN_PATH = 'M53 4 C 68 16, 86 42, 86 66 C 86 90, 70 104, 50 104 C 30 104, 14 90, 14 66 C 14 42, 36 16, 53 4 Z';
const HUSK_PATH = 'M6 40 C 30 42, 46 60, 54 86 C 62 74, 76 68, 92 66 C 94 96, 74 116, 52 116 C 28 116, 10 98, 6 40 Z';

type Eyes = 'open' | 'happy' | 'closed' | 'wide' | 'sad' | 'half';
type Mouth = 'none' | 'smile' | 'frown' | 'o';
type Motion = { bob: number; period: number; tilt: number; pulse: number; jitter?: boolean };

const MOOD: Record<MascotState, { eyes: Eyes; mouth: Mouth; gaze?: [number, number]; lean?: number; motion: Motion }> = {
  idle: { eyes: 'open', mouth: 'none', motion: { bob: 2, period: 2400, tilt: 0, pulse: 0 } },
  listening: { eyes: 'open', mouth: 'none', lean: 6, motion: { bob: 1.5, period: 1800, tilt: 3, pulse: 0 } },
  thinking: { eyes: 'open', mouth: 'none', gaze: [3, -3], motion: { bob: 1, period: 2600, tilt: 4, pulse: 0 } },
  working: { eyes: 'open', mouth: 'none', gaze: [0, 2], motion: { bob: 2, period: 800, tilt: 0, pulse: 0 } },
  progress: { eyes: 'open', mouth: 'none', gaze: [0, 2], motion: { bob: 2, period: 800, tilt: 0, pulse: 0 } },
  uploading: { eyes: 'open', mouth: 'none', gaze: [0, -3], motion: { bob: 3, period: 900, tilt: 0, pulse: 0 } },
  happy: { eyes: 'happy', mouth: 'smile', motion: { bob: 3, period: 1200, tilt: 2, pulse: 0 } },
  proud: { eyes: 'happy', mouth: 'smile', lean: -4, motion: { bob: 1.5, period: 2000, tilt: 0, pulse: 0.03 } },
  celebrate: { eyes: 'happy', mouth: 'o', motion: { bob: 9, period: 620, tilt: 5, pulse: 0.05 } },
  excited: { eyes: 'wide', mouth: 'o', motion: { bob: 6, period: 520, tilt: 0, pulse: 0.04 } },
  alerting: { eyes: 'wide', mouth: 'none', motion: { bob: 0, period: 140, tilt: 0, pulse: 0, jitter: true } },
  sad: { eyes: 'sad', mouth: 'frown', gaze: [0, 3], motion: { bob: 1, period: 3200, tilt: 0, pulse: 0 } },
  bored: { eyes: 'half', mouth: 'none', gaze: [-2, 1], motion: { bob: 1, period: 3600, tilt: 3, pulse: 0 } },
  confused: { eyes: 'open', mouth: 'none', lean: -8, gaze: [2, -1], motion: { bob: 1, period: 2200, tilt: 2, pulse: 0 } },
  sleeping: { eyes: 'closed', mouth: 'none', motion: { bob: 0, period: 3200, tilt: 0, pulse: 0.025 } },
};

function EyeShapes({ eyes }: { eyes: Eyes }) {
  const arc = (d: string, w = 5) => <Path d={d} stroke={INK} strokeWidth={w} fill="none" strokeLinecap="round" />;
  switch (eyes) {
    case 'happy':
      return <>{arc('M35 44 Q41 34 47 44')}{arc('M57 46 Q63 36 69 46')}</>;
    case 'closed':
      return <>{arc('M35 42 Q41 47 47 42', 4)}{arc('M57 44 Q63 49 69 44', 4)}</>;
    case 'wide':
      return <><Circle cx={41} cy={41} r={8} fill={INK} /><Circle cx={63} cy={43} r={8} fill={INK} /></>;
    case 'sad':
      return (
        <>
          <Rect x={37} y={36} width={9} height={16} rx={4.5} fill={INK} transform="rotate(-14 41 44)" />
          <Rect x={59} y={38} width={9} height={16} rx={4.5} fill={INK} transform="rotate(14 63 46)" />
        </>
      );
    case 'half':
      return (
        <>
          <Rect x={36} y={40} width={10} height={9} rx={4} fill={INK} />
          <Rect x={58} y={42} width={10} height={9} rx={4} fill={INK} />
        </>
      );
    default:
      // The sketch's eyes: two tall capsules, the left one leaning with the grain's tip.
      return (
        <>
          <Rect x={36} y={30} width={10} height={22} rx={5} fill={INK} transform="rotate(8 41 41)" />
          <Rect x={58} y={32} width={10} height={22} rx={5} fill={INK} transform="rotate(-4 63 43)" />
        </>
      );
  }
}

function MouthShape({ mouth }: { mouth: Mouth }) {
  if (mouth === 'smile') return <Path d="M45 60 Q52 67 59 60" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />;
  if (mouth === 'frown') return <Path d="M46 65 Q52 60 58 65" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />;
  if (mouth === 'o') return <Circle cx={52} cy={63} r={4.5} fill={INK} />;
  return null;
}

/** A loop that runs while mounted and not reduced; restarts when its inputs change. */
function useLoop(make: () => Animated.CompositeAnimation | null, deps: unknown[]) {
  useEffect(() => {
    const anim = make();
    anim?.start();
    return () => anim?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function Mascot({ state, size = 96 }: { state: MascotState; size?: number }) {
  const still = useReducedMotion();
  const mood = MOOD[state];
  const unit = size / 122; // view-box unit -> points

  const [phase] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(1));
  const [look] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [pop] = useState(() => new Animated.Value(1));

  // Body: one 0..1 phase drives bob, tilt and pulse so they stay in step.
  useLoop(() => {
    phase.setValue(0);
    if (still) return null;
    const m = mood.motion;
    return Animated.loop(
      Animated.timing(phase, { toValue: 1, duration: m.period, easing: m.jitter ? Easing.linear : Easing.inOut(Easing.sin), useNativeDriver: true }),
    );
  }, [state, still]);

  // A small pop on every mood change, so a new face registers.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (still) return;
    pop.setValue(0.9);
    Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [state, still, pop]);

  // Blink every few seconds, only for eyes that are open.
  const canBlink = mood.eyes === 'open' || mood.eyes === 'wide' || mood.eyes === 'sad' || mood.eyes === 'half';
  useEffect(() => {
    if (still || !canBlink) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        Animated.sequence([
          Animated.timing(blink, { toValue: 0.1, duration: 70, useNativeDriver: true }),
          Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: true }),
        ]).start(next);
      }, 2200 + Math.random() * 2800);
    };
    next();
    return () => clearTimeout(timer);
  }, [still, canBlink, blink]);

  // Gaze: a mood's fixed look, or (idle) glancing around now and then.
  useEffect(() => {
    const go = (x: number, y: number) => Animated.spring(look, { toValue: { x: x * unit, y: y * unit }, friction: 6, useNativeDriver: true }).start();
    const [gx, gy] = mood.gaze ?? [0, 0];
    go(gx, gy);
    if (still || state !== 'idle') return;
    const id = setInterval(() => go((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 4), 2600);
    return () => clearInterval(id);
  }, [state, still, unit, look, mood.gaze]);

  const m = mood.motion;
  const wave = (a: number) => phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, a, 0] });
  const body = [
    { translateY: Animated.multiply(wave(m.bob * unit), -1) },
    {
      rotate: m.jitter
        ? phase.interpolate({ inputRange: [0, 0.25, 0.75, 1], outputRange: ['0deg', '-5deg', '5deg', '0deg'] })
        : phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [`${(mood.lean ?? 0) - m.tilt}deg`, `${(mood.lean ?? 0) + m.tilt}deg`, `${(mood.lean ?? 0) - m.tilt}deg`] }),
    },
    { scale: Animated.multiply(pop, Animated.add(1, wave(m.pulse))) },
  ];

  return (
    <Animated.View aria-hidden style={{ width: size, height: size, transform: body, transformOrigin: '50% 92%' }}>
      <Svg width={size} height={size} viewBox={VIEW_BOX} style={StyleSheet.absoluteFill}>
        <Path d={GRAIN_PATH} fill={GRAIN} />
        <MouthShape mouth={mood.mouth} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [...look.getTranslateTransform(), { scaleY: blink }], transformOrigin: EYE_ORIGIN }]}>
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
          <EyeShapes eyes={mood.eyes} />
        </Svg>
      </Animated.View>
      {/* The husk sits in front of the face, so eyes glancing down tuck behind it like in the sketch. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
          <Path d={HUSK_PATH} fill={HUSK} />
        </Svg>
      </View>
    </Animated.View>
  );
}

/** Disc behind the mascot (logo green): a white grain would vanish on a pastel accent. */
export const MASCOT_BG = '#1B5E3F';

/** Same shapes for static uses (logo): grain, husk, resting eyes. */
export const GRAIN_SHAPES = { GRAIN_PATH, HUSK_PATH, GRAIN, HUSK, INK };
