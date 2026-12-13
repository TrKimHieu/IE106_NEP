import { useEffect, useRef, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useKeyboardHeight } from '@/lib/keyboard';
import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import { F, R, makeStyles, markColor, mix, onAccent, taskInk, textFill, useTheme } from '@/lib/theme';

import { Icon, type IconName } from './Icon';
import { useTour, useTourTarget } from './tour/session';
import { STEPS, type TourTargetId } from './tour/steps';

// ---------- type scale ----------

const TYPE = {
  display: { fontFamily: F.black, fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  h1: { fontFamily: F.black, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: F.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  title: { fontFamily: F.semibold, fontSize: 17, lineHeight: 22 },
  label: { fontFamily: F.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 23 },
  sub: { fontFamily: F.medium, fontSize: 14, lineHeight: 19 },
  caption: { fontFamily: F.medium, fontSize: 12, lineHeight: 16 },
  mono: { fontFamily: F.mono, fontSize: 13, lineHeight: 17, fontVariant: ['tabular-nums'] },
  number: { fontFamily: F.black, fontSize: 30, lineHeight: 34, fontVariant: ['tabular-nums'], letterSpacing: -0.6 },
} satisfies Record<string, TextStyle>;

export type TxtVariant = keyof typeof TYPE;

/** All app text goes through here so the type scale stays consistent. */
export function Txt({
  v = 'body',
  color,
  style,
  ...rest
}: TextProps & { v?: TxtVariant; color?: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  const muted = v === 'sub' || v === 'caption' || v === 'mono';
  return <Text {...rest} style={[TYPE[v], { color: color ?? (muted ? t.sub : t.text) }, style]} />;
}

// ---------- interaction ----------

/** Pressable with a small physical push. */
export function Press({ style, children, pressEffect = true, tourTarget, tourManual, tourControl, onPress, ...rest }: PressableProps & {
  style?: StyleProp<ViewStyle>; children?: ReactNode; pressEffect?: boolean; tourTarget?: TourTargetId; tourManual?: boolean; tourControl?: boolean;
}) {
  const tour = useTour();
  const ref = useTourTarget(tourTarget);
  const step = tour?.run && STEPS[tour.run.index];
  const blocked = !!step && !tourControl && (!tourTarget || !(step.target as readonly string[]).includes(tourTarget));
  return (
    <Pressable {...rest} ref={tourTarget ? ref : undefined} collapsable={tourTarget ? false : undefined}
      {...(blocked ? { importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true, focusable: false, tabIndex: -1 } : {})}
      onPress={onPress && !blocked ? (event) => {
        if (!tourControl && tour && !tour.allows(tourTarget)) return;
        onPress(event);
        if (tourTarget && !tourManual) tour?.advance(tourTarget);
      } : undefined}
      style={({ pressed }) => [style, pressed && pressEffect && !blocked && { opacity: 0.75, transform: [{ scale: 0.97 }] }]}>
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  color,
  variant = 'solid',
  icon,
  style,
  disabled,
  tourTarget,
  tourManual,
  tourControl,
}: {
  label: string;
  onPress: () => void;
  /** Fill for `solid`; defaults to the app accent. */
  color?: string;
  variant?: 'solid' | 'ghost' | 'surface' | 'danger';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  tourTarget?: TourTargetId;
  tourManual?: boolean;
  tourControl?: boolean;
}) {
  const t = useTheme();
  const st = useSt();
  const solid = variant === 'solid';
  const solidFill = textFill(color ?? t.accent);
  const fg = solid ? onAccent(solidFill) : variant === 'danger' ? t.danger : variant === 'surface' ? t.text : t.sub;
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      tourTarget={tourTarget}
      tourManual={tourManual}
      tourControl={tourControl}
      style={[
        st.btn,
        solid && { backgroundColor: solidFill },
        variant === 'surface' && { backgroundColor: t.surface },
        disabled && { opacity: 0.4 },
        style,
      ]}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Text style={[st.btnText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Press>
  );
}

// ---------- surfaces ----------

/**
 * Bottom sheet built on Modal; content slides up over a dimmed backdrop.
 * Drag the strip at the top down to close it, like a native sheet.
 */
export function Sheet({
  visible,
  onClose,
  children,
  handleColor,
  style,
  scroll = false,
  overlay,
  lockDismiss,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  handleColor?: string;
  style?: StyleProp<ViewStyle>;
  /** Wrap the body in a ScrollView: needed when the content can outgrow a short viewport. */
  scroll?: boolean;
  overlay?: ReactNode;
  lockDismiss?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const t = useTheme();
  const st = useSt();
  // Lift the whole sheet above the keyboard. Reading the keyboard height beats
  // KeyboardAvoidingView here too: the same value positions and caps the sheet.
  // Both platforms pad: on Android a statusBarTranslucent Modal is its own window that
  // the app's adjustResize does not shrink, so the keyboard covered the rename field.
  const kb = useKeyboardHeight();

  // Drag down from the top strip to close. The card follows the finger, then either
  // snaps back or slides away before the parent hides the sheet.
  const y = useSharedValue(0);
  const close = () => {
    y.value = 0;
    onClose();
  };
  const pan = usePanGesture({
    enabled: !lockDismiss,
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onUpdate: (e) => {
      'worklet';
      y.value = Math.max(0, e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 110) {
        y.value = withTiming(height, { duration: 180, easing: EASE_OUT }, (done) => {
          if (done) scheduleOnRN(close);
        });
      } else {
        y.value = withTiming(0, TIMING.fast);
      }
    },
  });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {visible && (
        <View style={st.sheetRoot}>
          <Animated.View entering={layoutAnim(FadeIn.duration(180))} exiting={layoutAnim(FadeOut.duration(150))} style={StyleSheet.absoluteFill}>
            <Pressable style={[st.backdrop, { backgroundColor: t.scrim }]} onPress={lockDismiss ? undefined : onClose} accessibilityLabel="Đóng" accessible={!lockDismiss} />
          </Animated.View>
          {/* The drag sits on an inner view: the slide-in animation owns the outer transform. */}
          <Animated.View
            entering={layoutAnim(SlideInDown.duration(TIMING.base.duration).easing(EASE_OUT))}
            exiting={layoutAnim(SlideOutDown.duration(200))}>
            <Animated.View
              style={[
                st.sheet,
                dragStyle,
                {
                  // The keyboard covers the home-indicator strip, so its inset is not
                  // needed while it is up; only a small gap above the keyboard edge.
                  paddingBottom: kb > 0 ? 16 : Math.max(insets.bottom, 16) + 8,
                  paddingLeft: Math.max(20, insets.left),
                  paddingRight: Math.max(20, insets.right),
                  // 92% of the window ignored the notch and the status bar; cap to the
                  // visible area instead, minus whatever the keyboard takes.
                  maxHeight: height - insets.top - 16 - kb,
                  // Lifts the sheet off the keyboard without padding the root, which
                  // would shrink the full-screen backdrop and leave an undimmed strip.
                  marginBottom: kb,
                },
                style,
              ]}>
              <GestureDetector gesture={pan}>
                <View style={st.grip}>
                  <View style={[st.handle, { backgroundColor: handleColor ?? t.faint }]} />
                </View>
              </GestureDetector>
              {scroll ? (
                <ScrollView
                  style={st.sheetBody}
                  contentContainerStyle={st.sheetBodyContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}>
                  {children}
                </ScrollView>
              ) : (
                children
              )}
            </Animated.View>
          </Animated.View>
          {overlay}
        </View>
      )}
    </Modal>
  );
}

/**
 * Filled selection background, mounted only while selected.
 * Toggling backgroundColor on an existing View loses its borderRadius on
 * Android (new architecture): the background drawable is created without it.
 * A freshly mounted View gets both props at once, so it stays rounded.
 */
export function Selection({ color, radius, still }: { color: string; radius: number; still?: boolean }) {
  return <Animated.View pointerEvents="none" entering={still ? undefined : layoutAnim(ZoomIn.duration(TIMING.fast.duration).easing(EASE_OUT))}
    style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: radius }]} />;
}

/** Scale bounce when something is ticked or unticked, but not on first render: a list of done rows should not all bounce on open. */
function useTickScale(done: boolean) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    // Ticking grows into place; unticking gives a small shrink so it registers too.
    scale.set(done
      ? withSequence(withTiming(0.8, { duration: 0 }), withTiming(1, TIMING.base))
      : withSequence(withTiming(0.85, TIMING.fast), withTiming(1, TIMING.fast)));
  }, [done, reduce, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

/** The parent owns the checkbox interaction; both states use the same rounded square. */
export function SubtaskMark({ done, color }: { done: boolean; color: string }) {
  const t = useTheme();
  const anim = useTickScale(done);
  return (
    <Animated.View pointerEvents="none" style={[{
      width: 24, height: 24, borderRadius: 7,
      borderWidth: done ? 0 : 2, borderColor: markColor(color, t.surface),
      alignItems: 'center', justifyContent: 'center',
    }, anim]}>
      {done && <Selection still color={color} radius={7} />}
      {done && <Icon name="check" size={14} color={onAccent(color)} />}
    </Animated.View>
  );
}

/** Round completion toggle. Grows into place when ticked so the action registers. */
export function CheckCircle({
  done,
  color,
  onPress,
  size = 30,
  label,
  tourTarget,
}: {
  done: boolean;
  color: string;
  onPress: () => void;
  size?: number;
  label?: string;
  tourTarget?: TourTargetId;
}) {
  const t = useTheme();
  const anim = useTickScale(done);
  return (
    <Press
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="checkbox"
      accessibilityLabel={label ? `Hoàn thành: ${label}` : 'Hoàn thành'}
      tourTarget={tourTarget}
      tourManual
      accessibilityState={{ checked: done }}>
      <Animated.View
        style={[
          {
            width: size, height: size, borderRadius: size / 2,
            borderWidth: done ? 0 : 2, borderColor: markColor(color, t.surface),
            alignItems: 'center', justifyContent: 'center',
          },
          anim,
        ]}>
        {done && <Selection still color={color} radius={size / 2} />}
        {done && <Icon name="check" size={size * 0.55} color={onAccent(color)} weight={{ ios: 'bold' } as never} />}
      </Animated.View>
    </Press>
  );
}

export function SectionTitle({ children, right, style }: { children: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 }, style]}>
      <Txt v="h2">{children}</Txt>
      {right}
    </View>
  );
}

