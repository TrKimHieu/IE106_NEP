import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Press, Selection, Sheet, Txt } from '@/components/ui';
import { improvement, periodMetrics, periodRange, periodSummary, previousRange, timeShare, type Period } from '@/lib/stats';
import { R, makeStyles, mix, useTheme } from '@/lib/theme';
import { WEEKDAYS_SHORT, fmtDate, fmtDur, todayKey, weekdayIndex } from '@/lib/time';
import { useStore } from '@/store';
import type { Task } from '@/store/types';

const PERIODS: { key: Period; label: string; prev: string }[] = [
  { key: 'week', label: 'Tuần', prev: 'tuần trước' },
  { key: 'month', label: 'Tháng', prev: 'tháng trước' },
];

/** Kỳ này vs kỳ trước, by tag, with an auto-written one-line takeaway. */
export function PeriodCompare({ tasks, onShare }: { tasks: Task[]; onShare?: (period: Period) => void }) {
  const st = useSt();
  const t = useTheme();
  const { settings } = useStore();
  const [period, setPeriod] = useState<Period>('week');
  const [detail, setDetail] = useState(false);
  const today = todayKey();
  const s = periodSummary(tasks, period, today);
  const share = timeShare(tasks, periodRange(period, today), settings.tags);
  const pctOf = new Map(s.byTag.map((r) => [r.tag, r.pct]));
  const prevLabel = PERIODS.find((p) => p.key === period)!.prev;

  return (
    <View style={st.card}>
      <View style={st.head}>
        <Txt v="h2" style={{ flex: 1 }}>So sánh</Txt>
        <View style={st.seg}>
          {PERIODS.map((p) => {
            const sel = p.key === period;
            return (
              <Press key={p.key} onPress={() => setPeriod(p.key)} style={st.segBtn} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={`So sánh theo ${p.label.toLowerCase()}`}>
                {sel && <Selection color={t.accent} radius={R.full} />}
                <Text style={[st.segText, { color: sel ? t.onAccent : t.text }]}>{p.label}</Text>
              </Press>
            );
          })}
        </View>
      </View>

      <Txt v="title">{s.insight}</Txt>

      {/* Time split: every tag, 0% included, each with its share of the period and change vs the last one. */}
      <Txt v="label" color={t.sub} style={{ marginTop: 4 }}>Phân bổ thời gian</Txt>
      {share.rows.map((r) => {
        const pct = r.minutes ? pctOf.get(r.tag) : undefined;
        return (
          <View key={r.tag} style={{ gap: 4 }}>
            <View style={st.row}>
              <Txt v="label" style={{ flex: 1 }} color={r.minutes ? t.text : t.sub}>{r.tag}</Txt>
              <Txt v="mono">{fmtDur(r.minutes) || '0p'} · {r.pct}%</Txt>
              {pct !== undefined && (
                <View style={[st.badge, { backgroundColor: pct === null || pct >= 0 ? t.accentSoft : t.bg }]}>
                  <Txt v="caption" color={pct !== null && pct < 0 ? t.danger : t.text}>
                    {pct === null ? 'mới' : `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct)}%`}
                  </Txt>
                </View>
              )}
            </View>
            <View style={[st.track, { backgroundColor: t.bg }]}>
              {r.pct > 0 && <View style={[st.fill, { width: `${r.pct}%`, backgroundColor: t.accentStrong }]} />}
            </View>
          </View>
        );
      })}
      <View style={[st.remark, { backgroundColor: mix(t.accent, t.surface, 0.15) }]}>
        <Txt v="sub" color={t.text}>{share.remark}</Txt>
      </View>
      {s.byTag.length > 0 && <Txt v="caption">Phần trăm thay đổi so với {prevLabel}</Txt>}

      <View style={st.tiles}>
        <Tile label="Việc xong" value={String(s.doneCount)} />
        <Tile label="Tỉ lệ xong" value={`${s.doneRate}%`} />
        <Tile label="Ngày tốt nhất" value={s.bestDay ? WEEKDAYS_SHORT[weekdayIndex(s.bestDay)] + ' ' + fmtDate(s.bestDay).slice(0, 5) : '—'} />
        <Tile label="Chuỗi dài nhất" value={`${s.longestStreak} ngày`} />
      </View>

      <Button label="So sánh chi tiết" icon="chart" variant="surface" style={{ backgroundColor: t.bg }} onPress={() => setDetail(true)} />
      {/* A filled button: as a plain text link it went unnoticed. */}
      {onShare && <Button label="Chia sẻ tổng kết" icon="share" onPress={() => onShare(period)} />}
      <CompareDetail tasks={tasks} period={period} visible={detail} onClose={() => setDetail(false)} />
    </View>
  );
}

