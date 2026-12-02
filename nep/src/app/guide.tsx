import { router, useLocalSearchParams } from 'expo-router';
import { backOrReplace } from '@/lib/navigation';
import { useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { Button, Press, Txt } from '@/components/ui';
import { makeStyles, useTheme } from '@/lib/theme';

const PAGES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'grid', title: 'Lịch trình', body: 'Xem ngày, tuần, tháng. Bấm vào ngày ở góc trên để chọn ngày khác, kính lúp để tìm việc theo tên hoặc nhãn.' },
  { icon: 'inbox', title: 'Hộp chờ', body: 'Ghi nhanh việc chưa biết làm lúc nào. Khi sẵn sàng, bấm "Xếp lịch" để đặt ngày và giờ.' },
  { icon: 'leaf', title: 'Gói nếp', body: 'Ở tab Khám phá, chọn một lộ trình như học tiếng Anh hay đọc sách. Nếp tự xếp vào giờ trống và theo dõi chuỗi ngày.' },
  { icon: 'chart', title: 'Tổng quan', body: 'So sánh tuần này với tuần trước, tháng này với tháng trước theo từng nhãn, rồi chia sẻ thành quả.' },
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
            <View style={st.bubble}><Icon name={p.icon} size={48} color={t.onAccent} /></View>
            <Txt v="display" style={{ textAlign: 'center' }}>{p.title}</Txt>
            <Txt v="sub" style={{ textAlign: 'center' }}>{p.body}</Txt>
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
  bubble: { width: 110, height: 110, borderRadius: 36, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 20 },
  dot: { height: 8, borderRadius: 4 },
}));