/**
 * A capsule holding a task icon. Solid = the task has started (or is past);
 * soft = still ahead. Taller for longer tasks.
 */
export function IconBubble({
  icon,
  color,
  filled,
  size = 52,
  height,
}: {
  icon: IconName;
  color: string;
  filled: boolean;
  size?: number;
  height?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size,
        height: height ?? size,
        borderRadius: size / 2,
        backgroundColor: filled ? color : mix(color, t.surface, t.dark ? 0.22 : 0.16),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={icon} size={size * 0.44} color={filled ? onAccent(color) : taskInk(color, t)} />
    </View>
  );
}

/** Small rounded label, e.g. "Hằng ngày". */
export function Pill({ children, color, icon }: { children: ReactNode; color?: string; icon?: IconName }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: t.chip, borderRadius: R.full, paddingHorizontal: 8, height: 22 }}>
      {icon && <Icon name={icon} size={12} color={color ?? t.sub} />}
      <Txt v="caption" color={color}>
        {children}
      </Txt>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  btn: {
    height: 56,
    borderRadius: R.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 22,
  },
  btnText: { fontFamily: F.bold, fontSize: 17 },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: t.bg,
    borderTopLeftRadius: R.card,
    borderTopRightRadius: R.card,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetBody: { flexGrow: 0, flexShrink: 1 },
  sheetBodyContent: { paddingBottom: 4 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 18 },
  // Hit area for the drag, without moving the handle: the padding is cancelled by the margins.
  grip: { alignSelf: 'stretch', alignItems: 'center', paddingTop: 6, marginTop: -6, paddingBottom: 10, marginBottom: -10 },
}));
