// Tab 1 · Lịch trình — the core "smart itinerary" screen.
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, IconButton } from '@/components/Button';
import { CAT, Connector, StopCard } from '@/components/Cards';
import { Ring, Tag } from '@/components/Controls';
import { Banner, EmptyState, InfoRow } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { AppHeader, DayChips, Dock } from '@/components/Layout';
import { BellButton, Stepper } from '@/components/More';
import { RouteMap } from '@/components/RouteMap';
import { Sheet, SheetBody, SheetFooter, SheetHeader, SheetHero } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { destination, img, PLACES } from '@/data/seed';
import type { Stop } from '@/data/types';
import { ExpenseSheet, type ExpenseDraft } from '@/features/budget/ExpenseSheet';
import { analyze, openHours, optimize, reorder, sessionOf, type StopInfo } from '@/features/itinerary/smart';
import { canEdit, unread, useClock } from '@/features/trip/derive';
import { dayLabel, lengthLabel, rangeLabel } from '@/lib/dates';
import { success } from '@/lib/feedback';
import { dur, hm, km, pct } from '@/lib/format';
import { useStore, useTrip } from '@/store';
import { color as c, elevation, radius, space } from '@/theme';

type SheetState = { type: 'stop'; i: number } | { type: 'edit'; p: string; s: number; d: number } | { type: 'compare' } | null;

/** Tag explaining why a stop is a problem (closed, late) or a candidate to move. */
function stopTag(x: StopInfo, moveCandidate: boolean) {
  if (x.closed) {
    const [o, cl] = openHours(x.p);
    return <Tag tone="err" icon="alert" label={x.s < o ? `Mở lúc ${hm(o)}` : `Đóng lúc ${hm(cl)}`} />;
  }
  return moveCandidate ? <Tag label="Nên dời" /> : undefined;
}