function CompareDetail({ tasks, period, visible, onClose }: { tasks: Task[]; period: Period; visible: boolean; onClose: () => void }) {
  const st = useSt();
  const t = useTheme();
  const today = todayKey();
  const cur = periodMetrics(tasks, period, periodRange(period, today), today);
  const prev = periodMetrics(tasks, period, previousRange(period, today), today);
  const d = improvement(cur, prev);
  const names = period === 'week' ? ['kỳ này', 'tuần trước'] : ['kỳ này', 'tháng trước'];
  const slotLabels = period === 'week' ? WEEKDAYS_SHORT : ['T1', 'T2', 'T3', 'T4', 'T5'];
  const max = Math.max(1, ...cur.slots, ...prev.slots);
  const prevColor = mix(t.sub, t.surface, 0.45);
  const signed = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n)}${unit}`;
  const rows = [
    { label: 'Tỉ lệ hoàn thành', cur: `${cur.rate}%`, prev: `${prev.rate}%`, delta: signed(d.rate, ' điểm'), up: d.rate },
    { label: 'Đều đặn', cur: `${cur.activeDays}/${cur.days} ngày`, prev: `${prev.activeDays}/${prev.days} ngày`, delta: signed(d.steady, ' điểm'), up: d.steady },
    { label: 'Tổng thời gian', cur: fmtDur(cur.minutes) || '0p', prev: fmtDur(prev.minutes) || '0p', delta: `${d.minutes > 0 ? '+' : d.minutes < 0 ? '−' : '±'}${fmtDur(Math.abs(d.minutes)) || '0p'}`, up: d.minutes },
  ];
  return (
    <Sheet visible={visible} onClose={onClose} scroll>
      <Txt v="h1">So sánh chi tiết</Txt>
      <View style={[st.verdict, { backgroundColor: t.accent }]}>
        <Txt v="title" color={t.onAccent}>{d.verdict}</Txt>
      </View>

      {rows.map((r) => (
        <View key={r.label} style={st.metric}>
          <View style={{ flex: 1 }}>
            <Txt v="label">{r.label}</Txt>
            <Txt v="caption">{names[1]}: {r.prev}</Txt>
          </View>
          <Txt v="title">{r.cur}</Txt>
          <View style={[st.badge, { backgroundColor: r.up < 0 ? t.bg : t.accentSoft }]}>
            <Txt v="caption" color={r.up < 0 ? t.danger : t.text}>{r.delta}</Txt>
          </View>
        </View>
      ))}
      <Txt v="caption">Đều đặn: số ngày có ít nhất một việc xong, thay vì dồn hết vào một ngày.</Txt>

      {/* Paired columns: previous period (grey) beside this one (accent), done tasks per slot. */}
      <Txt v="label" style={{ marginTop: 16 }}>Việc xong theo {period === 'week' ? 'ngày' : 'tuần'}</Txt>
      <View style={st.pairs}>
        {slotLabels.map((label, i) => (
          <View key={label} style={st.pairSlot} accessible accessibilityLabel={`${label}: ${names[1]} ${prev.slots[i]}, ${names[0]} ${cur.slots[i]} việc`}>
            <View style={st.pairBars}>
              <View style={[st.pairBar, { height: Math.max(2, (prev.slots[i] / max) * 90), backgroundColor: prevColor }]} />
              <View style={[st.pairBar, { height: Math.max(2, (cur.slots[i] / max) * 90), backgroundColor: t.accentStrong }]} />
            </View>
            <Text style={[st.pairLabel, { color: t.sub }]}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={st.legend}>
        <View style={[st.legendDot, { backgroundColor: prevColor }]} /><Txt v="caption">{names[1]}</Txt>
        <View style={[st.legendDot, { backgroundColor: t.accentStrong, marginLeft: 12 }]} /><Txt v="caption">{names[0]}</Txt>
      </View>
      {cur.days < (period === 'week' ? 7 : 28) && <Txt v="caption">Kỳ này mới qua {cur.days} ngày; các số sẽ thay đổi đến hết kỳ.</Txt>}
    </Sheet>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  const st = useSt();
  return (
    <View style={st.tile}>
      <Txt v="caption">{label}</Txt>
      <Txt v="title" numberOfLines={1} adjustsFontSizeToFit>{value}</Txt>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  card: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seg: { flexDirection: 'row', backgroundColor: t.bg, borderRadius: R.full, padding: 3 },
  segBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: R.full },
  segText: { fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { minWidth: 52, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.full },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  tile: { flexGrow: 1, flexBasis: '45%', backgroundColor: t.bg, borderRadius: 14, padding: 12, gap: 2 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  remark: { borderRadius: 12, padding: 10 },
  verdict: { borderRadius: 14, padding: 14, marginVertical: 14 },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line },
  pairs: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 10, height: 112 },
  pairSlot: { flex: 1, alignItems: 'center', gap: 6 },
  pairBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 90 },
  pairBar: { width: 10, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  pairLabel: { fontSize: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, marginBottom: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
}));
