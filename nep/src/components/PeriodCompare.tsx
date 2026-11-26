import { useState } from 'react';
import { Text, View } from 'react-native';

import { Press, Selection, Txt } from '@/components/ui';
import { periodSummary, type Period } from '@/lib/stats';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, fmtDate, fmtDur, todayKey, weekdayIndex } from '@/lib/time';
import type { Task } from '@/store/types';

const PERIODS: { key: Period; label: string; prev: string }[] = [
  { key: 'week', label: 'Tuần', prev: 'tuần trước' },
  { key: 'month', label: 'Tháng', prev: 'tháng trước' },
];

/** Kỳ này vs kỳ trước, by tag, with an auto-written one-line takeaway. */
export function PeriodCompare({ tasks, onShare }: { tasks: Task[]; onShare?: (period: Period) => void }) {
  const st = useSt();
  const t = useTheme();
  const [period, setPeriod] = useState<Period>('week');
  const s = periodSummary(tasks, period, todayKey());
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

      {s.byTag.map((r) => (
        <View key={r.tag} style={st.row}>
          <Txt v="label" style={{ flex: 1 }}>{r.tag}</Txt>
          <Txt v="mono">{fmtDur(r.cur) || '0p'}</Txt>
          <View style={[st.badge, { backgroundColor: r.pct === null ? t.accentSoft : r.pct >= 0 ? t.accentSoft : t.bg }]}>
            <Txt v="caption" color={r.pct !== null && r.pct < 0 ? t.danger : t.text}>
              {r.pct === null ? 'mới' : `${r.pct > 0 ? '+' : r.pct < 0 ? '−' : ''}${Math.abs(r.pct)}%`}
            </Txt>
          </View>
        </View>
      ))}
      {s.byTag.length > 0 && <Txt v="caption">So với {prevLabel}</Txt>}

      <View style={st.tiles}>
        <Tile label="Việc xong" value={String(s.doneCount)} />
        <Tile label="Tỉ lệ xong" value={`${s.doneRate}%`} />
        <Tile label="Ngày tốt nhất" value={s.bestDay ? WEEKDAYS_LONG[weekdayIndex(s.bestDay)].replace('Thứ ', 'T.') + ' ' + fmtDate(s.bestDay).slice(0, 5) : '—'} />
        <Tile label="Chuỗi dài nhất" value={`${s.longestStreak} ngày`} />
      </View>

      {onShare && (
        <Press onPress={() => onShare(period)} style={st.share} accessibilityRole="button">
          <Txt v="label" color={t.accentText}>Chia sẻ tổng kết</Txt>
        </Press>
      )}
    </View>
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
  share: { alignSelf: 'flex-start', paddingVertical: 6 },
}));
