// Tổng kết chuyến đi — numbers, photos and money status, shareable.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { CAT } from '@/components/Cards';
import { Banner, InfoRow } from '@/components/Feedback';
import { AppHeader, Dock } from '@/components/Layout';
import { SectionTitle, StatTile } from '@/components/More';
import { Txt } from '@/components/Txt';
import { destination, img, PLACES } from '@/data/seed';
import type { PlaceCat } from '@/data/types';
import { debts, totalSpent } from '@/features/budget/settle';
import { analyze } from '@/features/itinerary/smart';
import { useClock } from '@/features/trip/derive';
import { lengthLabel, rangeLabel } from '@/lib/dates';
import { money } from '@/lib/format';
import { useTrip } from '@/store';
import { color as c, radius, space } from '@/theme';

export default function Recap() {
  const trip = useTrip();
  const phase = useClock(trip)?.phase;
  const r = useMemo(() => {
    const days = Array.from({ length: trip.days }, (_, i) => analyze(trip.plans[i + 1] ?? []));
    const stops = days.flatMap(d => d.stops);
    const cats: Partial<Record<PlaceCat, number>> = {};
    stops.forEach(x => { cats[PLACES[x.p].cat] = (cats[PLACES[x.p].cat] ?? 0) + 1; });
    const top = (Object.entries(cats) as [PlaceCat, number][]).sort((a, b) => b[1] - a[1])[0];
    const spent = totalSpent(trip.expenses);
    return {
      stops, km: days.reduce((s, d) => s + d.kmTotal, 0), spent, perHead: spent / Math.max(1, trip.members.length),
      top: top?.[0], open: debts(trip.expenses, trip.members.map(m => m.id)),
    };
  }, [trip]);

  const share = () => Share.share({
    message: `Tổng kết "${trip.name}" (${destination(trip.dest).name}, ${lengthLabel(trip.days)}): ${r.stops.length} điểm, ${Math.round(r.km)} km, tổng chi ${money(r.spent)} · lên kế hoạch bằng Rong.`,
  });

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Tổng kết" caption={`${trip.name} · ${rangeLabel(trip)}`} back onBack={() => router.navigate('/')} />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s2, paddingBottom: space.s3 }}>
        {phase?.kind !== 'after' && <InfoRow icon="clock" tone="co" text="Chuyến đi chưa kết thúc, đây là số liệu tạm tính theo lịch trình." />}
        <View style={s.grid}>
          <StatTile icon="cal" value={lengthLabel(trip.days)} label="Thời gian" />
          <StatTile icon="pin" value={`${r.stops.length} điểm`} label="Đã ghé" />
          <StatTile icon="route" value={`${Math.round(r.km)} km`} label="Di chuyển" />
          <StatTile icon="wallet" value={money(r.perHead)} label="Mỗi người chi" />
        </View>
        {r.top && <InfoRow icon={CAT[r.top].icon} text={`Cả nhóm mê ${CAT[r.top].label.toLowerCase()} nhất. Tổng chi ${money(r.spent)}.`} />}
        {r.open.length
          ? <Banner tone="err" title={`Còn ${r.open.length} khoản chưa trả`} body="Vào Quỹ nhóm để tất toán." />
          : <Banner tone="ok" title="Đã tất toán" body="Cả nhóm đã hết nợ nhau." />}
        <SectionTitle title="Những nơi đã đi" />
        <View style={s.photos}>
          {r.stops.map(x => (
            <View key={x.p} style={s.photo} accessible accessibilityLabel={PLACES[x.p].name}>
              <Image source={img(PLACES[x.p].img, 300)} style={StyleSheet.absoluteFill} contentFit="cover" />
              <View style={s.label}><Txt v="captionStrong" color={c.white} numberOfLines={1}>{PLACES[x.p].name}</Txt></View>
            </View>
          ))}
        </View>
      </ScrollView>
      <Dock>
        {r.open.length
          ? <Button variant="cta" icon="wallet" label="Tất toán ngay" onPress={() => router.navigate('/trip/budget')} />
          : <Button variant="cta" icon="share" label="Chia sẻ tổng kết" onPress={share} />}
      </Dock>
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 },
  photo: { width: '48%', flexGrow: 1, height: 120, borderRadius: radius.card, overflow: 'hidden', backgroundColor: c.ink200, justifyContent: 'flex-end' },
  label: { backgroundColor: 'rgba(27,31,59,0.72)', paddingHorizontal: space.s1, paddingVertical: space.s1 },
});
