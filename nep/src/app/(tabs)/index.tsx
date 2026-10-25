import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTaskActions } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TaskSheet } from '@/components/TaskSheet';
import { Timeline } from '@/components/Timeline';
import { Press, Sheet, Txt } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { isDone, tasksOn, useStore } from '@/store';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, fmtDur, parseKey, todayKey, weekdayIndex } from '@/lib/time';

export default function TimelineScreen() {
  // viewDate is shared with the tab bar so its centre "+" adds to the day being viewed.
  const { tasks, settings, viewDate: date, setViewDate: setDate } = useStore();
  const { toggleDone, remove, move } = useTaskActions();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [openId, setOpenId] = useState<string | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [, tick] = useState(0);

  // Re-render every 30 s so the now-line and gap countdown stay live.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);


  const day = useMemo(() => tasksOn(tasks, date), [tasks, date]);
  const dated = useMemo(() => new Set(tasks.filter((x) => x.date && x.repeat === 'none').map((x) => x.date!)), [tasks]);
  const open = tasks.find((x) => x.id === openId) ?? null;
  const d = parseKey(date);
  const isToday = date === todayKey();
  const done = day.filter((x) => isDone(x, date)).length;
  const planned = day.reduce((n, x) => n + x.duration, 0);

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <View style={st.header}>
        <View style={{ flex: 1 }}>
          <Txt v="sub">
            {WEEKDAYS_LONG[weekdayIndex(date)]}
            {isToday ? ', hôm nay' : ''}
          </Txt>
          <Txt v="display" accessibilityRole="header">
            {d.getDate()} tháng {d.getMonth() + 1}
          </Txt>
        </View>
        {!isToday && (
          <Press onPress={() => setDate(todayKey())} style={st.chipBtn} accessibilityRole="button" accessibilityLabel="Về hôm nay">
            <Txt v="label">Hôm nay</Txt>
          </Press>
        )}
        <Press onPress={() => setCalendar(true)} style={st.iconBtn} accessibilityRole="button" accessibilityLabel="Chọn ngày trên lịch">
          <Icon name="calendar" size={22} color={t.text} />
        </Press>
      </View>

      <WeekStrip selected={date} onSelect={setDate} tasks={tasks} showDots={settings.layout === 'full'} />

      <View style={st.sheet}>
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
            onOpen={(x) => setOpenId(x.id)}
            onToggle={(x) => toggleDone(x, date)}
            onDelete={remove}
            onMove={move}
            onFocus={(x) => router.push({ pathname: '/focus', params: { id: x.id, date } })}
          />
        </ScrollView>
      </View>

      <TaskSheet task={open} date={date} onClose={() => setOpenId(null)} />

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
