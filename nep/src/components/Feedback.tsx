import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { countedOn, isDone, useStore } from '@/store';
import type { Task } from '@/store/types';
import { settledToday } from '@/lib/reminderPlan';
import { TIMING, haptic } from '@/lib/motion';
import { useViewport } from '@/lib/responsive';
import { PALETTE, R, makeStyles, useTheme } from '@/lib/theme';
import { fmtDur, fmtTime } from '@/lib/time';

import { Icon, type IconName } from './Icon';
import { Button, Press, Txt } from './ui';

/** `ms`: how long it stays; bulk changes give the user longer to reach Undo. */
type Toast = { id: number; message: string; icon?: IconName; color?: string; ms?: number; action?: { label: string; run: () => void } };
type Celebration = { count: number; minutes: number };

type Feedback = {
  toast: (t: Omit<Toast, 'id'>) => void;
  celebrate: (c: Celebration) => void;
};

const Ctx = createContext<Feedback | null>(null);

const TOAST_MS = 4500;

/**
 * App-wide feedback layer: the undo toast and the "all done" celebration.
 * Lives above the navigator so it survives screen changes.
 */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [party, setParty] = useState<Celebration | null>(null);
  const seq = useRef(0);

  const value = useMemo<Feedback>(
    () => ({
      toast: (x) => setToast({ ...x, id: ++seq.current }),
      celebrate: (c) => {
        setToast(null);
        setParty(c);
      },
    }),
    [],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && <ToastView key={toast.id} toast={toast} onDone={() => setToast((cur) => (cur?.id === toast.id ? null : cur))} />}
      {party && <CelebrationView party={party} onClose={() => setParty(null)} />}
    </Ctx.Provider>
  );
}

export function useFeedback(): Feedback {
  const f = useContext(Ctx);
  if (!f) throw new Error('useFeedback must be used inside FeedbackProvider');
  return f;
}

// ---------- toast ----------

function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const t = useTheme();
  const st = useSt();
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  const reduce = useReducedMotion();
  const y = useSharedValue(reduce ? 0 : 24);
  const o = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    y.value = withTiming(0, TIMING.base);
    o.value = withTiming(1, { duration: 160 });
    const id = setTimeout(onDone, toast.ms ?? TOAST_MS);
    return () => clearTimeout(id);
  }, [onDone, o, y, toast.ms]);

  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));

  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, st.toastWrap, { paddingBottom: insets.bottom + vp.tabBarH + 12 }]}>
      <Animated.View style={[st.toast, anim]} accessibilityLiveRegion="polite" accessibilityRole="alert">
        {/* Tap the message to dismiss: it can cover the row below it. */}
        <Press onPress={onDone} style={st.toastBody} accessibilityRole="button" accessibilityHint="Chạm để ẩn thông báo">
          {toast.icon && <Icon name={toast.icon} size={20} color={toast.color ?? t.accent} />}
          <Txt v="label" color={t.dark ? t.text : '#FFFFFF'} style={{ flex: 1 }} numberOfLines={2}>
            {toast.message}
          </Txt>
        </Press>
        {toast.action && (
          <Press
            onPress={() => {
              toast.action!.run();
              haptic.tick();
              onDone();
            }}
            hitSlop={10}
            style={st.toastAction}
            accessibilityRole="button">
            <Txt v="label" color={t.accent}>
              {toast.action.label}
            </Txt>
          </Press>
        )}
      </Animated.View>
    </View>
  );
}

// ---------- celebration ----------

const PIECES = 36;

/** Deterministic noise in [0, 1) for piece `i`, property `k`. */
function rand(i: number, k: number): number {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

function CelebrationView({ party, onClose }: { party: Celebration; onClose: () => void }) {
  const t = useTheme();
  const st = useSt();
  const reduce = useReducedMotion();
  const pop = useSharedValue(reduce ? 1 : 0.4);
  const fade = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    fade.value = withTiming(1, { duration: 200 });
    pop.value = withTiming(1, TIMING.base);
  }, [fade, pop]);

  const scrim = useAnimatedStyle(() => ({ opacity: fade.value }));
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }, scrim]}>
        <Press style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Đóng" />
      </Animated.View>
      {!reduce && <Confetti />}
      <View pointerEvents="box-none" style={st.partyCenter}>
        <Animated.View style={[st.partyCard, scrim]}>
          <Animated.View style={[st.partyBadge, badge]}>
            <Icon name="check" size={52} color={t.onAccent} weight={{ ios: 'bold' } as never} />
          </Animated.View>
          <Txt v="h1" style={{ textAlign: 'center' }} accessibilityRole="header">
            Xong hết rồi!
          </Txt>
          <Txt v="sub" style={{ textAlign: 'center' }}>
            Đã hoàn thành {party.count} việc hôm nay{party.minutes ? ` · ${fmtDur(party.minutes)} dự kiến` : ''}. Nghỉ ngơi xứng đáng.
          </Txt>
          <Button label="Tuyệt vời" onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Animated.View>
      </View>
    </View>
  );
}

