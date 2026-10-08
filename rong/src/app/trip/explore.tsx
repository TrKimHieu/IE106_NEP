// Tab 2 · Khám phá — search, filter, save to "Muốn đi", group polls, and add a place into a free slot.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, IconButton } from '@/components/Button';
import { CAT, IconTile, ListRow, PlaceCard } from '@/components/Cards';
import { Chip, OptionRow, SearchField, TextField } from '@/components/Controls';
import { Banner, EmptyState, InfoRow } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, Dock } from '@/components/Layout';
import { BellButton } from '@/components/More';
import { Sheet, SheetBody, SheetFooter, SheetHeader, SheetHero } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { destination, img, PLACES, placesOf } from '@/data/seed';
import type { PlaceCat, Poll, Trip } from '@/data/types';
import { sessionOf, slots } from '@/features/itinerary/smart';
import { canEdit, isLarge, isSolo, unread } from '@/features/trip/derive';
import { success, tap } from '@/lib/feedback';
import { dur, hm, pct } from '@/lib/format';
import { useStore, useTrip } from '@/store';
import { color as c, radius, space } from '@/theme';

type Filter = 'all' | PlaceCat | 'fav';
type SheetState =
  | { type: 'place'; id: string }
  | { type: 'slot'; id: string; day: number; pick: number }
  | { type: 'poll'; id: number }
  | { type: 'newPoll' }
  | null;

const DEADLINES = ['Trong 1 giờ', 'Tối nay', 'Ngày mai'];

const findScheduled = (t: Trip, id: string) => {
  for (let d = 1; d <= t.days; d++) { const x = t.plans[d]?.find(y => y.p === id); if (x) return { day: d, s: x.s }; }
  return null;
};
const tally = (p: Poll) => p.options.map(o => ({ o, n: Object.values(p.votes).filter(v => v === o).length }));

