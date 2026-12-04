import { useState } from 'react';
import { Text, View } from 'react-native';

import { doneOn } from '@/store';
import type { Task } from '@/store/types';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, addDays, todayKey, weekStart } from '@/lib/time';

import { Press, Txt } from './ui';

const PLOT_H = 104;
const BAR_W = 22; // dataviz spec: <= 24px, never fill the slot

/**
 * Single-series column chart: tasks completed per day this week.
 * The title names the series, so no legend. Bars are ink (>= 3:1 in both
 * modes); the selected day is full ink with its value labelled. Tap to inspect.
 */
export function WeekChart({ tasks }: { tasks: Task[] }) {
  const t = useTheme();
  const st = useSt();
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i));
  const values = days.map((d) => doneOn(tasks, d));
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  const [sel, setSel] = useState(Math.max(0, days.indexOf(today)));

  return (
    <View style={st.card}>
      <View style={st.head}>
        <Txt v="title">Việc đã xong trong tuần</Txt>
        <Txt v="number" style={{ fontSize: 22, lineHeight: 26 }}>
          {total}
        </Txt>
      </View>

      <View style={st.plot}>
        {/* Recessive gridline at the max, plus the baseline. */}
        <View style={st.grid} />
        <Text style={st.gridLabel}>{max}</Text>
        {days.map((d, i) => {
          const v = values[i];
          const future = d > today;
          const h = v ? Math.max(6, (v / max) * PLOT_H) : 0;
          const selected = i === sel;
          return (
            <Press
              key={d}
              style={st.slot}
              onPress={() => setSel(i)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${WEEKDAYS_LONG[i]}: ${future ? 'chưa tới' : `${v} việc đã xong`}`}>
              <View style={st.barArea}>
                {/* Every non-empty day carries its number; the selected one also labels zero or future. */}
                {(selected || v > 0) && <Text style={[st.value, !selected && { color: t.sub }]}>{future ? '-' : v}</Text>}
                {/* App accent, not grey: grey bars looked heavy against the green UI. */}
                {v > 0 && <View style={[st.bar, { height: h, backgroundColor: selected ? t.accentStrong : t.accent }]} />}
                {v === 0 && !future && <View style={[st.stub, { backgroundColor: t.faint }]} />}
              </View>
            </Press>
          );
        })}
        <View style={[st.grid, st.baseline]} />
      </View>

      <View style={st.labels}>
        {days.map((d, i) => (
          <Text key={d} style={[st.dow, (d === today || i === sel) && { color: t.text, fontFamily: F.bold }]}>
            {WEEKDAYS_SHORT[i]}
          </Text>
        ))}
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  card: { backgroundColor: t.surface, borderRadius: R.card, padding: 18 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  plot: { flexDirection: 'row', height: PLOT_H + 24, marginTop: 12, paddingLeft: 20, alignItems: 'flex-end' },
  grid: { position: 'absolute', left: 20, right: 0, height: 1, backgroundColor: t.line, top: 24 },
  baseline: { top: undefined, bottom: 0, backgroundColor: t.faint },
  gridLabel: { position: 'absolute', left: 0, top: 16, fontFamily: F.mono, fontSize: 11, color: t.sub },
  slot: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barArea: { alignItems: 'center', justifyContent: 'flex-end', height: PLOT_H + 24 },
  bar: { width: BAR_W, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  stub: { width: BAR_W, height: 3, borderRadius: 2 },
  value: { fontFamily: F.monoBold, fontSize: 13, color: t.text, marginBottom: 4 },
  labels: { flexDirection: 'row', paddingLeft: 20, marginTop: 8 },
  dow: { flex: 1, textAlign: 'center', fontFamily: F.medium, fontSize: 12, color: t.sub },
}));
