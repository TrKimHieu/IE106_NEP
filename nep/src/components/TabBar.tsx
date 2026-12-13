import type { TourTargetId } from './tour/steps';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useViewport } from '@/lib/responsive';
import { useStore } from '@/store';
import { F, R, makeStyles, useTheme } from '@/lib/theme';

import { Icon, type IconName } from './Icon';
import { Press, Selection } from './ui';

const TABS: Record<string, { label: string; icon: IconName }> = {
  dashboard: { label: 'Tổng quan', icon: 'chart' },
  index: { label: 'Lịch trình', icon: 'calendar' },
  explore: { label: 'Khám phá', icon: 'compass' },
  profile: { label: 'Hồ sơ', icon: 'profile' },
};
/** Five equal columns; the add button owns the middle one, so nothing overlaps. */
const ORDER = ['dashboard', 'index', 'add', 'explore', 'profile'] as const;

const ICON_BOX = 44; // shared icon row height keeps every label on one baseline
const PILL_W = 56;
const PILL_H = 32;

/**
 * Floating bar that follows the theme, lifted by tone alone: white on the
 * light grey page, a raised grey on dark. Every tab shows its label; the active tab gets a
 * soft accent pill behind its icon.
 */
export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { viewDate } = useStore();
  const t = useTheme();
  const st = useSt();
  const vp = useViewport();
  // Short viewports (landscape, split-screen) drop the labels so the bar keeps a
  // small share of the height. Icons stay labelled for screen readers.
  const compact = vp.short;
  const byName = new Map(state.routes.map((r, i) => [r.name, { route: r, active: i === state.index }]));

  return (
    <View
      style={[
        st.wrap,
        {
          // The full home-indicator inset left the bar floating high; it sits a bit into it, as system bars do.
          paddingBottom: Math.max(insets.bottom - 16, compact ? 6 : 10),
          paddingLeft: Math.max(12, insets.left),
          paddingRight: Math.max(12, insets.right),
        },
        compact && st.wrapCompact,
      ]}>
      {/* Content fades out above the bar instead of being cut by a hard edge. */}
      <Svg pointerEvents="none" style={st.fade} width="100%" height={FADE_H}>
        <Defs>
          <LinearGradient id="tabFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.bg} stopOpacity={0} />
            <Stop offset="1" stopColor={t.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height={FADE_H} fill="url(#tabFade)" />
      </Svg>
      <View style={[st.bar, compact && st.barCompact]}>
        {ORDER.map((name) => {
          if (name === 'add') {
            return (
              <Press
                key={name}
                tourTarget={`tab.${name}` as TourTargetId} style={st.slot}
                onPress={() => router.push({ pathname: '/task', params: { date: viewDate } })}
                accessibilityRole="button"
                accessibilityLabel="Thêm tác vụ">
                <View style={[st.iconBox, compact && st.iconBoxCompact]}>
                  <View style={[st.add, compact && st.addCompact]}>
                    <Icon name="plus" size={compact ? 22 : 24} color={t.onAccent} weight={{ ios: 'semibold' } as never} />
                  </View>
                </View>
                {!compact && <Text style={[st.label, { color: t.text }]}>Thêm</Text>}
              </Press>
            );
          }
          const entry = byName.get(name);
          const tab = TABS[name];
          if (!entry || !tab) return <View key={name} style={st.slot} />;
          const color = entry.active ? t.text : t.barIcon;
          return (
            <Press
              key={name}
              tourTarget={`tab.${name}` as TourTargetId} style={st.slot}
              onPress={() =>
                // The schedule tab always opens on today's day view; other links into it ("Xem", "Mở lịch") keep their date.
                name === 'index' ? router.navigate({ pathname: '/', params: { reset: String(Date.now()) } }) : navigateToTab(entry.route.key)
              }
              accessibilityRole="tab"
              accessibilityState={{ selected: entry.active }}
              accessibilityLabel={tab.label}>
              <View style={[st.iconBox, compact && st.iconBoxCompact]}>
                <View style={[st.pill, compact && st.pillCompact]}>
                  {entry.active && <Selection color={t.accentSoft} radius={R.full} />}
                  {entry.active && <View style={st.currentMark} />}
                  <Icon name={tab.icon} size={22} color={color} />
                </View>
              </View>
              {!compact && (
                <Text style={[st.label, { color }, entry.active && st.labelActive]} numberOfLines={1}>
                  {tab.label}
                </Text>
              )}
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const FADE_H = 28;

const useSt = makeStyles((t) => ({
  fade: { position: 'absolute', left: 0, right: 0, top: -FADE_H },
  wrap: { backgroundColor: t.bg, paddingHorizontal: 12, paddingTop: 6 },
  wrapCompact: { paddingTop: 2 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: R.card,
    // Keep the bar a comfortable size on wide screens (landscape, web).
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    // Tonal elevation (Material 3): the bar is lifted by its lighter tone, not by a shadow or border.
    backgroundColor: t.dark ? t.raised : t.bar,
  },
  barCompact: { paddingVertical: 4 },
  slot: { flex: 1, alignItems: 'center', gap: 2 },
  iconBox: { height: ICON_BOX, alignItems: 'center', justifyContent: 'center' },
  iconBoxCompact: { height: 40 },
  pill: { width: PILL_W, height: PILL_H, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  pillCompact: { width: 48, height: 30 },
  currentMark: { position: 'absolute', bottom: 0, width: 12, height: 2, borderRadius: R.full, backgroundColor: t.text },
  add: { width: ICON_BOX, height: ICON_BOX, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  addCompact: { width: 40, height: 40 },
  label: { fontFamily: F.medium, fontSize: 11, lineHeight: 14 },
  labelActive: { fontFamily: F.semibold },
}));
