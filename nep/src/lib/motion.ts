import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Reanimated layout animations (entering/exiting) on web mount the view with
 * `visibility: hidden` and reveal it on the first animation frame. A throttled
 * or background tab never gets that frame, so the content stays invisible.
 * On web we skip them: content shows at once, the native apps keep the motion.
 */
export function layoutAnim<T>(anim: T): T | undefined {
  return Platform.OS === 'web' ? undefined : anim;
}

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
