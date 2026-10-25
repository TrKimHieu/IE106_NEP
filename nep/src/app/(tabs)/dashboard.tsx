import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { useTaskActions } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { ProgressRing } from '@/components/ProgressRing';
import { TaskSheet } from '@/components/TaskSheet';
import { CheckCircle, Press, Txt } from '@/components/ui';
import { WeekChart } from '@/components/WeekChart';
import { inboxTasks, isDone, streak, tasksOn, useStore } from '@/store';
import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import { R, makeStyles, mix, taskInk, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, fmtDate, fmtDur, fmtRange, fmtTime, nowMinutes, todayKey, weekdayIndex } from '@/lib/time';

const enter = (i: number) => layoutAnim(FadeInDown.delay(i * 60).duration(TIMING.base.duration).easing(EASE_OUT));

export default function Dashboard() {
  const { tasks } = useStore();
  const { toggleDone } = useTaskActions();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [openId, setOpenId] = useState<{ id: string; date: string | null } | null>(null);
  const today = todayKey();
  const now = nowMinutes();

  const day = tasksOn(tasks, today);
  const done = day.filter((x) => isDone(x, today)).length;
  const planned = day.reduce((sum, x) => sum + x.duration, 0);
  const upcoming = day.filter((x) => !isDone(x, today) && (x.start ?? 0) + x.duration >= now).slice(0, 3);
  const next = upcoming[0];
  const inbox = inboxTasks(tasks);
  const days = streak(tasks);
  const ratio = day.length ? done / day.length : 0;

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        <View style={st.header}>
          <View style={{ flex: 1 }}>
            <Txt v="sub">
              {WEEKDAYS_LONG[weekdayIndex(today)]}, {fmtDate(today)}
            </Txt>
            <Txt v="h1" numberOfLines={2} accessibilityRole="header">
              Tổng quan
            </Txt>
          </View>
          <Press onPress={() => router.navigate('/profile')} accessibilityRole="button" accessibilityLabel="Mở hồ sơ">
            <Avatar size={48} />
          </Press>
        </View>

        {/* Today at a glance, with the next task in the same group (one chunk instead of two). */}
        <Animated.View entering={enter(0)} style={st.hero}>
          <View style={st.heroTop}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="label" color={t.onAccent}>
                Hôm nay
              </Txt>
              <Txt v="number" color={t.onAccent} style={{ fontSize: 44, lineHeight: 50 }}>
                {done}/{day.length}
              </Txt>
              <Txt v="sub" color={t.onAccent}>
                việc đã xong
              </Txt>
            </View>
            <ProgressRing value={ratio} size={96} stroke={10} color={t.onAccent} track={mix(t.onAccent, t.accent, 0.16)}>
              <Txt v="label" color={t.onAccent}>
                {Math.round(ratio * 100)}%
              </Txt>
            </ProgressRing>
          </View>
          {next && (
            <Press
              style={[st.heroNext, { borderTopColor: mix(t.onAccent, t.accent, 0.15) }]}
              onPress={() => setOpenId({ id: next.id, date: today })}
              accessibilityRole="button"
              accessibilityLabel={`Việc tiếp theo: ${next.title}, ${fmtTime(next.start ?? 0)}`}>
              <Icon name={next.icon} size={20} color={t.onAccent} />
              <View style={{ flex: 1 }}>
                <Txt v="caption" color={t.onAccent}>
                  Tiếp theo, {fmtTime(next.start ?? 0)}
                </Txt>
                <Txt v="title" color={t.onAccent} numberOfLines={1}>
                  {next.title}
                </Txt>
              </View>
              <Icon name="chevronRight" size={18} color={t.onAccent} />
            </Press>
          )}
        </Animated.View>

        <Animated.View entering={enter(2)} style={st.statsRow}>
          <View style={st.stat}>
            <Icon name="clock" size={18} color={t.sub} />
            <Txt v="number" style={st.statNum}>
              {fmtDur(planned)}
            </Txt>
            <Txt v="caption">đã lên lịch</Txt>
          </View>
          <View style={st.statDivider} />
          <View style={st.stat}>
            <Icon name="flame" size={18} color={t.sub} />
            <Txt v="number" style={st.statNum}>
              {days}
            </Txt>
            <Txt v="caption">ngày liên tục</Txt>
          </View>
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <WeekChart tasks={tasks} />
        </Animated.View>

        {upcoming.length > 1 && (
          <>
            <View style={st.sectionHead}>
              <Txt v="h2">Còn lại hôm nay</Txt>
              <Press onPress={() => router.navigate('/')} hitSlop={10} accessibilityRole="link">
                <Txt v="label" color={t.accentText}>
                  Mở lịch
                </Txt>
              </Press>
            </View>
            {upcoming.slice(1).map((x) => (
              <View key={x.id} style={st.row}>
                <Press style={st.rowMain} onPress={() => setOpenId({ id: x.id, date: today })} accessibilityRole="button">
                  <Txt v="mono" style={{ width: 92 }}>
                    {x.duration ? fmtRange(x.start ?? 0, x.duration) : fmtTime(x.start ?? 0)}
                  </Txt>
                  <Txt v="title" style={{ flex: 1 }} numberOfLines={1}>
                    {x.title}
                  </Txt>
                </Press>
                <CheckCircle done={false} color={x.color} onPress={() => toggleDone(x, today)} size={26} label={x.title} />
              </View>
            ))}
          </>
        )}

        <View style={st.sectionHead}>
          <Txt v="h2">Inbox</Txt>
          <Press onPress={() => router.push({ pathname: '/task', params: { inbox: '1' } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Thêm vào Inbox">
            <Txt v="label" color={t.accentText}>
              Thêm
            </Txt>
          </Press>
        </View>
        {inbox.length === 0 ? (
          <Txt v="sub">Inbox trống.</Txt>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={172} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingRight: 20 }} style={{ marginHorizontal: -20, paddingLeft: 20 }}>
            {inbox.map((x) => (
              // The card's tap target sits behind its content as a sibling of the schedule button:
              // a button inside a button is invalid on web and confuses screen readers.
              <View key={x.id} style={[st.inboxCard, { backgroundColor: mix(x.color, t.surface, t.dark ? 0.18 : 0.12) }]}>
                <Press style={StyleSheet.absoluteFill} onPress={() => setOpenId({ id: x.id, date: null })} accessibilityRole="button" accessibilityLabel={x.title} />
                <View pointerEvents="none" style={{ flex: 1 }}>
                  <Icon name={x.icon} size={26} color={taskInk(x.color, t)} />
                  <Txt v="title" numberOfLines={2} style={{ marginTop: 'auto' }}>
                    {x.title}
                  </Txt>
                </View>
                <View style={st.inboxFoot} pointerEvents="box-none">
                  <Txt v="mono">{fmtDur(x.duration)}</Txt>
                  <Press
                    hitSlop={10}
                    style={st.schedule}
                    accessibilityRole="button"
                    accessibilityLabel={`Xếp lịch ${x.title}`}
                    onPress={() => router.push({ pathname: '/task', params: { id: x.id, schedule: '1' } })}>
                    <Icon name="calendarEdit" size={18} color={t.text} />
                  </Press>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </ScrollView>

      <TaskSheet task={tasks.find((x) => x.id === openId?.id) ?? null} date={openId?.date ?? null} onClose={() => setOpenId(null)} />
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { padding: 20, paddingBottom: 36, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4, marginBottom: 6 },
  hero: { backgroundColor: t.accent, borderRadius: R.card, padding: 20 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroNext: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, paddingTop: 14, minHeight: 48, borderTopWidth: 1 },
  statsRow: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: 6 },
  stat: { flex: 1, gap: 2, paddingHorizontal: 4 },
  statNum: { fontSize: 26, lineHeight: 30, marginTop: 4 },
  statDivider: { width: 1, backgroundColor: t.line, marginHorizontal: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  inboxCard: { width: 160, height: 150, borderRadius: R.card, padding: 16 },
  inboxFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  schedule: { width: 34, height: 34, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
}));
