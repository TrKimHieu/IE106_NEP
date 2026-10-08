// Trang chủ · Chuyến đi của tôi — trips grouped by phase; opening a trip lands on the screen that fits its phase.
import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Button } from '@/components/Button';
import { TripCard } from '@/components/Cards';
import { Avatar, Tag } from '@/components/Controls';
import { EmptyState } from '@/components/Feedback';
import { AppHeader, Dock, Faces } from '@/components/Layout';
import { SectionTitle } from '@/components/More';
import { Txt } from '@/components/Txt';
import { avatar, destination } from '@/data/seed';
import type { Trip } from '@/data/types';
import { debts } from '@/features/budget/settle';
import { clockFor, lengthLabel, phaseOf, rangeLabel, type Phase } from '@/lib/dates';
import { tap } from '@/lib/feedback';
import { useStore } from '@/store';
import { color as c, space } from '@/theme';

const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
};

export default function Home() {
  const onboarded = useStore(s => s.onboarded);
  const trips = useStore(s => s.trips);
  const profile = useStore(s => s.profile);
  const sim = useStore(s => s.settings.sim);
  const openTrip = useStore(s => s.openTrip);
  if (!onboarded) return <Redirect href="/onboarding" />;

  const list = Object.values(trips).map(t => ({ t, p: phaseOf(t, clockFor(t, sim)) }));
  const groups: [string, { t: Trip; p: Phase }[]][] = [
    ['Đang đi', list.filter(x => x.p.kind === 'during')],
    ['Sắp tới', list.filter(x => x.p.kind === 'before').sort((a, b) => a.t.start.localeCompare(b.t.start))],
    ['Đã đi', list.filter(x => x.p.kind === 'after').sort((a, b) => b.t.start.localeCompare(a.t.start))],
  ];

  const open = ({ t, p }: { t: Trip; p: Phase }) => {
    openTrip(t.id, p.kind === 'during' ? p.day : 1);
    router.push(p.kind === 'during' ? '/trip/today' : p.kind === 'after' ? '/trip/recap' : '/trip');
  };
  const badge = ({ t, p }: { t: Trip; p: Phase }) => {
    if (p.kind === 'before') return <Tag label={p.daysLeft === 1 ? 'Ngày mai' : `Còn ${p.daysLeft} ngày`} tone="co" />;
    if (p.kind === 'during') return <Tag label={`Đang đi · Ngày ${p.day}`} tone="sun" icon="pin" />;
    return debts(t.expenses, t.members.map(m => m.id)).length
      ? <Tag label="Còn khoản chưa trả" tone="err" icon="alert" />
      : <Tag label="Đã tất toán" tone="ok" icon="check" />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.ink50 }}>
      <AppHeader title={profile.name} caption={greeting()}
        right={
          <Pressable accessibilityRole="button" accessibilityLabel="Hồ sơ và cài đặt" onPress={() => { tap(); router.push('/profile'); }}
            style={({ pressed }) => [{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
            <Avatar uri={avatar(profile.avatar)} size={40} ring={c.white} />
          </Pressable>
        } />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1 }}>
        {!list.length && <EmptyState icon="map" title="Chưa có chuyến đi nào" body="Tạo chuyến đầu tiên, app sẽ gợi ý sẵn lịch trình." />}
        {groups.filter(([, g]) => g.length).map(([title, g], gi) => (
          <View key={title} style={{ gap: space.s1, marginTop: gi ? space.s2 : 0 }}>
            <SectionTitle title={title} />
            {g.map(x => (
              <TripCard key={x.t.id} title={x.t.name} photo={x.t.cover}
                subtitle={`${destination(x.t.dest).name} · ${rangeLabel(x.t)} · ${lengthLabel(x.t.days)}`}
                badge={badge(x)}
                right={x.t.size > 1 ? <Faces members={x.t.members} /> : <Txt v="caption" color={c.ink600}>Một mình</Txt>}
                onPress={() => open(x)} />
            ))}
          </View>
        ))}
      </ScrollView>
      <Dock bottomInset>
        <Button variant="cta" icon="plus" label="Tạo chuyến đi" onPress={() => router.push('/create')} />
      </Dock>
    </View>
  );
}
