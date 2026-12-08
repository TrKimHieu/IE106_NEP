import { router } from 'expo-router';
import { MascotSay } from './mascot/MascotSay';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { countedOn, doneOn } from '@/store';
import type { Task } from '@/store/types';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, addDays, fmtDate, todayKey, weekStart, weekdayIndex } from '@/lib/time';

import { Icon } from './Icon';
import { Button, Press, Sheet, Txt } from './ui';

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
  const [detail, setDetail] = useState<string | null>(null);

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
              // Hold a bar for that day's summary; an empty day has no bar to hold, so a tap opens it.
              onPress={() => { setSel(i); if (!v) setDetail(d); }}
              onLongPress={() => { setSel(i); setDetail(d); }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityHint="Giữ để xem tóm tắt ngày"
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
      <Txt v="caption" style={{ marginTop: 10 }}>Giữ một cột để xem tóm tắt ngày đó.</Txt>
      <DaySummary tasks={tasks} date={detail} onClose={() => setDetail(null)} />
    </View>
  );
}

/** Days in a row the task was done, counting back from `date`. */
function runUntil(task: Task, date: string): number {
  let n = 0;
  for (let d = date; task.doneDates.includes(d); d = addDays(d, -1)) n++;
  return n;
}

function DaySummary({ tasks, date, onClose }: { tasks: Task[]; date: string | null; onClose: () => void }) {
  const t = useTheme();
  const today = todayKey();
  const all = date ? countedOn(tasks, date) : [];
  const done = all.filter((x) => date && x.doneDates.includes(date));
  const future = !!date && date > today;
  const title = date ? `${WEEKDAYS_LONG[weekdayIndex(date)]}, ${fmtDate(date).slice(0, 5)}` : '';
  const addHere = () => { onClose(); router.push({ pathname: '/task', params: { date: date! } }); };
  return (
    <Sheet visible={date !== null} onClose={onClose}>
      <Txt v="h1" style={{ marginBottom: 12 }}>{title}</Txt>
      {all.length === 0 ? (
        <>
          <MascotSay state="bored">{`${future ? 'Ngày này chưa có việc nào.' : 'Ngày này đang trống.'} Bạn có muốn thêm một hoạt động không?`}</MascotSay>
          <Button label="Thêm việc cho ngày này" icon="plus" style={{ marginTop: 16 }} onPress={addHere} />
        </>
      ) : done.length === 0 ? (
        <>
          <MascotSay state={future ? 'idle' : 'sad'}>{future ? `Có ${all.length} việc đang chờ ngày này.` : `Hôm đó bạn chưa hoàn thành việc nào trong ${all.length} việc. Không sao, ngày mai làm lại nhé.`}</MascotSay>
          <Button label="Thêm việc cho ngày này" icon="plus" variant="surface" style={{ marginTop: 16 }} onPress={addHere} />
        </>
      ) : (
        <>
          <Txt v="title">Hoàn thành {done.length}/{all.length} việc</Txt>
          <View style={{ gap: 8, marginTop: 12 }}>
            {done.map((x) => {
              const run = x.repeat !== 'none' ? runUntil(x, date!) : 0;
              return (
                <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name="checkCircle" size={18} color={x.color} />
                  <Txt v="label" style={{ flex: 1 }} numberOfLines={1}>{x.title}</Txt>
                  {run > 1 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon name="flame" size={14} color={t.accentText} />
                      <Txt v="caption" color={t.accentText}>{run} ngày liền</Txt>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
    </Sheet>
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
