// Hôm nay — while travelling: the next stop, countdown, directions, check-in; if running late, push the rest of the day back.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/Button';
import { CAT, ListRow } from '@/components/Cards';
import { Tag } from '@/components/Controls';
import { Banner, EmptyState, InfoRow } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, Dock } from '@/components/Layout';
import { BellButton, SectionTitle } from '@/components/More';
import { Txt } from '@/components/Txt';
import { img, PLACES } from '@/data/seed';
import { analyze, shiftFrom } from '@/features/itinerary/smart';
import { unread, useClock } from '@/features/trip/derive';
import { dayLabel } from '@/lib/dates';
import { success } from '@/lib/feedback';
import { dur, hm, km } from '@/lib/format';
import { useStore, useTrip } from '@/store';
import { color as c, elevation, radius, space } from '@/theme';

const LATE_AFTER = 30;

export default function Today() {
  const trip = useTrip();
  const { remind, checkin, setPlan } = useStore(useShallow(s => ({ remind: s.settings.remind, checkin: s.checkin, setPlan: s.setPlan })));
  const phase = useClock(trip)?.phase;
  const header = (sub: string) => (
    <AppHeader title="Hôm nay" caption={sub} back onBack={() => router.navigate('/trip')}
      right={<BellButton count={unread(trip)} onPress={() => router.navigate('/trip/activity')} />} />
  );

  if (phase?.kind !== 'during') {
    return (
      <View style={{ flex: 1 }}>
        {header(trip.name)}
        <EmptyState icon="pin" title={phase?.kind === 'after' ? 'Chuyến đi đã kết thúc' : 'Chuyến đi chưa bắt đầu'}
          body={phase?.kind === 'before' ? `Còn ${phase.daysLeft} ngày nữa. Màn này sẽ tự mở khi bạn đang đi.` : 'Xem lại hành trình trong phần Tổng kết.'} />
        <Dock>
          {phase?.kind === 'after'
            ? <Button variant="cta" icon="flag" label="Xem tổng kết" onPress={() => router.navigate('/trip/recap')} />
            : <Button variant="cta" icon="cal" label="Xem lịch trình" onPress={() => router.navigate('/trip')} />}
        </Dock>
      </View>
    );
  }

  const { day, minute } = phase;
  const plan = trip.plans[day] ?? [];
  const a = analyze(plan);
  // a stop counts as done once checked in, or once its end time has passed
  const isDone = (p: string) => { const x = a.stops.find(y => y.p === p)!; return !!trip.checkins[`${day}:${p}`] || x.s + x.d <= minute; };
  const next = a.stops.find(x => !isDone(x.p));
  const lateBy = next ? minute - next.s : 0;
  const late = !!next && lateBy > LATE_AFTER;
  const tomorrow = day < trip.days ? analyze(trip.plans[day + 1] ?? []).stops[0] : undefined;

  const directions = () => {
    if (!next) return;
    const [lat, lng] = PLACES[next.p].ll;
    Linking.openURL(Platform.OS === 'ios' ? `maps://?daddr=${lat},${lng}` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
  };

  return (
    <View style={{ flex: 1 }}>
      {header(`Ngày ${day} · ${dayLabel(trip, day)} · bây giờ ${hm(minute)}`)}
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1, paddingBottom: space.s3 }}>
        {!a.stops.length && <EmptyState icon="cal" title="Hôm nay không có lịch" body="Tự do khám phá, hoặc thêm điểm từ Khám phá." />}

        {next ? (
          <>
            {late && (
              <View style={{ gap: space.s1 }}>
                <Banner tone="err" title={`Đang trễ ${dur(lateBy)}`} body={`Lẽ ra đã tới ${PLACES[next.p].name} lúc ${hm(next.s)}.`} />
                <Button variant="secondary" icon="clock" label={`Dời phần còn lại ${dur(Math.ceil(lateBy / 15) * 15)}`}
                  onPress={() => { setPlan(day, shiftFrom(plan, next.p, lateBy), `Đã dời phần còn lại của Ngày ${day}`, next.p, `Ngày ${day} được dời ${dur(Math.ceil(lateBy / 15) * 15)} vì đang trễ`); success(); }} />
              </View>
            )}
            <SectionTitle title="Tiếp theo" />
            <View style={[s.hero, elevation.card]}>
              <Image source={img(PLACES[next.p].img, 800)} style={s.heroImg} contentFit="cover" />
              <View style={{ padding: space.s2, gap: space.s1 }}>
                <Txt v="title">{PLACES[next.p].name}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s1, flexWrap: 'wrap' }}>
                  <Icon name="clock" size={16} color={c.ink600} />
                  <Txt v="labelRegular" color={c.ink600}>{hm(next.s)} – {hm(next.s + next.d)}</Txt>
                  {lateBy < 0 ? <Tag tone="co" label={`Còn ${dur(-lateBy)}`} /> : late ? <Tag tone="err" icon="alert" label="Quá giờ" /> : <Tag tone="co" label="Đến giờ" />}
                </View>
                <Txt v="labelRegular" color={c.ink600}>{CAT[PLACES[next.p].cat].label} · {PLACES[next.p].meta} · mở {PLACES[next.p].hours}</Txt>
                {next.tin && <InfoRow icon="bike" text={`Từ ${PLACES[a.stops[a.stops.indexOf(next) - 1].p].name}: ${next.tin.min} phút · ${km(next.tin.km)}`} />}
                {remind && lateBy < -30 && <InfoRow icon="bell" tone="co" text={`Sẽ nhắc bạn lúc ${hm(next.s - 30)}, 30 phút trước giờ đi.`} />}
                <Button variant="secondary" icon="check" label="Đã tới nơi" onPress={() => { checkin(day, next.p); success(); }} style={{ marginTop: space.s1 }} />
              </View>
            </View>
          </>
        ) : a.stops.length ? (
          <Banner tone="ok" title="Xong lịch hôm nay" body={tomorrow ? `Ngày mai bắt đầu lúc ${hm(tomorrow.s)} ở ${PLACES[tomorrow.p].name}.` : 'Đây là ngày cuối của chuyến đi.'} />
        ) : null}

        {a.stops.length > 0 && <SectionTitle title="Cả ngày" right={<Txt v="caption" color={c.ink600}>{a.stops.filter(x => isDone(x.p)).length}/{a.stops.length} điểm</Txt>} />}
        {a.stops.map(x => {
          const d = isDone(x.p), cur = x === next;
          return (
            <ListRow key={x.p} strike={d} title={`${hm(x.s)} · ${PLACES[x.p].name}`} subtitle={`${dur(x.d)} · ${PLACES[x.p].meta}`}
              left={<View style={[s.dot, d && s.dotDone, cur && s.dotNow]}>{d ? <Icon name="check" size={16} color={c.white} strokeWidth={3} /> : <Icon name={CAT[PLACES[x.p].cat].icon} size={16} color={cur ? c.white : c.ink600} />}</View>}
              right={d ? (trip.checkins[`${day}:${x.p}`] ? <Tag tone="ok" label="Đã tới" /> : <Tag tone="co" label="Đã qua" />) : cur ? <Tag tone="co" label="Tiếp theo" /> : undefined} />
          );
        })}
      </ScrollView>
      {next && <Dock><Button variant="cta" icon="nav" label={`Chỉ đường tới ${PLACES[next.p].name}`} onPress={directions} /></Dock>}
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: c.white, borderRadius: radius.card, overflow: 'hidden' },
  heroImg: { height: 160, backgroundColor: c.ink200 },
  dot: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.ink100, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: c.ok700 },
  dotNow: { backgroundColor: c.co500 },
});
