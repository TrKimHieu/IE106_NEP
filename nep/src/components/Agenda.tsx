import { useMemo } from 'react';
import { ScrollView } from 'react-native-gesture-handler';
import { Text, View } from 'react-native';

import { countedOn, isDone } from '@/store';
import type { Task } from '@/store/types';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, WEEKDAYS_SHORT, addDays, dateKey, durationSummary, fmtDateLong, fmtDur, fmtTime, parseKey, todayKey, weekdayIndex } from '@/lib/time';

import { Icon } from './Icon';
import { CheckCircle, IconBubble, Press, Selection, Txt } from './ui';

/**
 * Tasks a week or month overview lists for a day. The wake/sleep anchors sit
 * on every day, so in an overview they would only repeat; the day timeline keeps them.
 */
export function agendaOn(tasks: Task[], key: string): Task[] {
  return countedOn(tasks, key);
}

type Handlers = {
  onOpen: (task: Task, date: string) => void;
  onToggle: (task: Task, date: string) => void;
  /** Show this day on the timeline. */
  onDay: (date: string) => void;
};

/** One compact row: time, icon, title, done toggle. */
export function AgendaRow({ task, date, first, onOpen, onToggle }: { task: Task; date: string; first: boolean } & Omit<Handlers, 'onDay'>) {
  const t = useTheme();
  const st = useSt();
  const done = isDone(task, date);
  const start = task.start ?? 0;
  const when = task.start === null ? 'Chưa có giờ' : fmtTime(start);
  return (
    <View style={[st.row, !first && st.rowLine]}>
      <Press
        style={st.rowMain}
        onPress={() => onOpen(task, date)}
        accessibilityRole="button"
        accessibilityLabel={`${task.title}, ${when}${task.duration ? `, ${fmtDur(task.duration)}` : ''}${done ? ', đã xong' : ''}`}>
        <Txt v="mono" style={st.time}>
          {when}
        </Txt>
        {/* Done = soft tint with readable ink; opacity made the icon unreadable on dark. */}
        <IconBubble icon={task.icon} color={task.color} filled={!done} size={34} />
        <View style={{ flex: 1 }}>
          <Txt v="label" numberOfLines={1} style={done && st.done}>
            {task.title}
          </Txt>
          {(task.duration > 0 || task.repeat === 'daily') && (
            <View style={st.meta}>
              {task.duration > 0 && <Txt v="caption">{fmtDur(task.duration)}</Txt>}
              {task.repeat === 'daily' && <Icon name="repeat" size={12} color={t.sub} />}
            </View>
          )}
        </View>
      </Press>
      <CheckCircle done={done} color={task.color} size={26} label={task.title} onPress={() => onToggle(task, date)} />
    </View>
  );
}

function DayTotals({ items, date }: { items: Task[]; date: string }) {
  const done = items.filter((x) => isDone(x, date)).length;
  const estimate = durationSummary(items);
  if (!items.length) return <Txt v="caption">Trống</Txt>;
  return (
    <Txt v="caption">
      {done}/{items.length} xong{estimate ? ` · ${estimate}` : ''}
    </Txt>
  );
}

// ---------- week ----------

