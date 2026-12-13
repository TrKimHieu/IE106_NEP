import { useTourTarget } from '@/components/tour/session';
import { Spotlight } from '@/components/tour/Spotlight';
import * as WebBrowser from 'expo-web-browser';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { PostComposer } from '@/components/PostComposer';
import { ShareSheet } from '@/components/ShareSheet';
import { StartClock } from '@/components/task-editor/FormPickers';
import { Button, Press, SectionTitle, Txt } from '@/components/ui';
import { PACKS } from '@/content/packs';
import { confirm } from '@/lib/confirm';
import { backOrReplace } from '@/lib/navigation';
import { TOPIC_COLOR } from '@/lib/packColor';
import { LEVEL_EXTRA_MIN, LEVEL_PASS, packLevel, packProgress, planPack, restartPlan } from '@/lib/packs';
import { R, makeStyles, mix, taskInk, useTheme } from '@/lib/theme';
import { WEEKDAYS_SHORT, fmtDur, fmtTime, todayKey } from '@/lib/time';
import { useStore } from '@/store';
import type { Task } from '@/store/types';

const weekdaysLabel = (days?: number[]) => (days?.length ? days.map((d) => WEEKDAYS_SHORT[d]).join(', ') : 'Mỗi ngày');

export default function PackScreen() {
  const suggestedTime = useTourTarget('pack.suggestedTime');
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = PACKS.find((p) => p.id === id);
  const { tasks, settings, dispatch } = useStore();
  const { toast } = useFeedback();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const today = todayKey();
  const own = tasks.filter((x) => x.packId === id);
  const joined = own.length > 0;
  const [preview, setPreview] = useState<Task[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [posting, setPosting] = useState(false);
  const progress = useMemo(() => packProgress(tasks, id ?? '', today), [tasks, id, today]);

  if (!pack) return null;
  const color = TOPIC_COLOR[pack.topic];
  const ink = taskInk(color, t);
  // Finished runs so far; the running one is level + 1. `ended` = the linked run is over but not restarted yet.
  const level = packLevel(tasks, pack, today);
  const ended = joined && own.every((x) => !!x.until && x.until < today);
  const passed = ended && progress.pct >= LEVEL_PASS;

  const startPreview = () => setPreview(planPack(pack, tasks, today, settings.wake, settings.sleep, color, LEVEL_EXTRA_MIN * level));
  const rerun = () => {
    dispatch({ type: 'restartPack', tasks: restartPlan(pack, tasks, today, settings.wake, settings.sleep) });
    toast({
      message: passed ? `Lên Cấp ${level + 1}: mỗi việc dài thêm ${LEVEL_EXTRA_MIN * level} phút` : `Đã chạy lại "${pack.title}"`,
      icon: passed ? 'star' : 'checkCircle',
      color,
    });
  };
  const setStart = (taskId: string, start: number) => {
    if (preview) setPreview(preview.map((x) => (x.id === taskId ? { ...x, start } : x)));
    // Joined: move this item's time for the whole pack (every day from start to end).
    else dispatch({ type: 'update', id: taskId, patch: { start } });
  };
  const rows: Task[] = preview ?? own;

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <View style={st.top}>
        <Press tourTarget="pack.back" onPress={() => backOrReplace('/explore')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={26} color={t.text} />
        </Press>
      </View>
      <ScrollView style={st.scroller} contentContainerStyle={st.scroll}>
        <View style={[st.hero, { backgroundColor: mix(color, t.surface, t.dark ? 0.24 : 0.18) }]}>
          <Txt v="caption" color={ink}>{pack.topic} · {pack.days} ngày</Txt>
          <Txt v="h1">{pack.title}</Txt>
          <Txt v="sub">{pack.blurb}</Txt>
          {joined && (
            <Txt v="label" color={ink}>
              {ended ? `Đã xong lượt này · hoàn thành ${progress.pct}%` : `Cấp ${level + 1} · Ngày ${progress.day}/${progress.total} · hoàn thành ${progress.pct}% · chuỗi ${progress.streak}`}
            </Txt>
          )}
          <View style={{ flexDirection: 'row', gap: 20 }}>
            {/* Anyone can recommend a pack; only a joined one has progress to share. */}
            <Press onPress={() => setPosting(true)} accessibilityRole="button" style={{ paddingVertical: 4 }}>
              <Txt v="label" color={t.accentText}>Chia sẻ gói</Txt>
            </Press>
            {joined && (
              <Press onPress={() => setSharing(true)} accessibilityRole="button" style={{ paddingVertical: 4 }}>
                <Txt v="label" color={t.accentText}>Chia sẻ tiến độ</Txt>
              </Press>
            )}
          </View>
        </View>

        <SectionTitle>{preview ? 'Xem trước lịch' : joined ? 'Lịch của gói' : 'Mỗi ngày gồm'}</SectionTitle>
        {(preview || joined ? rows : pack.items.map((it, i) => ({ id: String(i), title: it.title, icon: it.icon, duration: it.duration, days: it.weekdays, start: null }) as unknown as Task)).map((row, index) => (
          <View key={row.id} ref={preview && index === 0 ? suggestedTime : undefined} collapsable={false} style={st.item}>
            <View style={st.itemRow}>
              <Icon name={row.icon} size={22} color={ink} />
              <View style={{ flex: 1 }}>
                <Txt v="label">{row.title}</Txt>
                <Txt v="caption">{fmtDur(row.duration)} · {weekdaysLabel(row.days)}</Txt>
              </View>
              {(preview || joined) && (
                <Press onPress={() => setEditing(editing === row.id ? null : row.id)} style={st.time} accessibilityRole="button" accessibilityLabel={`Đổi giờ ${row.title}`} accessibilityHint="Mở bánh xe chọn giờ" accessibilityState={{ expanded: editing === row.id }}>
                  <Icon name="clock" size={16} color={t.text} />
                  <Txt v="mono">{row.start === null ? 'Chưa có giờ' : fmtTime(row.start)}</Txt>
                </Press>
              )}
            </View>
            {editing === row.id && (
              <StartClock value={row.start ?? settings.wake} color={color} onChange={(fn) => setStart(row.id, typeof fn === 'function' ? fn(row.start ?? settings.wake) : fn)} />
            )}
          </View>
        ))}
        {preview && <Txt v="caption">Chạm giờ của từng việc để chỉnh.</Txt>}

        <SectionTitle>Tài liệu gợi ý</SectionTitle>
        {pack.resources.map((r) => (
          <Press key={r.title} disabled={!r.url} onPress={() => r.url && WebBrowser.openBrowserAsync(r.url)} style={st.item} accessibilityRole={r.url ? 'link' : undefined}>
            <View style={st.itemRow}>
              <Icon name={r.kind === 'Sách' ? 'book' : r.kind === 'App' ? 'phone' : 'school'} size={22} color={ink} />
              <View style={{ flex: 1 }}>
                <Txt v="label">{r.title}</Txt>
                <Txt v="caption">{r.kind} · {r.note}</Txt>
              </View>
              {r.url && <Icon name="chevronRight" size={18} color={t.sub} />}
            </View>
          </Press>
        ))}
      </ScrollView>

      <View style={[st.foot, { paddingBottom: insets.bottom + 12 }]}>
        {preview ? (
          <View style={st.previewActions}>
            <Button label="Hủy" variant="surface" onPress={() => { setPreview(null); setEditing(null); }} />
            <Button label="Xác nhận và thêm vào lịch" style={{ flexGrow: 1 }} color={color} onPress={() => {
              dispatch({ type: 'joinPack', tasks: preview });
              setPreview(null);
              setEditing(null);
              toast({ message: `Đã bắt đầu "${pack.title}"`, icon: 'checkCircle', color });
            }} />
          </View>
        ) : joined ? (
          <View style={{ gap: 10 }}>
            {ended && <Button label={passed ? `Chạy lại ở Cấp ${level + 1}` : 'Chạy lại'} color={color} onPress={rerun} />}
            <Button label="Rời gói" variant="danger" onPress={() => confirm(`Rời gói “${pack.title}”?`, 'Các việc sắp tới của gói sẽ được gỡ khỏi lịch.', () => {
              dispatch({ type: 'leavePack', packId: pack.id });
              setEditing(null);
              toast({ message: 'Đã rời gói', icon: 'checkCircle' });
            }, 'Rời gói')} />
          </View>
        ) : (
          <>
            <Txt v="caption">Nếp gợi ý giờ trống. Bạn có thể chỉnh giờ trước khi thêm vào lịch.</Txt>
            <Button label={level > 0 ? `Bắt đầu ở Cấp ${level + 1}` : 'Bắt đầu gói'} color={color} tourTarget="pack.preview" onPress={startPreview} />
          </>
        )}
      </View>
      <Spotlight surface="/pack/[id]" />
      <PostComposer visible={posting} initialPackId={pack.id} onClose={() => setPosting(false)} />
      <ShareSheet
        card={sharing ? { title: progress.day >= progress.total ? 'Hoàn thành gói nếp' : 'Đang theo gói nếp', lines: [pack.title, `Ngày ${progress.day}/${progress.total}`, `Chuỗi ${progress.streak} · hoàn thành ${progress.pct}%`] } : null}
        text={`Mình đang theo gói "${pack.title}" trên Nếp.`}
        onClose={() => setSharing(false)}
      />
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  top: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  scroller: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 12 },
  hero: { borderRadius: R.card, padding: 20, gap: 8 },
  item: { backgroundColor: t.surface, borderRadius: 16, padding: 16, marginBottom: 10, gap: 10 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.full, backgroundColor: t.bg },
  foot: { paddingHorizontal: 20, paddingTop: 12, gap: 8, backgroundColor: t.bg },
}));