export default function ExploreScreen() {
  const trip = useTrip();
  const { day, toggleFav, setPlan, focusStop, createPoll, vote, closePoll, suggestToLeader } = useStore(useShallow(st => ({
    day: st.day, toggleFav: st.toggleFav, setPlan: st.setPlan, focusStop: st.focusStop,
    createPoll: st.createPoll, vote: st.vote, closePoll: st.closePoll, suggestToLeader: st.suggestToLeader,
  })));
  const editor = canEdit(trip), solo = isSolo(trip);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sheet, setSheet] = useState<SheetState>(null);
  const [pollTitle, setPollTitle] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>([]);
  const [deadline, setDeadline] = useState(DEADLINES[1]);

  const favIds = placesOf(trip.dest).filter(id => trip.fav[id]);
  const ids = useMemo(() => placesOf(trip.dest).filter(id => {
    const p = PLACES[id];
    if (filter === 'fav') return !!trip.fav[id];
    if (filter !== 'all' && p.cat !== filter) return false;
    const k = q.trim().toLowerCase();
    return !k || `${p.name} ${p.meta}`.toLowerCase().includes(k);
  }), [q, filter, trip.fav, trip.dest]);

  const filters: [Filter, string][] = [['all', 'Tất cả'], ['food', 'Ăn uống'], ['nature', 'Thiên nhiên'], ['water', 'Sông hồ'], ['checkin', 'Check-in'], ['fav', `Muốn đi (${favIds.length})`]];
  const placeId = sheet?.type === 'place' || sheet?.type === 'slot' ? sheet.id : null;
  const place = placeId ? PLACES[placeId] : null;
  const sched = placeId ? findScheduled(trip, placeId) : null;
  const slotList = sheet?.type === 'slot' ? slots(trip.plans[sheet.day] ?? [], sheet.id) : [];
  const poll = sheet?.type === 'poll' ? trip.polls.find(p => p.id === sheet.id) : undefined;

  const addToPlan = () => {
    if (sheet?.type !== 'slot') return;
    const f = slotList[sheet.pick];
    if (!f) return;
    setSheet(null);
    if (!editor) { suggestToLeader(`thêm ${PLACES[sheet.id].name} vào Ngày ${sheet.day} lúc ${hm(f.s)}`); return; }
    setPlan(sheet.day, f.plan, `Đã thêm ${PLACES[sheet.id].name} vào Ngày ${sheet.day}`, sheet.id, `Đã thêm ${PLACES[sheet.id].name} vào Ngày ${sheet.day} lúc ${hm(f.s)}`);
    success();
    router.navigate('/trip');
  };
  const openNewPoll = () => { setPollTitle('Đi đâu tiếp theo?'); setPollOptions(favIds.slice(0, 3)); setDeadline(DEADLINES[1]); setSheet({ type: 'newPoll' }); };

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={`Khám phá ${destination(trip.dest).name}`} caption={solo ? 'Gợi ý cho chuyến đi một mình' : `Gợi ý cho nhóm ${trip.size} người`} back onBack={() => router.navigate('/')}
        right={<BellButton count={unread(trip)} onPress={() => router.navigate('/trip/activity')} />}>
        <SearchField value={q} onChangeText={setQ} placeholder="Tìm quán ăn, điểm check-in…" />
      </AppHeader>
      <FlatList
        data={ids}
        keyExtractor={id => id}
        contentContainerStyle={{ padding: space.s2, gap: space.s2 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: space.s2 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s1, paddingHorizontal: space.s2 }} style={{ marginHorizontal: -space.s2 }}>
              {filters.map(([k, label]) => <Chip key={k} label={label} icon={k === 'fav' ? 'heart' : undefined} selected={filter === k} onPress={() => setFilter(k)} />)}
            </ScrollView>
            {!solo && trip.polls.slice(0, 2).map(p => {
              const voted = Object.keys(p.votes).length;
              return (
                <ListRow key={p.id} left={<IconTile icon="chart" />} title={p.title} onPress={() => setSheet({ type: 'poll', id: p.id })}
                  subtitle={p.closed ? `Đã chốt: ${PLACES[p.winner!].name}` : `${voted}/${trip.members.length} đã bỏ phiếu · hạn ${p.deadline.toLowerCase()}`}
                  right={p.closed ? <Icon name="check" color={c.ok700} /> : (p.votes[trip.me] ? undefined : <Txt v="captionStrong" color={c.co700}>Bỏ phiếu</Txt>)} />
              );
            })}
            {filter === 'fav' && !solo && favIds.length === 1 && <InfoRow icon="chart" tone="co" text="Lưu thêm ít nhất 1 nơi nữa để tạo bình chọn." />}
          </View>
        }
        ListEmptyComponent={filter === 'fav'
          ? <EmptyState icon="heart" title="Chưa lưu địa điểm nào" body="Bấm biểu tượng trái tim trên một địa điểm để lưu cho cả nhóm." />
          : <EmptyState icon="search" title="Không tìm thấy" body="Thử từ khoá khác." />}
        renderItem={({ item: id }) => {
          const p = PLACES[id];
          const sc = findScheduled(trip, id);
          return (
            <PlaceCard title={p.name} cat={p.cat} rate={p.rate} price={p.price} photo={p.img} fav={!!trip.fav[id]}
              scheduled={sc ? `Ngày ${sc.day} · ${hm(sc.s)}` : undefined}
              onPress={() => setSheet({ type: 'place', id })} onFav={() => toggleFav(id)} />
          );
        }}
      />

      {filter === 'fav' && !solo && favIds.length >= 2 && (
        <Dock><Button variant="cta" icon="chart" label="Tạo bình chọn" onPress={openNewPoll} /></Dock>
      )}

      <Sheet visible={!!sheet} onClose={() => setSheet(null)}>
        {sheet?.type === 'place' && place && (
          <>
            <SheetHero uri={img(place.img, 800)} onClose={() => setSheet(null)} />
            <SheetBody>
              <Txt v="title" accessibilityRole="header">{place.name}</Txt>
              <Txt v="labelRegular" color={c.ink600} style={{ marginTop: space.s1 }}>{CAT[place.cat].label} · {place.rate} ★ · mở {place.hours}</Txt>
              <Txt v="body" style={{ marginTop: space.s2 }}>{place.desc}</Txt>
              <InfoRow icon="wallet" text={place.price} />
              {sched && <InfoRow icon="cal" tone="co" text={`Đã có trong lịch · Ngày ${sched.day}, ${hm(sched.s)}`} />}
            </SheetBody>
            <SheetFooter>
              <IconButton icon={trip.fav[sheet.id] ? 'heartFilled' : 'heart'} label={trip.fav[sheet.id] ? 'Bỏ khỏi Muốn đi' : 'Lưu vào Muốn đi'}
                variant={trip.fav[sheet.id] ? 'on' : 'light'} selected={!!trip.fav[sheet.id]} onPress={() => toggleFav(sheet.id)} />
              {sched
                ? <Button variant="cta" label="Xem trong lịch" style={{ flex: 1 }} onPress={() => { setSheet(null); focusStop(sched.day, sheet.id); router.navigate('/trip'); }} />
                : <Button variant="cta" icon="plus" label={editor ? 'Thêm vào lịch' : 'Đề xuất thêm vào lịch'} style={{ flex: 1 }}
                    onPress={() => setSheet({ type: 'slot', id: sheet.id, day: Math.min(day, trip.days), pick: 0 })} />}
            </SheetFooter>
          </>
        )}

        {sheet?.type === 'slot' && (
          <>
            <SheetHeader title={editor ? 'Thêm vào lịch' : 'Đề xuất thêm vào lịch'} subtitle={`${PLACES[sheet.id].name} · khoảng ${dur(PLACES[sheet.id].duration)}`}
              onBack={() => setSheet({ type: 'place', id: sheet.id })} />
            <SheetBody>
              <Txt v="label" style={{ marginBottom: space.s1 }}>Ngày nào?</Txt>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s1 }}>
                {Array.from({ length: trip.days }, (_, i) => i + 1).map(d => (
                  <Chip key={d} label={`Ngày ${d}`} selected={sheet.day === d} onPress={() => setSheet({ ...sheet, day: d, pick: 0 })} />
                ))}
              </ScrollView>
              <Txt v="label" style={{ marginTop: space.s3, marginBottom: space.s1 }}>Khung giờ gợi ý</Txt>
              {slotList.length ? (
                <View style={{ gap: space.s1 }}>
                  {slotList.map((f, i) => (
                    <OptionRow key={f.s} selected={sheet.pick === i} onPress={() => setSheet({ ...sheet, pick: i })}
                      title={`${hm(f.s)} – ${hm(f.e)}`}
                      subtitle={`Buổi ${sessionOf(f.s)}${f.prev ? ` · sau ${PLACES[f.prev.p].name}` : ''} · ngày kín nhất ${pct(f.maxLoad)}`} />
                  ))}
                </View>
              ) : (
                <Banner tone="err" title={`Ngày ${sheet.day} không còn chỗ phù hợp`} body={`Có thể do đã kín, hoặc ${PLACES[sheet.id].name} chỉ mở ${PLACES[sheet.id].hours}. Thử ngày khác.`} />
              )}
            </SheetBody>
            <SheetFooter>
              <Button variant="cta" label={editor ? `Thêm vào Ngày ${sheet.day}` : 'Gửi đề xuất'} disabled={!slotList.length} onPress={addToPlan} style={{ flex: 1 }} />
            </SheetFooter>
          </>
        )}

        {sheet?.type === 'newPoll' && (
          <>
            <SheetHeader title="Tạo bình chọn" subtitle="Chọn 2–4 nơi trong Muốn đi" onClose={() => setSheet(null)} />
            <SheetBody>
              <TextField label="Câu hỏi" value={pollTitle} onChangeText={setPollTitle} placeholder="VD: Tối nay ăn gì?" />
              <View style={{ gap: space.s1, marginTop: space.s2 }}>
                {favIds.map(id => {
                  const on = pollOptions.includes(id);
                  return <OptionRow key={id} kind="check" selected={on} title={PLACES[id].name} subtitle={CAT[PLACES[id].cat].label}
                    onPress={() => setPollOptions(o => (on ? o.filter(x => x !== id) : o.length >= 4 ? o : [...o, id]))} />;
                })}
              </View>
              <Txt v="label" style={{ marginTop: space.s3, marginBottom: space.s1 }}>Hạn bỏ phiếu</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 }}>
                {DEADLINES.map(d => <Chip key={d} label={d} selected={deadline === d} onPress={() => setDeadline(d)} />)}
              </View>
            </SheetBody>
            <SheetFooter>
              <Button variant="cta" label="Gửi cho nhóm" disabled={pollOptions.length < 2 || !pollTitle.trim()} style={{ flex: 1 }}
                onPress={() => { createPoll(pollTitle.trim(), pollOptions, deadline); setSheet(null); setFilter('all'); success(); }} />
            </SheetFooter>
          </>
        )}

        {sheet?.type === 'poll' && poll && <PollBody trip={trip} poll={poll} editor={editor} large={isLarge(trip)}
          onClose={() => setSheet(null)}
          onVote={o => vote(poll.id, trip.me, o)}
          onCloseVote={w => closePoll(poll.id, w)}
          onAdd={w => setSheet({ type: 'slot', id: w, day: Math.min(day, trip.days), pick: 0 })} />}
      </Sheet>
    </View>
  );
}