/** The seven days of the week starting `monday`, each with its tasks. */
export function WeekView({ monday, tasks, onOpen, onToggle, onDay }: { monday: string; tasks: Task[] } & Handlers) {
  const t = useTheme();
  const st = useSt();
  const today = todayKey();
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((key) => ({ key, items: agendaOn(tasks, key) })),
    [monday, tasks],
  );
  const total = days.reduce((n, d) => n + d.items.length, 0);
  const done = days.reduce((n, d) => n + d.items.filter((x) => isDone(x, d.key)).length, 0);
  const estimate = durationSummary(days.flatMap((d) => d.items));
  // Bars share one scale so the busiest day reads at a glance.
  const peak = Math.max(60, ...days.map((d) => d.items.reduce((m, x) => m + x.duration, 0)));

  return (
    <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
      <View style={st.summary}>
        <Txt v="sub">
          {done}/{total} việc xong
        </Txt>
        {!!estimate && <Txt v="sub">{estimate}</Txt>}
      </View>

      <View style={st.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {days.map((d, i) => {
          const min = d.items.reduce((m, x) => m + x.duration, 0);
          // Counted by tasks, not minutes, so ticking a zero-length task still moves the bar.
          const doneShare = d.items.length ? d.items.filter((x) => isDone(x, d.key)).length / d.items.length : 0;
          const isToday = d.key === today;
          return (
            <Press key={d.key} style={st.barCol} onPress={() => onDay(d.key)}>
              <View style={st.barTrack}>
                {/* Planned load in a faint tone; the part already done fills it with the accent from the bottom. */}
                {d.items.length > 0 && (
                  <View style={[st.barFill, { height: `${Math.max(8, (Math.max(min, 1) / peak) * 100)}%`, backgroundColor: t.faint }]}>
                    {doneShare > 0 && <View style={[st.barDone, { height: `${doneShare * 100}%`, backgroundColor: isToday ? t.accentStrong : t.accent }]} />}
                  </View>
                )}
              </View>
              <Text style={[st.barLabel, isToday && { color: t.text, fontFamily: F.bold }]}>{WEEKDAYS_SHORT[i]}</Text>
            </Press>
          );
        })}
      </View>

      {days.map((d) => {
        const date = parseKey(d.key);
        const isToday = d.key === today;
        return (
          <View key={d.key} style={st.day}>
            <Press
              style={st.dayHead}
              onPress={() => onDay(d.key)}
              accessibilityRole="button"
              accessibilityLabel={`${WEEKDAYS_LONG[weekdayIndex(d.key)]} ngày ${date.getDate()}, ${d.items.length} việc. Mở dòng thời gian`}>
              <View style={[st.num, isToday && st.numToday]}>
                {isToday && <Selection color={t.accent} radius={R.full} />}
                <Text style={[st.numText, isToday && { color: t.onAccent }]}>{date.getDate()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Txt v="title">
                  {WEEKDAYS_LONG[weekdayIndex(d.key)]}
                  {isToday ? ', hôm nay' : ''}
                </Txt>
                <DayTotals items={d.items} date={d.key} />
              </View>
              <Icon name="chevronRight" size={18} color={t.sub} />
            </Press>
            {d.items.length > 0 && (
              <View style={st.list}>
                {d.items.map((x, i) => (
                  <AgendaRow key={x.id} task={x} date={d.key} first={i === 0} onOpen={onOpen} onToggle={onToggle} />
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

// ---------- month ----------

/** Month grid with each day's task colors; the picked day's tasks list underneath. */
export function MonthView({ selected, onSelect, tasks, onOpen, onToggle, onDay, birthday }: { selected: string; onSelect: (key: string) => void; tasks: Task[]; birthday?: string } & Handlers) {
  const t = useTheme();
  const st = useSt();
  const today = todayKey();
  const sel = parseKey(selected);
  const year = sel.getFullYear();
  const month = sel.getMonth();

  const { cells, byDay } = useMemo(() => {
    const lead = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    const keys = Array.from({ length: count }, (_, i) => dateKey(new Date(year, month, i + 1)));
    const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...keys];
    // Always six weeks, so the list below never jumps up and down between months.
    while (cells.length < 42) cells.push(null);
    return { cells, byDay: new Map(keys.map((k) => [k, agendaOn(tasks, k)])) };
  }, [year, month, tasks]);

  const all = [...byDay.entries()];
  const total = all.reduce((n, [, xs]) => n + xs.length, 0);
  const done = all.reduce((n, [k, xs]) => n + xs.filter((x) => isDone(x, k)).length, 0);
  const busy = all.filter(([, xs]) => xs.length > 0).length;
  const items = byDay.get(selected) ?? [];

  return (
    <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
      <View style={st.summary}>
        <Txt v="sub">
          {done}/{total} việc xong
        </Txt>
        <Txt v="sub">
          <Txt v="mono" color={t.text}>
            {busy}
          </Txt>{' '}
          ngày có việc
        </Txt>
      </View>

      <View style={st.grid}>
        <View style={st.gridRow}>
          {WEEKDAYS_SHORT.map((d) => (
            <Text key={d} style={st.dow}>
              {d}
            </Text>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <View key={r} style={st.gridRow}>
            {cells.slice(r * 7, r * 7 + 7).map((k, i) => {
              if (!k) return <View key={`e${i}`} style={st.cell} />;
              const xs = byDay.get(k) ?? [];
              const isSel = k === selected;
              const isToday = k === today;
              const allDone = xs.length > 0 && xs.every((x) => isDone(x, k));
              const isBirthday = !!birthday && k.slice(5) === birthday;
              return (
                <Press
                  key={k}
                  style={st.cell}
                  onPress={() => (isSel ? onDay(k) : onSelect(k))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityHint={isSel ? 'Mở dòng thời gian của ngày này' : undefined}
                  accessibilityLabel={`Ngày ${parseKey(k).getDate()}${isToday ? ', hôm nay' : ''}, ${xs.length} việc${allDone ? ', đã xong hết' : ''}${isBirthday ? ', sinh nhật của bạn' : ''}`}>
                  <View style={[st.cellDay, isToday && !isSel && st.numToday, isBirthday && !isSel && { backgroundColor: t.accentSoft }]}>
                    {isSel && <Selection color={t.accent} radius={R.full} />}
                    {isBirthday && <Text style={st.cake} accessible={false}>🎂</Text>}
                    <Text style={[st.cellText, isSel && { color: t.onAccent }]}>{parseKey(k).getDate()}</Text>
                  </View>
                  <View style={st.dots}>
                    {allDone ? (
                      <Icon name="check" size={10} color={t.sub} />
                    ) : (
                      xs.slice(0, 3).map((x) => <View key={x.id} style={[st.dot, { backgroundColor: x.color }]} />)
                    )}
                  </View>
                </Press>
              );
            })}
          </View>
        ))}
      </View>

      <View style={[st.dayHead, st.pickedHead]}>
        <View style={{ flex: 1 }}>
          <Txt v="h2">{fmtDateLong(selected)}</Txt>
          <DayTotals items={items} date={selected} />
        </View>
        <Press onPress={() => onDay(selected)} style={st.openBtn} accessibilityRole="button" accessibilityLabel="Mở dòng thời gian của ngày này">
          <Txt v="label">Dòng thời gian</Txt>
          <Icon name="chevronRight" size={16} color={t.text} />
        </Press>
      </View>
      {items.length > 0 ? (
        <View style={[st.list, { marginLeft: 0 }]}>
          {items.map((x, i) => (
            <AgendaRow key={x.id} task={x} date={selected} first={i === 0} onOpen={onOpen} onToggle={onToggle} />
          ))}
        </View>
      ) : (
        <Txt v="sub" style={st.empty}>
          Chưa có việc nào trong ngày này.
        </Txt>
      )}
    </ScrollView>
  );
}

const useSt = makeStyles((t) => ({
  scroll: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 100 }, // room for the Nếp AI bubble
  summary: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },

  bars: { flexDirection: 'row', gap: 6, marginTop: 14, marginBottom: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { width: '100%', height: 44, borderRadius: 8, backgroundColor: t.chip, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  barDone: { width: '100%', borderRadius: 8 },
  barLabel: { fontFamily: F.medium, fontSize: 12, color: t.sub },

  day: { marginTop: 14 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  pickedHead: { marginTop: 20 },
  num: { width: 40, height: 40, borderRadius: R.full, alignItems: 'center', justifyContent: 'center', backgroundColor: t.chip },
  numToday: { borderWidth: 1.5, borderColor: t.text },
  numText: { fontFamily: F.bold, fontSize: 16, color: t.text, fontVariant: ['tabular-nums'] },

  list: { marginTop: 6, marginLeft: 52, backgroundColor: t.bg, borderRadius: R.control + 4, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rowLine: { borderTopWidth: 1, borderTopColor: t.line },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  time: { width: 42 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  done: { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub },
  openBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 40, paddingHorizontal: 14, borderRadius: R.full, backgroundColor: t.chip },
  empty: { marginTop: 8 },

  grid: { marginTop: 14 },
  gridRow: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', color: t.sub, fontFamily: F.semibold, fontSize: 12, marginBottom: 6 },
  cell: { flex: 1, alignItems: 'center', height: 56, paddingTop: 2 },
  cellDay: { width: 38, height: 38, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  cake: { position: 'absolute', top: -10, right: -8, fontSize: 16 },
  cellText: { fontFamily: F.semibold, fontSize: 16, color: t.text, fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 10, marginTop: 3 },
  dot: { width: 5, height: 5, borderRadius: 3 },
}));
