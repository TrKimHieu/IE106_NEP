import { router, useLocalSearchParams } from 'expo-router';
import { backOrReplace } from '@/lib/navigation';
import { useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { MascotSay } from '@/components/mascot/MascotSay';
import type { MascotState } from '@/components/mascot';
import { Button, Press, Txt } from '@/components/ui';
import { makeStyles, useTheme } from '@/lib/theme';

// The mascot leads the tour: one mood per stop, and it says each page in its own voice.
const PAGES: { icon: IconName; mood: MascotState; title: string; body: string }[] = [
  { icon: 'sparkles', mood: 'excited', title: 'Chào bạn, mình là Nếp', body: 'Mình sẽ dẫn bạn đi một vòng. Vuốt sang hoặc bấm Tiếp nhé!' },
  { icon: 'grid', mood: 'happy', title: 'Lịch trình', body: 'Xem theo ngày, tuần, tháng; vuốt ngang để sang tuần hay tháng khác. Nút lịch để chọn ngày, kính lúp để tìm việc.' },
  { icon: 'inbox', mood: 'thinking', title: 'Hộp chờ', body: 'Ghi nhanh việc chưa biết làm lúc nào. Khi sẵn sàng, bấm "Xếp lịch" để đặt ngày và giờ.' },
  { icon: 'leaf', mood: 'proud', title: 'Gói nếp', body: 'Ở tab Khám phá, chọn một lộ trình như học tiếng Anh hay đọc sách. Nếp tự xếp vào giờ trống và theo dõi chuỗi ngày.' },
  { icon: 'chart', mood: 'celebrate', title: 'Tổng quan', body: 'So sánh tuần này với tuần trước, tháng này với tháng trước theo từng nhãn, rồi chia sẻ thành quả.' },
];

/** Swipeable intro. `from=onboarding` replaces into the app when done; from Hồ sơ it just goes back. */
export default function GuideScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const win = useWindowDimensions();
  // Page width comes from the scroller itself: the window can be wider than the app (web, tablets).
  const [width, setWidth] = useState(win.width);
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const last = page === PAGES.length - 1;
  const done = () => (from === 'onboarding' ? router.replace('/') : backOrReplace('/profile'));

  return (
    <View style={[st.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
      <Press onPress={done} hitSlop={10} style={st.skip} accessibilityRole="button">
        <Txt v="label" color={t.sub}>Bỏ qua</Txt>
      </Press>
      <ScrollView
        ref={ref}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={64}>
        {PAGES.map((p) => (
          <View key={p.title} style={[st.page, { width }]}>
            <MascotSay state={page === PAGES.indexOf(p) ? p.mood : 'idle'} size={132} stack>
              <View style={st.titleRow}>
                <Icon name={p.icon} size={22} color={t.accentText} />
                <Txt v="h1">{p.title}</Txt>
              </View>
              <Txt v="body" style={{ marginTop: 6 }}>{p.body}</Txt>
            </MascotSay>
          </View>
        ))}
      </ScrollView>
      <View style={st.dots}>
        {PAGES.map((p, i) => <View key={p.title} style={[st.dot, { backgroundColor: i === page ? t.accent : t.faint, width: i === page ? 20 : 8 }]} />)}
      </View>
      <Button
        label={last ? 'Bắt đầu' : 'Tiếp'}
        style={{ marginHorizontal: 24 }}
        onPress={() => (last ? done() : ref.current?.scrollTo({ x: (page + 1) * width, animated: true }))}
      />
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  skip: { alignSelf: 'flex-end', paddingHorizontal: 20, paddingVertical: 8 },
  page: { height: '100%', paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center', gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 20 },
  dot: { height: 8, borderRadius: 4 },
}));
