import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Timeline } from '@/components/Timeline';
import { Press, Selection, Txt } from '@/components/ui';
import { useStore } from '@/store';
import type { Layout, Task } from '@/store/types';
import { ACCENTS, F, PALETTE, R, makeStyles, onAccent, useTheme } from '@/lib/theme';

const LAYOUTS: { key: Layout; label: string }[] = [
  { key: 'full', label: 'Đầy đủ' },
  { key: 'simplified', label: 'Đơn giản' },
  { key: 'minimal', label: 'Tối giản' },
];

const ACCENT_NAMES = ['Chanh', 'Cam', 'Trời', 'Hồng', 'Bạc hà', 'Oải hương'];

/** A fixed future day so the preview always shows a free-time gap. */
const PREVIEW: Task[] = (() => {
  const base = { date: '2099-01-01', repeat: 'none' as const, doneDates: [], notes: '', subtasks: [] };
  return [
    { ...base, id: 'p1', title: 'Ăn trưa', icon: 'food', color: PALETTE[1], start: 13 * 60, duration: 30 },
    { ...base, id: 'p2', title: 'Đọc sách', icon: 'book', color: PALETTE[5], start: 14 * 60, duration: 30, notes: 'x' },
  ];
})();

export default function Customization() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <View style={st.top}>
        <Press onPress={() => router.back()} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={22} color={t.text} />
        </Press>
        <Txt v="h1" accessibilityRole="header">
          Màu nhấn và bố cục
        </Txt>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <View style={st.preview} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Timeline date="2099-01-01" tasks={PREVIEW} layout={settings.layout} onOpen={() => {}} onToggle={() => {}} />
        </View>

        <Txt v="label" color={t.sub} style={st.label}>
          Màu nhấn
        </Txt>
        <View style={st.accents}>
          {ACCENTS.map((c, i) => {
            const sel = c === settings.accent;
            return (
              <Press
                key={c}
                onPress={() => dispatch({ type: 'settings', patch: { accent: c } })}
                style={st.accentItem}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={`Màu nhấn ${ACCENT_NAMES[i]}`}>
                <View style={[st.swatch, { backgroundColor: c }, sel && { borderColor: t.text }]}>
                  {sel && <Icon name="check" size={18} color={onAccent(c)} />}
                </View>
                <Txt v="caption" color={sel ? t.text : t.sub}>
                  {ACCENT_NAMES[i]}
                </Txt>
              </Press>
            );
          })}
        </View>

        <Txt v="label" color={t.sub} style={st.label}>
          Bố cục lịch trình
        </Txt>
        <View style={st.segment}>
          {LAYOUTS.map((l) => {
            const sel = l.key === settings.layout;
            return (
              <Press key={l.key} onPress={() => dispatch({ type: 'settings', patch: { layout: l.key } })} style={st.segItem} accessibilityRole="button" accessibilityState={{ selected: sel }}>
                {sel && <Selection color={t.accent} radius={R.control - 4} />}
                <Text style={[st.segText, sel && { color: t.onAccent }]}>{l.label}</Text>
              </Press>
            );
          })}
        </View>
        <Txt v="sub" style={st.hint}>
          Đơn giản ẩn việc con và ghi chú. Tối giản ẩn thêm cột giờ.
        </Txt>
      </ScrollView>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 12 },
  back: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  preview: { backgroundColor: t.surface, borderRadius: R.card, maxHeight: 300, overflow: 'hidden' },
  label: { marginTop: 28, marginBottom: 12, marginLeft: 4 },
  accents: { flexDirection: 'row', justifyContent: 'space-between' },
  accentItem: { alignItems: 'center', gap: 6, width: 52 },
  swatch: { width: 46, height: 46, borderRadius: R.full, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: 12 },
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.control, padding: 4, gap: 4 },
  segItem: { flex: 1, height: 42, borderRadius: R.control - 4, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
}));
