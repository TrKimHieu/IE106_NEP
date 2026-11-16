import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

/**
 * Reanimated layout animations (entering/exiting) on web mount the view with
 * `visibility: hidden` and reveal it on the first animation frame. A throttled
 * or background tab never gets that frame, so the content stays invisible.
 * On web we skip them: content shows at once, the native apps keep the motion.
 */
export function layoutAnim<T>(anim: T): T | undefined {
  return Platform.OS === 'web' ? undefined : anim;
}

/**
 * One deceleration curve for every move in the app. No springs: things glide
 * into place along a single curve and stop, never overshoot or wobble.
 */
export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

export const TIMING = {
  /** Small feedback: lifting a row, a tick. */
  fast: { duration: 180, easing: EASE_OUT },
  /** Things entering: sheets, toasts, list rows, cards. */
  base: { duration: 280, easing: EASE_OUT },
  /** Changing what the screen shows: the day/week/month switch, page turns. */
  screen: { duration: 320, easing: EASE_OUT },
} as const;

/**
 * Gap between the control starting to move and the new content arriving.
 * Long enough that the eye registers "the switch moved first", short enough
 * that the result is on screen well under half a second.
 */
export const SWITCH_DELAY = 60;

const native = Platform.OS !== 'web';

/** Haptic feedback, silent on web. */
export const haptic = {
  /** Crossing a threshold, picking something up. */
  tick: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  /** Dropping a dragged task. */
  drop: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  success: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