function PollBody({ trip, poll, editor, large, onClose, onVote, onCloseVote, onAdd }: {
  trip: Trip; poll: Poll; editor: boolean; large: boolean;
  onClose: () => void; onVote: (o: string) => void; onCloseVote: (w: string) => void; onAdd: (w: string) => void;
}) {
  const t = tally(poll);
  const voted = Object.keys(poll.votes).length;
  const top = Math.max(...t.map(x => x.n));
  const leaders = t.filter(x => x.n === top && top > 0).map(x => x.o);
  const mine = poll.votes[trip.me];
  // tie: the leader's own vote decides
  const winner = leaders.length === 1 ? leaders[0] : leaders.includes(mine) ? mine : undefined;
  const sched = poll.winner ? findScheduled(trip, poll.winner) : null;
  return (
    <>
      <SheetHeader title={poll.title} subtitle={poll.closed ? 'Đã chốt' : `${large ? pct(voted / trip.members.length) : `${voted}/${trip.members.length}`} đã bỏ phiếu · hạn ${poll.deadline.toLowerCase()}`} onClose={onClose} />
      <SheetBody>
        <View style={{ gap: space.s1 }}>
          {t.map(({ o, n }) => {
            const on = mine === o, win = poll.winner === o;
            return (
              <Pressable key={o} accessibilityRole="radio" accessibilityLabel={`${PLACES[o].name}, ${n} phiếu`} accessibilityState={{ selected: on, disabled: poll.closed }}
                disabled={poll.closed} onPress={() => { tap(); onVote(o); }}
                style={({ pressed }) => [s.opt, (on || win) && s.optOn, pressed && { backgroundColor: c.ink100 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s2 }}>
                  {!poll.closed && <View style={[s.radio, on && s.radioOn]} />}
                  {win && <Icon name="check" color={c.co700} />}
                  <Txt v="bodyStrong" style={{ flex: 1 }}>{PLACES[o].name}</Txt>
                  <Txt v="label" color={c.ink600}>{n} phiếu</Txt>
                </View>
                <View style={s.track}><View style={[s.fill, { width: `${voted ? (n / Math.max(voted, 1)) * 100 : 0}%` }]} /></View>
              </Pressable>
            );
          })}
        </View>
        {!poll.closed && leaders.length > 1 && <View style={{ marginTop: space.s2 }}><InfoRow icon="alert" text="Đang hoà phiếu. Khi chốt, lựa chọn của trưởng đoàn sẽ quyết định." /></View>}
        {poll.closed && sched && <InfoRow icon="cal" tone="co" text={`Đã có trong lịch · Ngày ${sched.day}, ${hm(sched.s)}`} />}
      </SheetBody>
      <SheetFooter>
        {!poll.closed && editor && <Button variant="cta" label="Chốt kết quả" disabled={!winner} onPress={() => winner && onCloseVote(winner)} style={{ flex: 1 }} />}
        {!poll.closed && !editor && <Button variant="ghost" label={mine ? 'Xong' : 'Để sau'} onPress={onClose} style={{ flex: 1 }} />}
        {poll.closed && !sched && <Button variant="cta" icon="plus" label={editor ? `Thêm ${PLACES[poll.winner!].name} vào lịch` : 'Đề xuất thêm vào lịch'} onPress={() => onAdd(poll.winner!)} style={{ flex: 1 }} />}
        {poll.closed && sched && <Button variant="ghost" label="Đóng" onPress={onClose} style={{ flex: 1 }} />}
      </SheetFooter>
    </>
  );
}

const s = StyleSheet.create({
  opt: { minHeight: 72, borderRadius: radius.control, borderWidth: 1, borderColor: c.ink200, backgroundColor: c.white, padding: space.s2, gap: space.s1 },
  optOn: { borderColor: c.co500, borderWidth: 2, backgroundColor: c.co50 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.ink600 },
  radioOn: { borderWidth: 8, borderColor: c.co500 },
  track: { height: 8, borderRadius: 4, backgroundColor: c.ink100, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: c.co500 },
});
