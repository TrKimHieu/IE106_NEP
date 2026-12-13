import { useTour, useTourTarget } from './tour/session';
import { STEPS } from './tour/steps';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { countedOn } from '@/store';
import type { Task } from '@/store/types';
import { useViewport } from '@/lib/responsive';
import { F, R, makeStyles, markColor, useTheme } from '@/lib/theme';
import { WEEKDAYS_SHORT, addDays, parseKey, todayKey, weekStart } from '@/lib/time';

import { Press, Selection } from './ui';

const RANGE = 52; // weeks before/after the current one

/**
 * Height of the strip. The screen that shows it also animates it to 0 when
 * leaving day mode, so both places have to agree on the number.
 */
export function weekStripHeight(short: boolean, showDots: boolean): number {
  return short ? 52 : showDots ? 84 : 72;
}

/**
 * Swipeable week of day capsules. The selected day is highlighted in the
 * accent (the "highlighter" mark); today keeps an ink ring when not selected.
 */
export function WeekStrip({
  selected,
  onSelect,
  tasks,
  showDots,
}: {
  selected: string;
  onSelect: (key: string) => void;
  tasks: Task[];
  showDots: boolean;
}) {
  const t = useTheme();
  const st = useSt();
  const tour = useTour();
  const choosing = !!tour?.run && STEPS[tour.run.index].target[0] === 'calendar.pickDay';
  const strip = useTourTarget('calendar.pickDay');
  const vp = useViewport();
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<string>>(null);
  const base = weekStart(todayKey());
  const weeks = useMemo(() => Array.from({ length: RANGE * 2 + 1 }, (_, i) => addDays(base, (i - RANGE) * 7)), [base]);
  const selIndex = weeks.indexOf(weekStart(selected));

  useEffect(() => {
    if (width && selIndex >= 0) list.current?.scrollToIndex({ index: selIndex, animated: true });
  }, [selIndex, width]);

  // Short viewports (landscape) keep the strip but compress it: date numbers
  // only, no dots, so the timeline still gets most of the height.
  const compact = vp.short;
  const dots = showDots && !compact;
  const height = weekStripHeight(compact, showDots);

  return (
    <View ref={strip} collapsable={false} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <FlatList
          ref={list}
          data={weeks}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={selIndex >= 0 ? selIndex : RANGE}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          windowSize={3}
          initialNumToRender={1}
          keyExtractor={(k) => k}
          onMomentumScrollEnd={(e) => {
            // Swiping to another week keeps the same weekday selected.
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            const wk = weeks[i];
            if (wk && wk !== weekStart(selected) && !tour?.run) {
              const dow = (parseKey(selected).getDay() + 6) % 7;
              onSelect(addDays(wk, dow));
            }
          }}
          renderItem={({ item: wk }) => (
            <View style={[st.week, { width }]}>
              {WEEKDAYS_SHORT.map((label, i) => {
                const key = addDays(wk, i);
                const sel = key === selected;
                const isToday = key === todayKey();
                const day = countedOn(tasks, key);
                const fg = sel ? t.onAccent : t.text;
                return (
                  <Press
                    key={key}
                    style={st.slot}
                    tourControl={choosing && !isToday}
                    onPress={() => { onSelect(key); if (choosing && !isToday) tour?.advance('calendar.pickDay'); }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={`${label} ngày ${parseKey(key).getDate()}, ${day.length} tác vụ${isToday ? ', hôm nay' : ''}`}>
                    <View style={[st.capsule, { height: height - 4 }, isToday && !sel && st.today]}>
                      {sel && <Selection color={t.accent} radius={R.full} />}
                      {!compact && <Text style={[st.dow, { color: sel ? t.onAccent : isToday ? t.text : t.sub }]}>{label}</Text>}
                      <Text style={[st.num, compact && st.numCompact, { color: fg }]}>{parseKey(key).getDate()}</Text>
                      {dots && (
                        <View style={st.dots}>
                          {day.slice(0, 3).map((task) => (
                            <View key={task.id} style={[st.dot, { backgroundColor: sel ? t.onAccent : markColor(task.color, isToday ? t.accentSoft : t.surface) }]} />
                          ))}
                        </View>
                      )}
                    </View>
                  </Press>
                );
              })}
            </View>
          )}
        />
      )}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  week: { flexDirection: 'row', paddingHorizontal: 10 },
  slot: { flex: 1, alignItems: 'center' },
  // Fills its slot up to 48: never overflows on 320dp, stays a capsule on wide screens.
  capsule: { width: '100%', maxWidth: 48, borderRadius: R.full, alignItems: 'center', justifyContent: 'center', gap: 2 },
  // Tint, not an outline: a ring next to the selected day read as a second selection.
  // Testers found the 20-45% wash too faint to spot today; 60% reads clearly but stays below the selected fill.
  today: { backgroundColor: t.accentSoft },
  dow: { fontFamily: F.medium, fontSize: 12, lineHeight: 15 },
  num: { fontFamily: F.bold, fontSize: 18, lineHeight: 22, fontVariant: ['tabular-nums'] },
  numCompact: { fontSize: 17, lineHeight: 21 },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
}));
