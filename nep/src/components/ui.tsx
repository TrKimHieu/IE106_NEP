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
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/lib/keyboard';
import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import { F, R, makeStyles, mix, onAccent, taskInk, useTheme } from '@/lib/theme';

import { Icon, type IconName } from './Icon';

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
export function Press({ style, children, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.75, transform: [{ scale: 0.97 }] }]}>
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
}: {
  label: string;
  onPress: () => void;
  /** Fill for `solid`; defaults to the app accent. */
  color?: string;
  variant?: 'solid' | 'ghost' | 'surface';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const t = useTheme();
  const st = useSt();
  const fill = color ?? t.accent;
  const fg = variant === 'solid' ? onAccent(fill) : variant === 'surface' ? t.text : t.sub;
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[
        st.btn,
        variant === 'solid' && { backgroundColor: fill },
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

/** Bottom sheet built on Modal; content slides up over a dimmed backdrop. */
export function Sheet({
  visible,
  onClose,
  children,
  handleColor,
  style,
  scroll = false,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  handleColor?: string;
  style?: StyleProp<ViewStyle>;
  /** Wrap the body in a ScrollView: needed when the content can outgrow a short viewport. */
  scroll?: boolean;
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
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {visible && (
        <View style={st.sheetRoot}>
          <Animated.View entering={layoutAnim(FadeIn.duration(180))} exiting={layoutAnim(FadeOut.duration(150))} style={StyleSheet.absoluteFill}>
            <Pressable style={[st.backdrop, { backgroundColor: t.scrim }]} onPress={onClose} accessibilityLabel="Đóng" />
          </Animated.View>
          <Animated.View
            entering={layoutAnim(SlideInDown.duration(TIMING.base.duration).easing(EASE_OUT))}
            exiting={layoutAnim(SlideOutDown.duration(200))}
            style={[
              st.sheet,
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
            <View style={[st.handle, { backgroundColor: handleColor ?? t.faint }]} />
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
export function Selection({ color, radius }: { color: string; radius: number }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: radius }]} />;
}

/** Round completion toggle. Grows into place when ticked so the action registers. */
export function CheckCircle({
  done,
  color,
  onPress,
  size = 30,
  label,
}: {
  done: boolean;
  color: string;
  onPress: () => void;
  size?: number;
  label?: string;
}) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  // Animate changes only, not the first render: a list of done rows should not all bounce on open.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    // Ticking grows into place; unticking gives a small shrink so it registers too.
    scale.set(done
      ? withSequence(withTiming(0.8, { duration: 0 }), withTiming(1, TIMING.base))
      : withSequence(withTiming(0.85, TIMING.fast), withTiming(1, TIMING.fast)));
  }, [done, reduce, scale]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ring = taskInk(color, t);
  return (
    <Press
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="checkbox"
      accessibilityLabel={label ? `Hoàn thành: ${label}` : 'Hoàn thành'}
      accessibilityState={{ checked: done }}>
      <Animated.View
        style={[
          { width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: done ? color : ring, alignItems: 'center', justifyContent: 'center' },
          anim,
        ]}>
        {done && <Selection color={color} radius={size / 2} />}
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
}));
