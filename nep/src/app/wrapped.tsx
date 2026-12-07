import { backOrReplace } from '@/lib/navigation';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { ShareSheet } from '@/components/ShareSheet';
import { Button, Press, Txt } from '@/components/ui';
import { makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, fmtDate, fmtDur, todayKey, weekdayIndex } from '@/lib/time';
import { wrappedData } from '@/lib/wrapped';
import { useStore } from '@/store';

type Page = { icon: IconName; kicker: string; big: string; line: string };

/** Monthly story: a few big numbers, one per page, then a share card. */
export default function WrappedScreen() {
  const { tasks } = useStore();
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [width, setWidth] = useState(win.width);
  const [page, setPage] = useState(0);
  const [sharing, setSharing] = useState(false);
  const ref = useRef<ScrollViewInstance>(null);
  const w = useMemo(() => wrappedData(tasks, todayKey()), [tasks]);

  const pages: Page[] = w.hasData ? [
    { icon: 'clock', kicker: `${w.monthLabel} của bạn`, big: fmtDur(w.totalMinutes) || '0p', line: `dành cho ${w.doneCount} việc đã hoàn thành.` },
    {
      icon: 'star', kicker: 'Bạn chăm nhất với', big: w.topTag?.tag ?? '—',
      line: w.topTag ? `${fmtDur(w.topTag.minutes)}${w.topTag.pct === null ? ', lần đầu xuất hiện trong tháng.' : `, ${w.topTag.pct >= 0 ? 'nhiều' : 'ít'} hơn ${Math.abs(w.topTag.pct)}% so với tháng trước.`}` : '',
    },
    { icon: 'calendar', kicker: 'Ngày đỉnh nhất', big: w.bestDay ? WEEKDAYS_LONG[weekdayIndex(w.bestDay)] : '—', line: w.bestDay ? `${fmtDate(w.bestDay).slice(0, 5)} là ngày bạn xong nhiều việc nhất.` : '' },
    { icon: 'flame', kicker: 'Chuỗi dài nhất', big: `${w.longestStreak} ngày`, line: 'liên tiếp có việc hoàn thành.' },
    {
      icon: 'checkCircle', kicker: 'Huy hiệu mới', big: String(w.badgesThisMonth.length),
      line: w.badgesThisMonth.length ? w.badgesThisMonth.join(' · ') : 'Tháng sau thử mở một huy hiệu nhé.',
    },
  ] : [{ icon: 'leaf', kicker: w.monthLabel, big: 'Chưa có gì', line: 'Hoàn thành vài việc trong tháng này để Nếp tổng kết cho bạn.' }];
  const last = page >= pages.length - 1;
  const go = (to: number) => ref.current?.scrollTo({ x: Math.max(0, Math.min(pages.length - 1, to)) * width, animated: true });

  return (
    <View style={[st.root, { backgroundColor: t.accent, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <View style={st.bars}>
        {pages.map((p, i) => <View key={p.kicker} style={[st.bar, { backgroundColor: t.onAccent, opacity: i <= page ? 0.9 : 0.25 }]} />)}
      </View>
      <Press onPress={() => backOrReplace('/dashboard')} hitSlop={12} style={st.close} accessibilityRole="button" accessibilityLabel="Đóng">
        <Icon name="close" size={24} color={t.onAccent} />
      </Press>
      <ScrollView
        ref={ref}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={64}>
        {/* Story-style taps: left third goes back, the rest goes forward. Swiping still works. */}
        {pages.map((p) => (
          <Pressable key={p.kicker} style={[st.page, { width }]}
            onPress={(e) => go(e.nativeEvent.locationX < width / 3 ? page - 1 : page + 1)}
            accessibilityHint="Chạm bên phải để sang trang sau, bên trái để quay lại">
            <Icon name={p.icon} size={40} color={t.onAccent} />
            <Txt v="label" color={t.onAccent}>{p.kicker}</Txt>
            <Txt v="number" color={t.onAccent} style={st.big} adjustsFontSizeToFit numberOfLines={1}>{p.big}</Txt>
            <Txt v="title" color={t.onAccent} style={{ textAlign: 'center' }}>{p.line}</Txt>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 24 }}>
        {last && w.hasData ? (
          <Button label="Chia sẻ tổng kết tháng" color={t.onAccent} onPress={() => setSharing(true)} />
        ) : (
          <Button label={last ? 'Đóng' : 'Tiếp'} color={t.onAccent} onPress={() => (last ? backOrReplace('/dashboard') : go(page + 1))} />
        )}
      </View>
      <ShareSheet
        card={sharing ? { title: `Nếp Wrapped · ${w.monthLabel}`, lines: pages.slice(0, 4).map((p) => `${p.kicker}: ${p.big}`) } : null}
        text={`${w.monthLabel} của mình trên Nếp.`}
        onClose={() => setSharing(false)}
      />
    </View>
  );
}

const useSt = makeStyles(() => ({
  root: { flex: 1 },
  bars: { flexDirection: 'row', gap: 4, paddingHorizontal: 16 },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  close: { alignSelf: 'flex-end', padding: 16 },
  page: { height: '100%', paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', gap: 12 },
  big: { fontSize: 64, lineHeight: 72, textAlign: 'center' },
}));
