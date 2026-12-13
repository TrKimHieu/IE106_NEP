import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { useViewport } from '@/lib/responsive';
import { WEEKDAYS_SHORT, dateKey, parseKey, todayKey } from '@/lib/time';

import { Icon } from './Icon';
import { Press, Selection, Txt } from './ui';

/** Month grid date picker (Monday-first). */
export function MonthCalendar({
  value,
  onPick,
  week,
  color,
  dots,
  tourPractice,
  excludeDate,
}: {
  value: string;
  onPick: (key: string) => void;
  /** Highlight the whole Monday-first week of `value`, not only that day. */
  week?: boolean;
  /** Selection fill; defaults to the app accent. */
  color?: string;
  /** Optional: date keys that have tasks. */
  dots?: Set<string>;
  tourPractice?: boolean;
  excludeDate?: string;
}) {
  const t = useTheme();
  const st = useSt();
  const vp = useViewport();
  // Six rows have to fit a landscape sheet: shrink the cells instead of clipping the last weeks.
  const compact = vp.short;
  const cellH = compact ? 38 : 50;
  const daySize = compact ? 34 : 40;
  const fill = color ?? t.accent;
  const v = parseKey(value);
  const [cursor, setCursor] = useState(new Date(v.getFullYear(), v.getMonth(), 1));
  const today = todayKey();

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => dateKey(new Date(cursor.getFullYear(), cursor.getMonth(), i + 1))),
  ];
  // Always six weeks, so the sheet keeps one height from month to month.
  while (cells.length < 42) cells.push(null);

  const [dir, setDir] = useState(0);
  const shift = (n: number) => { setDir(n); setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1)); };
  const enter = dir ? layoutAnim((dir > 0 ? FadeInRight : FadeInLeft).duration(TIMING.base.duration).easing(EASE_OUT)) : undefined;
  const [picking, setPicking] = useState(false);
  const selectedRow = week && cells.indexOf(value) >= 0 ? Math.floor(cells.indexOf(value) / 7) : -1;
  const inWeek = (row: number) => row === selectedRow;

  return (
    <View>
      <View style={[st.head, compact && st.headCompact]}>
        <Press tourControl={tourPractice} onPress={() => setPicking((p) => !p)} style={st.title} accessibilityRole="button" accessibilityState={{ expanded: picking }} accessibilityHint="Chọn nhanh tháng và năm">
          <Txt v="h1">
            Tháng {cursor.getMonth() + 1}, {cursor.getFullYear()}
          </Txt>
          <Icon name={picking ? 'chevronUp' : 'chevronDown'} size={18} color={t.text} />
        </Press>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Press tourControl={tourPractice} onPress={() => shift(picking ? -12 : -1)} style={st.nav} accessibilityRole="button" accessibilityLabel={picking ? 'Năm trước' : 'Tháng trước'}>
            <Icon name="chevronLeft" size={20} color={t.text} />
          </Press>
          <Press tourControl={tourPractice} onPress={() => shift(picking ? 12 : 1)} style={st.nav} accessibilityRole="button" accessibilityLabel={picking ? 'Năm sau' : 'Tháng sau'}>
            <Icon name="chevronRight" size={20} color={t.text} />
          </Press>
        </View>
      </View>
      {picking && (
        <View style={st.months}>
          {Array.from({ length: 12 }, (_, m) => {
            const on = m === cursor.getMonth();
            return (
              <Press tourControl={tourPractice} key={m} onPress={() => { setCursor(new Date(cursor.getFullYear(), m, 1)); setPicking(false); }}
                style={st.month} accessibilityRole="button" accessibilityState={{ selected: on }}>
                {on && <Selection color={fill} radius={R.full} />}
                <Text style={[st.dayText, on && { color: t.onAccent }]}>Th {m + 1}</Text>
              </Press>
            );
          })}
        </View>
      )}
      {!picking && <View style={st.row}>
        {WEEKDAYS_SHORT.map((d) => (
          <Text key={d} style={st.dow}>
            {d}
          </Text>
        ))}
      </View>}
      {!picking && <Animated.View key={`${cursor.getFullYear()}-${cursor.getMonth()}`} entering={enter}>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={st.row}>
          {inWeek(r) && <View style={[st.band, { height: daySize, backgroundColor: fill }]} />}
          {cells.slice(r * 7, r * 7 + 7).map((k, i) => {
            const sel = week ? inWeek(r) && !!k : k === value;
            const isToday = k === today;
            return (
              <Press
                key={k ?? `e${i}`}
                tourControl={tourPractice}
                disabled={!k || k === excludeDate}
                onPress={() => k && onPick(k)}
                style={[st.cell, { height: cellH }]}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={k ? `Ngày ${parseKey(k).getDate()}${isToday ? ', hôm nay' : ''}` : undefined}>
                {k && (
                  <View style={[st.day, { width: daySize, height: daySize, borderRadius: daySize / 2 }, isToday && (week || !sel) && st.today]}>
                    {sel && !week && <Selection color={fill} radius={R.full} />}
                    <Text style={[st.dayText, sel && !(week && isToday) && { color: t.onAccent }]}>{parseKey(k).getDate()}</Text>
                  </View>
                )}
                {k && dots?.has(k) && (week || !sel) && <View style={st.dot} />}
              </Press>
            );
          })}
        </View>
      ))}
      </Animated.View>}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  headCompact: { marginBottom: 8 },
  nav: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  band: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: R.full },
  title: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  months: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  month: { width: '25%', height: 48, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  dow: { flex: 1, textAlign: 'center', color: t.sub, fontFamily: F.semibold, fontSize: 12, marginBottom: 8 },
  cell: { flex: 1, alignItems: 'center', height: 50 },
  day: { width: 40, height: 40, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  today: { backgroundColor: t.accentSoft },
  dayText: { fontFamily: F.semibold, fontSize: 16, color: t.text, fontVariant: ['tabular-nums'] },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2, backgroundColor: t.sub },
}));
