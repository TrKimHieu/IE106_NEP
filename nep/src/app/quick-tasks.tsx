import { Input } from '@/components/Input';
import { backOrReplace } from '@/lib/navigation';
import { confirm } from '@/lib/confirm';
import { useFeedback } from '@/components/Feedback';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { IconPicker } from '@/components/IconPicker';
import { ColorRow, DurationPicker } from '@/components/task-editor/FormPickers';
import { Button, Press, SectionTitle, Txt } from '@/components/ui';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { F, R, makeStyles, taskInk, useTheme } from '@/lib/theme';
import { fmtDur } from '@/lib/time';
import { useStore } from '@/store';
import type { QuickTask } from '@/store/types';

/** Edit the templates shown on the first step of the task form. Changes save immediately. */
export default function QuickTasks() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const vp = useViewport();
  const t = useTheme();
  const st = useSt();
  const list = settings.quickTasks;
  const { toast } = useFeedback();
  const [open, setOpen] = useState<number | null>(null);
  const [iconFor, setIconFor] = useState<number | null>(null);

  // Untitled templates are never persisted: they are dropped when the card closes or the screen is left.
  const save = (next: QuickTask[]) => dispatch({ type: 'settings', patch: { quickTasks: next } });
  const close = () => { save(list.filter((q) => q.title.trim())); setOpen(null); };
  const patch = (i: number, p: Partial<QuickTask>) => save(list.map((q, j) => (j === i ? { ...q, ...p } : q)));

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <View style={[st.top, st.column]}>
        <Press onPress={() => { close(); backOrReplace('/profile'); }} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={22} color={t.text} />
        </Press>
        <Txt v="h1" accessibilityRole="header">Tác vụ nhanh</Txt>
      </View>
      <ScrollView contentContainerStyle={[st.scroll, st.column]} keyboardShouldPersistTaps="handled">
        <Txt v="sub" color={t.sub}>Các mẫu xuất hiện ở bước đầu khi tạo việc.</Txt>
        {list.map((q, i) => {
          const ink = taskInk(q.color, t);
          return (
            <View key={i} style={st.card}>
              <View style={st.row}>
                <Press style={st.template} onPress={() => (open === i ? close() : setOpen(i))} accessibilityRole="button" accessibilityState={{ expanded: open === i }}>
                  <Icon name={q.icon} size={26} color={q.color} />
                  <View style={{ flex: 1 }}>
                    <Txt v="title" numberOfLines={1}>{q.title || 'Chưa đặt tên'}</Txt>
                    <Txt v="sub" color={t.sub}>{q.duration ? fmtDur(q.duration) : 'Không đặt thời lượng'}</Txt>
                  </View>
                </Press>
                <Press onPress={() => confirm(`Xóa mẫu “${q.title || 'Chưa đặt tên'}”?`, 'Mẫu sẽ biến mất khỏi danh sách tác vụ nhanh.', () => {
                  save(list.filter((_, j) => j !== i));
                  setOpen(null);
                  toast({ message: 'Đã xóa mẫu', icon: 'trash' });
                }, 'Xóa mẫu')} style={st.delete} accessibilityRole="button" accessibilityLabel={`Xóa ${q.title || 'mẫu chưa đặt tên'}`}>
                  <Icon name="trash" size={20} color={t.danger} />
                </Press>
              </View>
              {open === i && (
                <View style={{ gap: 4, paddingBottom: 12 }}>
                  <View style={st.titleRow}>
                    <Press style={st.iconBtn} onPress={() => setIconFor(i)} accessibilityLabel="Chọn biểu tượng">
                      <Icon name={q.icon} size={24} color={ink} />
                    </Press>
                    <Input value={q.title} onChangeText={(v) => patch(i, { title: v })} placeholder="Tên" placeholderTextColor={t.sub}
                      accessibilityLabel="Tên tác vụ nhanh" focusFill="bare" invalid={!q.title.trim()} style={st.input} />
                  </View>
                  {!q.title.trim() && <Txt v="sub" color={t.danger} accessibilityRole="alert">Nhập tên, nếu không mẫu này sẽ không được lưu.</Txt>}
                  <SectionTitle>Thời lượng</SectionTitle>
                  <DurationPicker value={q.duration} color={q.color} onChange={(n) => patch(i, { duration: n })} />
                  <SectionTitle>Màu</SectionTitle>
                  <ColorRow value={q.color} onChange={(c) => patch(i, { color: c })} />
                </View>
              )}
            </View>
          );
        })}
        <Button label="Thêm tác vụ nhanh" color={settings.accent} onPress={() => {
          const kept = list.filter((q) => q.title.trim());
          save([...kept, { title: '', icon: 'at', duration: 30, color: settings.accent }]);
          setOpen(kept.length);
        }} />
      </ScrollView>
      <IconPicker visible={iconFor !== null} value={iconFor !== null ? list[iconFor].icon : 'at'} color={iconFor !== null ? list[iconFor].color : settings.accent}
        onPick={(n) => { if (iconFor !== null) patch(iconFor, { icon: n }); }} onClose={() => setIconFor(null)} />
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  back: { width: 48, height: 48, borderRadius: 24, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  scroll: { gap: 12, paddingBottom: 40 },
  card: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  template: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  delete: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { width: 48, height: 48, borderRadius: R.control, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, fontSize: 18, fontFamily: F.semibold, color: t.text, paddingVertical: 8 },
}));
