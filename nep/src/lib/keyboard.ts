import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Height of the software keyboard, 0 when it is closed.
 *
 * `KeyboardAvoidingView` cannot be trusted for this app: its offset comes from
 * `onLayout`, whose `y` is relative to the parent, not to the window. Screens
 * presented as an iOS sheet (`presentation: 'modal'`, e.g. the task editor) live
 * in a card that starts below the window top, so the computed offset is short by
 * the height of that gap and the last row of content — the footer button — ends
 * up partly behind the keyboard. It also bails out completely when
 * `prefersCrossFadeTransitions` is on, which iOS turns on together with Reduce
 * Motion.
 *
 * The keyboard event carries the height measured from the bottom of the window,
 * which is exactly the edge the keyboard actually covers, so the number works
 * the same in a modal, in a bottom sheet and on a plain screen.
 *
 * Only iOS needs it for layout: Android runs `adjustResize`, so the window is
 * already shorter and adding this height again would push content up twice.
 * The value is still raw here so callers can also use `> 0` to mean "typing".
 */
export function useKeyboardHeight(): number {
  // A screen can mount while the keyboard is still open (a modal opened from a
  // focused field), so start from the current metrics instead of 0. `metrics` is
  // missing on react-native-web, hence the optional call.
  const [height, setHeight] = useState(() => (Keyboard.isVisible() ? (Keyboard.metrics?.()?.height ?? 0) : 0));

  useEffect(() => {
    // iOS reports `will*` before the animation starts, so the layout can move
    // with the keyboard instead of after it. Android only has `did*`.
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(show, (e) => setHeight(e.endCoordinates.height));
    const b = Keyboard.addListener(hide, () => setHeight(0));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  return height;
}
