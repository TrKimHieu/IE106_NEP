import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Text, View } from 'react-native';

import { useStore } from '@/store';
import { F, R, makeStyles, useTheme } from '@/lib/theme';

import { Icon, type IconName } from './Icon';
import { Press, Selection } from './ui';

const TABS: Record<string, { label: string; icon: IconName }> = {
  dashboard: { label: 'Tổng quan', icon: 'chart' },
  index: { label: 'Lịch trình', icon: 'grid' },
  search: { label: 'Tìm kiếm', icon: 'search' },
  profile: { label: 'Hồ sơ', icon: 'profile' },
};
/** Five equal columns; the add button owns the middle one, so nothing overlaps. */
const ORDER = ['dashboard', 'index', 'add', 'search', 'profile'] as const;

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
  const byName = new Map(state.routes.map((r, i) => [r.name, { route: r, active: i === state.index }]));

  return (
    <View style={[st.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={st.bar}>
        {ORDER.map((name) => {
          if (name === 'add') {
            return (
              <Press
                key={name}
                style={st.slot}
                onPress={() => router.push({ pathname: '/task', params: { date: viewDate } })}
                accessibilityRole="button"
                accessibilityLabel="Thêm task">
                <View style={st.iconBox}>
                  <View style={st.add}>
                    <Icon name="plus" size={24} color={t.onAccent} weight={{ ios: 'semibold' } as never} />
                  </View>
                </View>
                <Text style={[st.label, { color: t.text }]}>Thêm</Text>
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
              style={st.slot}
              onPress={() => navigateToTab(entry.route.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: entry.active }}
              accessibilityLabel={tab.label}>
              <View style={st.iconBox}>
                <View style={st.pill}>
                  {entry.active && <Selection color={t.accentSoft} radius={R.full} />}
                  <Icon name={tab.icon} size={22} color={color} />
                </View>
              </View>
              <Text style={[st.label, { color }, entry.active && st.labelActive]} numberOfLines={1}>
                {tab.label}
              </Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  wrap: { backgroundColor: t.bg, paddingHorizontal: 12, paddingTop: 6 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: R.card,
    // Tonal elevation (Material 3): the bar is lifted by its lighter tone, not by a shadow or border.
    backgroundColor: t.dark ? t.raised : t.bar,
  },
  slot: { flex: 1, alignItems: 'center', gap: 2 },
  iconBox: { height: ICON_BOX, alignItems: 'center', justifyContent: 'center' },
  pill: { width: PILL_W, height: PILL_H, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  add: { width: ICON_BOX, height: ICON_BOX, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: F.medium, fontSize: 11, lineHeight: 14 },
  labelActive: { fontFamily: F.semibold },
}));
