import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Height of the custom tab bar itself, excluding the bottom inset.
 * Must stay in sync with TabBar.tsx (`wrap.paddingTop` + `bar.paddingVertical` + icon row).
 */
export const TAB_BAR_HEIGHT = 82;
/** Short variant: no labels, 40dp icon row. */
export const TAB_BAR_HEIGHT_COMPACT = 50;

/** Chrome-free height below which screens switch to their short (landscape / split-screen) layout. */
const SHORT_H = 520;
/** Width from which the timeline's day/week/month switch can share the title row. */
export const INLINE_MODE_SWITCH_W = 540;
/** Comfortable reading column on wide screens. */
export const CONTENT_MAX_WIDTH = 720;

export type Viewport = {
  width: number;
  /** height minus both vertical insets: what the screen really gets. */
  usableH: number;
  /** Tab bar height reserved for the current layout (0 outside the tabs). */
  tabBarH: number;
  /** Short viewport: landscape phones, split-screen, tiny windows. */
  short: boolean;
  /**
   * Extra horizontal padding for a container that already pads `base` on both
   * sides. Landscape notches cut into the long edges, so this keeps content
   * clear of them without changing the portrait spacing.
   */
  extraPad: (base: number) => { paddingLeft: number; paddingRight: number };
};

/**
 * One place for the app's size decisions. `insideTabs` must be true on tab
 * screens so the tab bar is subtracted from the vertical budget.
 */
export function useViewport(insideTabs = false): Viewport {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const usableH = Math.max(0, height - insets.top - insets.bottom);
  const short = usableH < SHORT_H;

  return {
    width,
    usableH,
    tabBarH: insideTabs ? (short ? TAB_BAR_HEIGHT_COMPACT : TAB_BAR_HEIGHT) : 0,
    short,
    extraPad: (base: number) => ({
      paddingLeft: Math.max(0, insets.left - base),
      paddingRight: Math.max(0, insets.right - base),
    }),
  };
}
