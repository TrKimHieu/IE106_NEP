import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthView, WeekView } from '@/components/Agenda';
import { useTaskActions } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TaskSheet } from '@/components/TaskSheet';
import { Timeline } from '@/components/Timeline';
import { Press, Selection, Sheet, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { isDone, tasksOn, useStore } from '@/store';
import type { Task } from '@/store/types';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, addDays, addMonths, fmtDur, fmtWeekRange, parseKey, todayKey, weekStart, weekdayIndex } from '@/lib/time';

type Mode = 'day' | 'week' | 'month';
const MODES: { key: Mode; label: string }[] = [
  { key: 'day', label: 'Ngày' },
  { key: 'week', label: 'Tuần' },
  { key: 'month', label: 'Tháng' },
];

export default function TimelineScreen() {
  // viewDate is shared with the tab bar so its centre "+" adds to the day being viewed.
  const { tasks, settings, viewDate: date, setViewDate: setDate } = useStore();
  const { toggleDone, remove, move } = useTaskActions();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [mode, setMode] = useState<Mode>('day');
  // Week and month list tasks from other days, so the sheet keeps the row's own date.
  const [open, setOpen] = useState<{ id: string; date: string } | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [, tick] = useState(0);

  // Re-render every 30 s so the now-line and gap countdown stay live.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);


  const day = useMemo(() => tasksOn(tasks, date), [tasks, date]);
  const dated = useMemo(() => new Set(tasks.filter((x) => x.date && x.repeat === 'none').map((x) => x.date!)), [tasks]);
  const openTask = tasks.find((x) => x.id === open?.id) ?? null;
  const d = parseKey(date);
  const today = todayKey();
  const isToday = date === today;
  const done = day.filter((x) => isDone(x, date)).length;
  const planned = day.reduce((n, x) => n + x.duration, 0);

  const monday = weekStart(date);
  const thisMonday = weekStart(today);
  // "Hôm nay" appears only while today is off screen.
  const showsToday = mode === 'day' ? isToday : mode === 'week' ? monday === thisMonday : date.slice(0, 7) === today.slice(0, 7);
  const weeksAway = Math.round((parseKey(monday).getTime() - parseKey(thisMonday).getTime()) / (7 * 864e5));
  const kicker =
    mode === 'day'
      ? `${WEEKDAYS_LONG[weekdayIndex(date)]}${isToday ? ', hôm nay' : ''}`
      : mode === 'week'
        ? weeksAway === 0
          ? 'Tuần này'
          : weeksAway === -1
            ? 'Tuần trước'
            : weeksAway === 1
              ? 'Tuần sau'
              : `Tháng ${parseKey(monday).getMonth() + 1}, ${parseKey(monday).getFullYear()}`
        : `${d.getFullYear()}${showsToday ? ', tháng này' : ''}`;
  const title = mode === 'day' ? `${d.getDate()} tháng ${d.getMonth() + 1}` : mode === 'week' ? fmtWeekRange(monday) : `Tháng ${d.getMonth() + 1}`;

  const shift = (n: number) => setDate(mode === 'week' ? addDays(date, n * 7) : addMonths(date, n));
  const openOn = (x: Task, k: string) => setOpen({ id: x.id, date: k });
  const showDay = (k: string) => {
    setDate(k);
    setMode('day');
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <View style={st.header}>
        <View style={{ flex: 1 }}>
          <Txt v="sub">{kicker}</Txt>
          <Txt v="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
            {title}
          </Txt>
        </View>
        {!showsToday && (
          <Press onPress={() => setDate(today)} style={st.chipBtn} accessibilityRole="button" accessibilityLabel="Về hôm nay">
            <Txt v="label">Hôm nay</Txt>
          </Press>
        )}
        {mode === 'day' && (
          <Press onPress={() => setCalendar(true)} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Chọn ngày trên lịch">
            <Icon name="calendar" size={22} color={t.text} />
          </Press>
        )}
      </View>

      <View style={st.modeRow}>
        <View style={st.segment} accessibilityRole="tablist">
          {MODES.map((m) => {
            const sel = m.key === mode;
            return (
              <Press
                key={m.key}
                onPress={() => setMode(m.key)}
                style={st.segItem}
                accessibilityRole="tab"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={`Xem theo ${m.label.toLowerCase()}`}>
                {sel && <Selection color={t.accent} radius={R.full} />}
                <Text style={[st.segText, sel && { color: t.onAccent }]}>{m.label}</Text>
              </Press>
            );
          })}
        </View>
        {mode !== 'day' && (
          <>
            <Press onPress={() => shift(-1)} style={st.iconBtn} accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần trước' : 'Tháng trước'}>
              <Icon name="chevronLeft" size={20} color={t.text} />
            </Press>
            <Press onPress={() => shift(1)} style={st.iconBtn} accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần sau' : 'Tháng sau'}>
              <Icon name="chevronRight" size={20} color={t.text} />
            </Press>
          </>
        )}
      </View>

      {mode === 'day' && <WeekStrip selected={date} onSelect={setDate} tasks={tasks} showDots={settings.layout === 'full'} />}

      <View style={st.sheet}>
        {mode === 'week' && <WeekView monday={monday} tasks={tasks} onOpen={openOn} onToggle={toggleDone} onDay={showDay} />}
        {mode === 'month' && (
          <MonthView selected={date} onSelect={setDate} tasks={tasks} onOpen={openOn} onToggle={toggleDone} onDay={showDay} />
        )}
        {mode === 'day' && (
          <>
            {day.length > 0 && (
              <View style={st.summary}>
                <Txt v="sub">
                  {done}/{day.length} việc xong
                </Txt>
                <Txt v="sub">
                  <Txt v="mono" color={t.text}>
                    {fmtDur(planned)}
                  </Txt>{' '}
                  đã lên lịch
                </Txt>
              </View>
            )}
            <ScrollView contentContainerStyle={{ paddingHorizontal: 6 }} showsVerticalScrollIndicator={false}>
              <Timeline
                date={date}
                tasks={day}
                layout={settings.layout}
                onOpen={(x) => openOn(x, date)}
                onToggle={(x) => toggleDone(x, date)}
                onDelete={remove}
                onMove={move}
                onFocus={(x) => router.push({ pathname: '/focus', params: { id: x.id, date } })}
              />
            </ScrollView>
          </>
        )}
      </View>

      <TaskSheet task={openTask} date={open?.date ?? date} onClose={() => setOpen(null)} />

      <Sheet visible={calendar} onClose={() => setCalendar(false)}>
        <MonthCalendar
          value={date}
          dots={dated}
          onPick={(k) => {
            setDate(k);
            setCalendar(false);
          }}
        />
      </Sheet>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: R.full,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBtn: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: R.full,
    backgroundColor: t.surface,
    justifyContent: 'center',
  },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingBottom: 12 },
  segment: { flex: 1, flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.full, padding: 4 },
  segItem: { flex: 1, height: 40, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
  sheet: {
    flex: 1,
    marginTop: 12,
    backgroundColor: t.surface,
    borderTopLeftRadius: R.card + 6,
    borderTopRightRadius: R.card + 6,
    overflow: 'hidden',
  },
  summary: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 16 },
}));
