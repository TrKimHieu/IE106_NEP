import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { avatar } from '@/data/seed';
import type { Member } from '@/data/types';
import { color as c, radius, space, TAB_BAR_HEIGHT, TOUCH } from '@/theme';
import { tap } from '@/lib/feedback';
import { IconButton } from './Button';
import { Avatar } from './Controls';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

/** Cobalt header (the 30% colour). Content starts below the safe area; nothing tappable sits in it. */
export function AppHeader({ title, caption, back, onBack, right, children }: {
  title: string; caption?: string; back?: boolean; onBack?: () => void; right?: ReactNode; children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={[s.header, { paddingTop: insets.top + space.s1 }]}>
      <View style={s.bar}>
        {back && <IconButton icon="back" label="Quay lại" variant="header" onPress={goBack} />}
        <View style={{ flex: 1 }}>
          {caption && !back ? <Txt v="caption" color={c.co50}>{caption}</Txt> : null}
          <Txt v="title" color={c.white} numberOfLines={1} accessibilityRole="header">{title}</Txt>
          {caption && back ? <Txt v="caption" color={c.co50} numberOfLines={1}>{caption}</Txt> : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Up to three faces and "+N" (large groups stay compact). */
export function Faces({ members, ring = c.white, size = 32 }: { members: Member[]; ring?: string; size?: number }) {
  const extra = members.length - 3;
  return (
    <View style={{ flexDirection: 'row', paddingLeft: space.s1 }} accessibilityLabel={`${members.length} thành viên`}>
      {members.slice(0, 3).map(m => <View key={m.id} style={{ marginLeft: -8 }}><Avatar uri={avatar(m.avatar)} size={size} ring={ring} /></View>)}
      {extra > 0 && <View style={[s.more, { width: size, height: size, borderRadius: size / 2, borderColor: ring }]}><Txt v="captionStrong" color={c.co700}>+{extra}</Txt></View>}
    </View>
  );
}

export function DayChips({ days, label, value, onChange }: { days: number; label: (d: number) => string; value: number; onChange: (d: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.s1 }}>
      {Array.from({ length: days }, (_, i) => i + 1).map(d => {
        const on = d === value;
        return (
          <Pressable key={d} accessibilityRole="tab" accessibilityLabel={`Ngày ${d}, ${label(d)}`} accessibilityState={{ selected: on }}
            onPress={() => { tap(); onChange(d); }}
            style={({ pressed }) => [s.day, { backgroundColor: on ? c.white : c.co600, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
            <Txt v="label" color={on ? c.co700 : c.white} style={{ fontFamily: 'Nunito_800ExtraBold' }}>{days > 4 ? `N${d}` : `Ngày ${d}`}</Txt>
            <Txt v="caption" color={on ? c.ink600 : c.white} numberOfLines={1}>{days > 4 ? label(d).split(' · ')[1] : label(d)}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Fixed area for the screen's single primary action (thumb zone). */
export function Dock({ children, bottomInset }: { children: ReactNode; bottomInset?: boolean }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.dock, bottomInset && { paddingBottom: insets.bottom + space.s2 }]}>{children}</View>;
}

export function TabBar({ active, onSelect, solo }: { active: string; onSelect: (name: string) => void; solo?: boolean }) {
  const insets = useSafeAreaInsets();
  // trip with one person: "Quỹ nhóm" → "Chi tiêu", "Nhóm" → "Chuẩn bị"
  const tabs: { name: string; label: string; icon: IconName }[] = [
    { name: 'index', label: 'Lịch trình', icon: 'cal' },
    { name: 'explore', label: 'Khám phá', icon: 'compass' },
    { name: 'budget', label: solo ? 'Chi tiêu' : 'Quỹ nhóm', icon: 'wallet' },
    { name: 'group', label: solo ? 'Chuẩn bị' : 'Nhóm', icon: solo ? 'bag' : 'users' },
  ];
  const current = ['today', 'recap', 'activity'].includes(active) ? 'index' : active;
  return (
    <View style={[s.tabs, { paddingBottom: insets.bottom + space.s1 }]} accessibilityRole="tablist">
      {tabs.map(t => {
        const on = t.name === current;
        const fg = on ? c.co700 : c.co50;
        return (
          <Pressable key={t.name} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: on }}
            onPress={() => { tap(); onSelect(t.name); }}
            style={({ pressed }) => [s.tab, on ? { backgroundColor: c.white } : pressed && { backgroundColor: c.co600 }]}>
            <Icon name={t.icon} color={fg} />
            <Txt v="caption" color={fg} style={{ fontFamily: 'Nunito_700Bold' }}>{t.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: c.co500, borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, paddingHorizontal: space.s2, paddingBottom: space.s2, gap: space.s2 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.s1, minHeight: TOUCH },
  more: { backgroundColor: c.co50, alignItems: 'center', justifyContent: 'center', marginLeft: -8, borderWidth: 2 },
  day: { flex: 1, height: 56, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  dock: { paddingHorizontal: space.s2, paddingTop: space.s1, paddingBottom: space.s2, backgroundColor: c.ink50 },
  tabs: { minHeight: TAB_BAR_HEIGHT, backgroundColor: c.co500, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.s2, paddingTop: space.s1 },
  tab: { width: 72, height: 56, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
});