function Confetti() {
  const { width, height } = useWindowDimensions();
  // Pseudo-random but pure: the same piece always falls the same way.
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        x: rand(i, 1) * width,
        drift: (rand(i, 2) - 0.5) * 120,
        delay: rand(i, 3) * 350,
        duration: 1700 + rand(i, 4) * 1100,
        spin: (rand(i, 5) > 0.5 ? 1 : -1) * (360 + rand(i, 6) * 540),
        w: 7 + rand(i, 7) * 6,
        h: 10 + rand(i, 8) * 8,
        color: PALETTE[i % PALETTE.length],
      })),
    [width],
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Piece key={i} {...p} fall={height + 60} />
      ))}
    </View>
  );
}

function Piece({ x, drift, delay, duration, spin, w, h, color, fall }: { x: number; drift: number; delay: number; duration: number; spin: number; w: number; h: number; color: string; fall: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }));
  }, [delay, duration, p]);
  const anim = useAnimatedStyle(() => ({
    opacity: p.value < 0.85 ? 1 : (1 - p.value) / 0.15,
    transform: [{ translateY: -40 + p.value * fall }, { translateX: p.value * drift }, { rotate: `${p.value * spin}deg` }],
  }));
  return <Animated.View style={[{ position: 'absolute', top: 0, left: x, width: w, height: h, borderRadius: 2, backgroundColor: color }, anim]} />;
}

// ---------- task actions ----------

/**
 * Completing, deleting and moving tasks, with the feedback that goes with them:
 * haptics, an undo toast, and the celebration when the day's last task is ticked.
 */
export function useTaskActions() {
  const { tasks, dispatch } = useStore();
  const { toast, celebrate } = useFeedback();

  const toggleDone = useCallback(
    (task: Task, date: string) => {
      const undo = () => dispatch({ type: 'toggleDone', id: task.id, date });
      dispatch({ type: 'toggleDone', id: task.id, date });
      if (isDone(task, date)) {
        haptic.tick();
        return;
      }
      if (settledToday({ ...task, doneDates: [...task.doneDates, date] }, date)) {
        haptic.success();
        toast({ message: 'Thói quen này đã thành nếp', icon: 'star', color: task.color });
        return;
      }
      const day = countedOn(tasks, date);
      const left = day.filter((x) => x.id !== task.id && !isDone(x, date)).length;
      if (day.length >= 2 && left === 0) {
        haptic.success();
        celebrate({ count: day.length, minutes: day.reduce((n, x) => n + x.duration, 0) });
        return;
      }
      haptic.tick();
      toast({ message: `Đã xong: ${task.title}`, icon: 'checkCircle', color: task.color, action: { label: 'Hoàn tác', run: undo } });
    },
    [tasks, dispatch, toast, celebrate],
  );

  const remove = useCallback(
    (task: Task) => {
      dispatch({ type: 'delete', id: task.id });
      haptic.warn();
      toast({ message: `Đã xóa: ${task.title}`, icon: 'trash', action: { label: 'Hoàn tác', run: () => dispatch({ type: 'add', task }) } });
    },
    [dispatch, toast],
  );

  const move = useCallback(
    (task: Task, start: number) => {
      if (task.start === start) return;
      const prev = task.start;
      dispatch({ type: 'update', id: task.id, patch: { start } });
      haptic.drop();
      toast({
        message: `Đã dời ${task.title} sang ${fmtTime(start)}`,
        icon: 'clock',
        color: task.color,
        action: { label: 'Hoàn tác', run: () => dispatch({ type: 'update', id: task.id, patch: { start: prev } }) },
      });
    },
    [dispatch, toast],
  );

  return { toggleDone, remove, move };
}

const useSt = makeStyles((t) => ({
  toastWrap: { justifyContent: 'flex-end', paddingHorizontal: 16 },
  toastBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 8,
    borderRadius: R.control,
    // Inverted surface so it reads as a transient layer over either theme.
    backgroundColor: t.dark ? t.raised : '#2B2F35',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  toastAction: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  partyCenter: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 28 },
  partyCard: { width: '100%', maxWidth: 360, backgroundColor: t.bg, borderRadius: R.card + 6, padding: 24, alignItems: 'center', gap: 10 },
  partyBadge: {
    width: 96,
    height: 96,
    borderRadius: R.full,
    backgroundColor: t.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
}));