export default function PlanScreen() {
  const trip = useTrip();
  const { day, view, flash, setDay, setView, setSnooze, setPlan, removeStop, clearFlash, showToast, suggestToLeader } = useStore(useShallow(st => ({
    day: st.day, view: st.view, flash: st.flash, setDay: st.setDay, setView: st.setView, setSnooze: st.setSnooze,
    setPlan: st.setPlan, removeStop: st.removeStop, clearFlash: st.clearFlash, showToast: st.showToast, suggestToLeader: st.suggestToLeader,
  })));
  const editor = canEdit(trip);
  const plan = useMemo(() => trip.plans[day] ?? [], [trip.plans, day]);
  const a = useMemo(() => analyze(plan), [plan]);
  const sug = useMemo(() => optimize(plan), [plan]);
  const phase = useClock(trip)?.phase;
  const [sheet, setSheet] = useState<SheetState>(null);
  const [busy, setBusy] = useState(false);
  const [expense, setExpense] = useState<ExpenseDraft | null>(null);
  const [order, setOrder] = useState<string[] | null>(null);

  // bring a just-moved or just-added stop into view, highlight it briefly
  const scroll = useRef<ScrollView>(null);
  const rows = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!flash) return;
    const t1 = setTimeout(() => { const y = rows.current[flash]; if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 120), animated: true }); }, 150);
    const t2 = setTimeout(clearFlash, 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [flash, clearFlash]);

  const runOptimize = () => {
    setBusy(true);
    setTimeout(() => { setBusy(false); setSheet({ type: 'compare' }); }, 700);
  };
  const apply = () => {
    if (!sug) return;
    setSheet(null);
    setPlan(day, sug.plan, `Đã xếp lại Ngày ${day}`, sug.moved, `Lịch Ngày ${day} đã được xếp lại: ${PLACES[sug.moved].name} sang ${hm(sug.to)}`);
    success();
  };

  const preview: Stop[] | null = order ? reorder(plan, order) : null;
  const shown = preview ? analyze(preview) : a;
  const stop = sheet?.type === 'stop' ? a.stops[sheet.i] : null;
  const editPreview = sheet?.type === 'edit' ? analyze(plan.map(x => (x.p === sheet.p ? { ...x, s: sheet.s, d: sheet.d } : x))).stops.find(x => x.p === sheet.p) : null;
  const showSuggestion = !!sug && !trip.snooze[day] && view === 'list' && !order;

  const moveRow = (i: number, dir: -1 | 1) => setOrder(o => { const n = [...o!]; [n[i], n[i + dir]] = [n[i + dir], n[i]]; return n; });

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title={trip.name} caption={`${destination(trip.dest).name} · ${rangeLabel(trip)} · ${lengthLabel(trip.days)}`} back onBack={() => router.navigate('/')}
        right={<BellButton count={unread(trip)} onPress={() => router.navigate('/trip/activity')} />}>
        <DayChips days={trip.days} label={d => dayLabel(trip, d)} value={day} onChange={d => { setOrder(null); setDay(d); }} />
      </AppHeader>

      <View style={s.summary}>
        <Txt v="label" color={c.ink600} style={{ flex: 1 }}>
          <Txt v="label">{a.stops.length} điểm</Txt> · {dur(a.travelTotal)} di chuyển
        </Txt>
        {editor && a.stops.length > 1 && view === 'list' && (
          <IconButton icon="route" label="Đổi thứ tự các điểm" variant={order ? 'on' : 'light'} selected={!!order}
            onPress={() => setOrder(order ? null : a.stops.map(x => x.p))} />
        )}
        <IconButton icon="list" label="Dạng danh sách" variant={view === 'list' ? 'on' : 'light'} selected={view === 'list'} onPress={() => setView('list')} />
        <IconButton icon="map" label="Dạng bản đồ" variant={view === 'map' ? 'on' : 'light'} selected={view === 'map'} onPress={() => { setOrder(null); setView('map'); }} />
      </View>

      {view === 'map' ? (
        <View style={{ flex: 1, paddingHorizontal: space.s2, paddingBottom: space.s2 }}>{a.stops.length ? <RouteMap stops={a.stops} /> : <EmptyState icon="map" title="Chưa có điểm nào" body="Thêm địa điểm từ Khám phá." />}</View>
      ) : (
        <ScrollView ref={scroll} contentContainerStyle={s.list}>
          {phase?.kind === 'during' && !order && (
            <Button variant="secondary" icon="pin" label={`Đang đi · Ngày ${phase.day} · Mở Hôm nay`} onPress={() => router.navigate('/trip/today')} style={{ marginBottom: space.s2 }} />
          )}
          {phase?.kind === 'after' && !order && (
            <Button variant="secondary" icon="flag" label="Chuyến đã kết thúc · Xem tổng kết" onPress={() => router.navigate('/trip/recap')} style={{ marginBottom: space.s2 }} />
          )}
          {sug && trip.snooze[day] && !order && (
            <Button variant="secondary" icon="spark" label="Xem 1 gợi ý cho ngày này" onPress={() => setSnooze(day, false)} style={{ marginBottom: space.s2 }} />
          )}
          {order && <InfoRow icon="route" tone="co" text="Giữ nguyên các khung giờ, chỉ đổi thứ tự điểm. Nhãn đỏ báo chỗ không kịp hoặc đóng cửa." />}
          {!a.stops.length && <EmptyState icon="cal" title="Ngày này còn trống" body="Vào Khám phá để thêm địa điểm." />}

          {shown.stops.map((x, i) => {
            const p = PLACES[x.p];
            const prev = shown.stops[i - 1];
            const free = prev && x.tin ? x.s - (prev.s + prev.d + x.tin.min) : 0;
            return (
              <View key={x.p} onLayout={e => { rows.current[x.p] = e.nativeEvent.layout.y; }}>
                {x.tin && (
                  <Connector>
                    <Icon name="bike" size={16} color={c.ink600} />
                    <Txt v="caption" color={c.ink600}>{x.tin.min} phút · {km(x.tin.km)}</Txt>
                    {x.late > 0 && <Tag tone="err" icon="alert" label={`Trễ ${x.late} phút`} />}
                    {free >= 90 && <Txt v="caption" color={c.ink600}>· trống {dur(free)}</Txt>}
                  </Connector>
                )}
                {order ? (
                  <View style={s.reorderRow}>
                    <View style={{ flex: 1 }}>
                      <StopCard time={hm(x.s)} duration={dur(x.d)} title={p.name} meta={p.meta} cat={p.cat} photo={p.img} tag={stopTag(x, false)} onPress={() => {}} />
                    </View>
                    <View style={{ gap: space.s1 }}>
                      <IconButton icon="up" label={`Đưa ${p.name} lên`} onPress={() => i > 0 && moveRow(i, -1)} />
                      <IconButton icon="down" label={`Đưa ${p.name} xuống`} onPress={() => i < shown.stops.length - 1 && moveRow(i, 1)} />
                    </View>
                  </View>
                ) : (
                  <StopCard time={hm(x.s)} duration={dur(x.d)} title={p.name} meta={p.meta} cat={p.cat} photo={p.img}
                    flash={flash === x.p} tag={stopTag(x, sug?.moved === x.p)} onPress={() => setSheet({ type: 'stop', i })} />
                )}
              </View>
            );
          })}
        </ScrollView>
      )}

      {order && (
        <Dock>
          <View style={{ flexDirection: 'row', gap: space.s1 }}>
            <Button variant="ghost" label="Huỷ" onPress={() => setOrder(null)} style={{ flex: 1 }} />
            <Button variant="cta" label="Lưu thứ tự" style={{ flex: 2 }}
              onPress={() => { setPlan(day, preview!, `Đã đổi thứ tự Ngày ${day}`, undefined, `Thứ tự Ngày ${day} đã được chỉnh tay`); setOrder(null); success(); }} />
          </View>
        </Dock>
      )}

      {showSuggestion && sug && (
        <Dock>
          <View style={[s.suggest, elevation.float]} accessibilityRole="summary">
            <View style={s.row}>
              <Ring value={sug.hot.load} />
              <View style={{ flex: 1 }}>
                <Txt v="bodyStrong">Buổi {sug.hot.key.toLowerCase()} hơi kín</Txt>
                <Txt v="labelRegular" color={c.ink600}>Dời {PLACES[sug.moved].name} sang {hm(sug.to)} để đỡ vội?</Txt>
              </View>
            </View>
            <View style={[s.row, { gap: space.s1, marginTop: space.s2 }]}>
              <Button variant="ghost" label="Để sau" disabled={busy} onPress={() => { setSnooze(day, true); showToast('Đã ẩn gợi ý. Mở lại ở đầu danh sách.'); }} style={{ flex: 1 }} />
              {editor
                ? <Button variant="cta" icon="spark" label="Tự xếp lịch" loading={busy} onPress={runOptimize} style={{ flex: 2 }} />
                : <Button variant="cta" icon="spark" label="Đề xuất với trưởng đoàn" style={{ flex: 2 }}
                    onPress={() => { suggestToLeader(`dời ${PLACES[sug.moved].name} sang ${hm(sug.to)} (Ngày ${day})`); setSnooze(day, true); }} />}
            </View>
          </View>
        </Dock>
      )}

      {/* Compare before / after */}
      <Sheet visible={sheet?.type === 'compare' && !!sug} onClose={() => setSheet(null)}>
        {sug && (
          <>
            <SheetHeader title={`Đề xuất cho Ngày ${day}`} subtitle="Chỉ dời 1 điểm, giữ nguyên các điểm khác" onClose={() => setSheet(null)} />
            <SheetBody>
              <View style={[s.row, { gap: space.s1 }]}>
                {sug.before.loads.map((l, i) => ({ key: l.key, b: l.load, a: sug.after.loads[i].load }))
                  .filter(x => Math.abs(x.b - x.a) > 0.005)
                  .map(x => (
                    <View key={x.key} style={s.stat}>
                      <Txt v="caption" color={c.ink600}>Buổi {x.key.toLowerCase()}</Txt>
                      <Txt v="head">{pct(x.b)} → {pct(x.a)}</Txt>
                    </View>
                  ))}
              </View>
              <Txt v="label" color={c.ink600} style={{ marginTop: space.s3, marginBottom: space.s1 }}>Lịch mới</Txt>
              <View style={{ gap: space.s1 }}>
                {sug.after.stops.map(x => {
                  const moved = x.p === sug.moved;
                  return (
                    <View key={x.p} style={[s.diff, moved && { backgroundColor: c.sun100 }]}>
                      <View style={{ width: 56 }}>
                        <Txt v="label" style={{ fontFamily: 'Nunito_800ExtraBold' }}>{hm(x.s)}</Txt>
                        {moved && <Txt v="caption" color={c.ink600} style={{ textDecorationLine: 'line-through' }}>{hm(sug.from)}</Txt>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt v="bodyStrong" numberOfLines={1}>{PLACES[x.p].name}</Txt>
                        {moved && <Txt v="captionStrong" color={c.sun800}>Dời sang buổi {sessionOf(x.s)}</Txt>}
                      </View>
                    </View>
                  );
                })}
              </View>
            </SheetBody>
            <SheetFooter>
              <Button variant="secondary" label="Chỉnh tay" onPress={() => { setSheet(null); setOrder(a.stops.map(x => x.p)); }} style={{ flex: 1 }} />
              <Button variant="cta" label="Áp dụng" onPress={apply} style={{ flex: 2 }} />
            </SheetFooter>
          </>
        )}
      </Sheet>

      {/* Stop detail */}
      <Sheet visible={!!stop} onClose={() => setSheet(null)}>
        {stop && sheet?.type === 'stop' && (
          <>
            <SheetHero uri={img(PLACES[stop.p].img, 800)} onClose={() => setSheet(null)} />
            <SheetBody>
              <Txt v="title" accessibilityRole="header">{PLACES[stop.p].name}</Txt>
              <Txt v="labelRegular" color={c.ink600} style={{ marginTop: space.s1 }}>
                {hm(stop.s)} – {hm(stop.s + stop.d)} · {dur(stop.d)} · {CAT[PLACES[stop.p].cat].label} · mở {PLACES[stop.p].hours}
              </Txt>
              <Txt v="body" style={{ marginTop: space.s2 }}>{PLACES[stop.p].desc}</Txt>
              {stop.tin && <InfoRow icon="bike" text={`Từ ${PLACES[a.stops[sheet.i - 1].p].name}: ${stop.tin.min} phút · ${km(stop.tin.km)}`} />}
              {stop.closed && <View style={{ marginTop: space.s2 }}><Banner tone="err" title="Ngoài giờ mở cửa" body={`${PLACES[stop.p].name} mở ${PLACES[stop.p].hours}. Hãy sửa giờ.`} /></View>}
            </SheetBody>
            <SheetFooter>
              {editor && <IconButton icon="edit" label="Sửa giờ và thời lượng" onPress={() => setSheet({ type: 'edit', p: stop.p, s: stop.s, d: stop.d })} />}
              <Button variant="secondary" icon="wallet" label="Ghi chi phí" style={{ flex: 1 }} onPress={() => {
                const p = PLACES[stop.p];
                setSheet(null);
                setTimeout(() => setExpense({ name: p.name, cat: p.cat === 'food' ? 'food' : 'fun' }), 320);
              }} />
              <Button variant="cta" icon="nav" label="Chỉ đường" style={{ flex: 1 }} onPress={() => {
                const [lat, lng] = PLACES[stop.p].ll;
                Linking.openURL(Platform.OS === 'ios' ? `maps://?daddr=${lat},${lng}` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
              }} />
            </SheetFooter>
          </>
        )}
        {sheet?.type === 'edit' && editPreview && (
          <>
            <SheetHeader title={`Sửa ${PLACES[sheet.p].name}`} subtitle={`Mở ${PLACES[sheet.p].hours}`} onBack={() => setSheet(null)} />
            <SheetBody>
              <View style={{ gap: space.s1 }}>
                <Stepper label="Bắt đầu" value={sheet.s} min={360} max={1350} step={15} format={hm} onChange={v => setSheet({ ...sheet, s: v })} />
                <Stepper label="Thời lượng" value={sheet.d} min={15} max={300} step={15} format={dur} onChange={v => setSheet({ ...sheet, d: v })} />
                {editPreview.closed && <Banner tone="err" title="Ngoài giờ mở cửa" body={`Chọn giờ trong khoảng ${PLACES[sheet.p].hours}.`} />}
                {editPreview.late > 0 && <Banner tone="err" title={`Không kịp ${editPreview.late} phút`} body="Đi từ điểm trước tới đây mất nhiều thời gian hơn." />}
                {!editPreview.closed && !editPreview.late && <InfoRow icon="check" text={`Kết thúc lúc ${hm(sheet.s + sheet.d)}`} />}
              </View>
            </SheetBody>
            <SheetFooter>
              <Button variant="danger" icon="trash" label="Xoá" style={{ flex: 1 }} onPress={() => { removeStop(day, sheet.p); setSheet(null); }} />
              <Button variant="cta" label="Lưu" style={{ flex: 2 }} onPress={() => {
                setPlan(day, plan.map(x => (x.p === sheet.p ? { ...x, s: sheet.s, d: sheet.d } : x)), `Đã sửa ${PLACES[sheet.p].name}`, sheet.p,
                  `${PLACES[sheet.p].name} đổi sang ${hm(sheet.s)}–${hm(sheet.s + sheet.d)}`);
                setSheet(null); success();
              }} />
            </SheetFooter>
          </>
        )}
      </Sheet>

      <ExpenseSheet visible={!!expense} initial={expense ?? undefined} onClose={() => setExpense(null)}
        onSaved={() => { setExpense(null); router.navigate('/trip/budget'); }} />
    </View>
  );
}

const s = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingHorizontal: space.s2, paddingVertical: space.s2 },
  list: { paddingHorizontal: space.s2, paddingBottom: space.s3 },
  suggest: { backgroundColor: c.white, borderRadius: radius.sheet, padding: space.s2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  stat: { flex: 1, backgroundColor: c.ink50, borderRadius: radius.control, padding: space.s2 },
  diff: { flexDirection: 'row', alignItems: 'center', gap: space.s2, minHeight: 56, paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.card, backgroundColor: c.ink50 },
  reorderRow: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
});
