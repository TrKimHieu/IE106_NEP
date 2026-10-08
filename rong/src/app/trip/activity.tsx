// Thông báo hoạt động — everything the group did, newest first. Opening the screen marks it read.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { IconTile, ListRow } from '@/components/Cards';
import { EmptyState } from '@/components/Feedback';
import type { IconName } from '@/components/Icon';
import { AppHeader } from '@/components/Layout';
import { SectionTitle } from '@/components/More';
import { useStore, useTrip } from '@/store';
import { space } from '@/theme';

const ago = (at: number) => {
  const m = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (m < 1) return 'Vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} giờ trước` : `${Math.round(h / 24)} ngày trước`;
};

export default function Activity() {
  const trip = useTrip();
  const read = useStore(s => s.readActivity);
  const unreadIds = trip.activity.filter(a => !a.read).map(a => a.id);
  // keep "Mới" visible while the screen is open, mark everything read when leaving
  useEffect(() => () => read(), [read]);
  const items = [...trip.activity].sort((a, b) => b.at - a.at);
  const fresh = items.filter(a => unreadIds.includes(a.id));
  const old = items.filter(a => !unreadIds.includes(a.id));

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Thông báo" caption={trip.name} back onBack={() => router.navigate('/trip')} />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1 }}>
        {!items.length && <EmptyState icon="bell" title="Chưa có hoạt động" body="Khi ai đó sửa lịch, ghi chi tiêu hay bỏ phiếu, bạn sẽ thấy ở đây." />}
        {fresh.length > 0 && <SectionTitle title="Mới" />}
        {fresh.map(a => <ListRow key={a.id} left={<IconTile icon={a.icon as IconName} />} title={a.text} subtitle={ago(a.at)} lines={3} flash />)}
        {old.length > 0 && <SectionTitle title="Trước đó" />}
        {old.map(a => <ListRow key={a.id} left={<IconTile icon={a.icon as IconName} />} title={a.text} subtitle={ago(a.at)} lines={3} />)}
      </ScrollView>
    </View>
  );
}
