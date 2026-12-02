import { backOrReplace } from '@/lib/navigation';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Timeline } from '@/components/Timeline';
import { Press, Selection, Txt } from '@/components/ui';
import { useStore } from '@/store';
import type { Layout, Task } from '@/store/types';
import { useViewport, CONTENT_MAX_WIDTH } from '@/lib/responsive';
import { ACCENTS, F, PALETTE, R, makeStyles, onAccent, useTheme } from '@/lib/theme';

const LAYOUTS: { key: Layout; label: string; hint?: string }[] = [
  { key: 'full', label: 'Đầy đủ' },
  { key: 'simplified', label: 'Đơn giản', hint: 'Ẩn việc con và ghi chú' },
  { key: 'minimal', label: 'Tối giản', hint: 'Ẩn thêm cột giờ' },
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
  const vp = useViewport();
  const [showLayoutHint, setShowLayoutHint] = useState(false);
  // Six accents share one row: shrink the swatches on 320dp instead of clipping them.
  // Five 6dp gaps plus the 20dp page padding are already spoken for.
  const swatch = Math.max(32, Math.min(46, Math.floor((vp.width - 70) / 6)));
  const layoutHint = LAYOUTS.find((layout) => layout.key === settings.layout)?.hint;

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <View style={[st.top, st.column]}>
        <Press onPress={() => backOrReplace('/profile')} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={22} color={t.text} />
        </Press>
        <Txt v="h1" accessibilityRole="header">
          Màu nhấn và bố cục
        </Txt>
      </View>
      <ScrollView contentContainerStyle={[st.scroll, st.column]}>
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
                <View style={[st.swatch, { backgroundColor: c, width: swatch, height: swatch, borderRadius: swatch / 2 }, sel && { borderColor: t.text }]}>
                  {sel && <Icon name="check" size={swatch * 0.4} color={onAccent(c)} />}
                </View>
                <Txt v="caption" color={sel ? t.text : t.sub} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ textAlign: 'center' }}>
                  {ACCENT_NAMES[i] === 'Oải hương' ? 'Tím' : ACCENT_NAMES[i]}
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
              <Press key={l.key} onPress={() => {
                setShowLayoutHint(true);
                dispatch({ type: 'settings', patch: { layout: l.key } });
              }} style={st.segItem} accessibilityRole="button" accessibilityState={{ selected: sel }}>
                {sel && <Selection color={t.accent} radius={R.control - 4} />}
                <Text style={[st.segText, sel && { color: t.onAccent }]}>{l.label}</Text>
              </Press>
            );
          })}
        </View>
        {showLayoutHint && layoutHint && <Txt v="sub" accessibilityLiveRegion="polite" style={st.hint}>{layoutHint}</Txt>}
      </ScrollView>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  // Shared reading column so wide screens (landscape, web) do not stretch the form.
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  scroll: { padding: 20, paddingBottom: 60 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 12 },
  back: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  preview: { backgroundColor: t.surface, borderRadius: R.card, maxHeight: 300, overflow: 'hidden' },
  label: { marginTop: 28, marginBottom: 12, marginLeft: 4 },
  accents: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  accentItem: { flex: 1, alignItems: 'center', gap: 6 },
  swatch: { borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  hint: { marginTop: 12 },
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.control, padding: 4, gap: 4 },
  segItem: { flex: 1, height: 42, borderRadius: R.control - 4, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
}));
