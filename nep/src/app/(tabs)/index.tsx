import { useFocusTimer } from '@/components/FocusTimer';
import { Spotlight } from '@/components/tour/Spotlight';
import { useTour, useTourTarget } from '@/components/tour/session';
import { STEPS } from '@/components/tour/steps';
import type { TourTargetId } from '@/components/tour/steps';
import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  clamp,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { MonthView, WeekView } from '@/components/Agenda';
import { DayBacklog } from '@/components/DayBacklog';
import { useTaskActions } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TaskSheet } from '@/components/TaskSheet';
import { Timeline } from '@/components/Timeline';
import { Press, Sheet, Txt } from '@/components/ui';
import { WeekStrip, weekStripHeight } from '@/components/WeekStrip';
import { countedOn, isDone, tasksOn, unscheduledOn, useStore } from '@/store';
import type { Task } from '@/store/types';
import { useViewport } from '@/lib/responsive';
import { EASE_OUT, SWITCH_DELAY, TIMING, haptic, layoutAnim } from '@/lib/motion';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, addDays, addMonths, durationSummary, fmtWeekRange, parseKey, todayKey, weekStart, weekdayIndex } from '@/lib/time';

type Mode = 'day' | 'week' | 'month';
/** Comfortable width for the day/week/month switch; it may shrink on narrow phones. */
const SEG_DAY = 264;
const MODES: { key: Mode; label: string }[] = [
  { key: 'day', label: 'Ngày' },
  { key: 'week', label: 'Tuần' },
  { key: 'month', label: 'Tháng' },
];

/**
 * One slot of the day/week/month switch.
 *
 * The grey wash under the finger is the acknowledgement; the pill only glides
 * to this slot on release. A Pressable whose finger slides away cancels, so
 * the wash simply fades and nothing changes.
 *
 * The label colour follows the pill's own shared value instead of snapping with
 * `selected`: otherwise the incoming label would sit in white-on-white until the
 * pill reached it.
 */
function ModeTab({
  label,
  index,
  progress,
  selected,
  compact,
  onPress, tourTarget,
}: {
  label: string;
  index: number;
  progress: SharedValue<number>;
  selected: boolean;
  compact: boolean;
  tourTarget: TourTargetId; onPress: () => void;
}) {
  const t = useTheme();
  const st = useSt();
  const down = useSharedValue(0);
  const wash = useAnimatedStyle(() => ({ opacity: down.value * 0.6 }));
  const ink = useAnimatedStyle(() => ({
    color: interpolateColor(clamp(1 - Math.abs(progress.value - index), 0, 1), [0, 1], [t.text, t.onAccent]),
  }));
  return (
    <Press pressEffect={false} tourTarget={tourTarget}
      onPress={onPress}
      onPressIn={() => {
        down.value = withTiming(1, { duration: 100 });
      }}
      onPressOut={() => {
        down.value = withTiming(0, { duration: 220, easing: EASE_OUT });
      }}
      style={[st.segItem, compact && st.segItemCompact]}
      accessibilityRole="tab"
      aria-selected={selected}
      accessibilityState={{ selected }}
      accessibilityLabel={`Xem theo ${label.toLowerCase()}`}>
      {!selected && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: t.faint, borderRadius: R.full }, wash]}
        />
      )}
      <Animated.Text style={[st.segText, compact && st.segTextCompact, ink]}>{label}</Animated.Text>
    </Press>
  );
}

function ScheduleCalendarIcon({ size, color, day }: { size: number; color: string; day?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M7 2v4m10-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
      {day === undefined ? (
        [13, 18].flatMap(y =>
          [7, 12, 17].map(x => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1} fill={color} />),
        )
      ) : (
        <SvgText x={12} y={19} fill={color} fontSize={10} fontWeight="700" textAnchor="middle">
          {String(day)}
        </SvgText>
      )}
    </Svg>
  );
}

export default function TimelineScreen() {
  const tour = useTour();
  const target = tour?.run && STEPS[tour.run.index].target[0];
  const calendarPicker = useTourTarget('calendar.pickDate');

  // viewDate is shared with the tab bar so its centre "+" adds to the day being viewed.
  const { tasks, settings, viewDate: date, setViewDate: setDate } = useStore();
  const { toggleDone, remove, move } = useTaskActions();
  const focus = useFocusTimer();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [mode, setMode] = useState<Mode>('day');
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  // A new tab press (fresh `reset` param) puts the screen back on today's day view.
  // An effect, not a render-time update: the date lives in the store provider, which must not change mid-render.
  useEffect(() => {
    if (!reset) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode('day');
    setDate(todayKey());
  }, [reset, setDate]);
  // +1 heading forward (day → week → month), -1 going back; decides which way
  // the content slides so the motion matches the direction of the switch.
  const [dir, setDir] = useState(1);
  const modeIndex = MODES.findIndex((m) => m.key === mode);
  const go = (m: Mode) => {
    if (m === mode) return;
    setDir(MODES.findIndex((x) => x.key === m) > modeIndex ? 1 : -1);
    setMode(m);
    haptic.tick();
  };
  // Week and month list tasks from other days, so the sheet keeps the row's own date.
  const [open, setOpen] = useState<{ id: string; date: string } | null>(null);
  const [calendar, setCalendar] = useState(false);
  const dayScroll = useRef<ScrollViewInstance>(null);
  const timelineY = useRef(0);
  const scrolledFor = useRef('');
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
  const untimed = useMemo(() => unscheduledOn(tasks, date), [tasks, date]);
  const counted = countedOn(tasks, date);
  const done = counted.filter((x) => isDone(x, date)).length;
  const estimate = durationSummary(counted);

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

  // Functional update: quick repeated taps each step from the latest date, never a stale one.
  const shift = (n: number) => {
    setDir(n);
    haptic.tick();
    setDate((cur) => (mode === 'week' ? addDays(cur, n * 7) : addMonths(cur, n)));
  };
  // Week/month page by swiping the content sideways; vertical drags still scroll the list.
  const swipe = usePanGesture({
    enabled: mode !== 'day' && !tour?.run,
    activeOffsetX: [-20, 20],
    failOffsetY: [-15, 15],
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > 60) scheduleOnRN(shift, e.translationX < 0 ? 1 : -1);
    },
  });
  // Which period is on screen: the key that makes the content slide in on a change.
  const periodKey = mode === 'week' ? monday : mode === 'month' ? date.slice(0, 7) : date;
  const pickDay = (k: string) => { if (k !== date) setDir(k > date ? 1 : -1); setDate(k); };
  const openOn = (x: Task, k: string) => setOpen({ id: x.id, date: k });
  const showDay = (k: string) => {
    setDate(k);
    go('day');
  };

  const vp = useViewport(true);
  // Short screens (landscape) shrink the chrome so the timeline keeps real height.
  const compact = vp.short;

  // Reduce Motion keeps the change but drops the travel, so nothing slides.
  const reduce = useReducedMotion();
  const dur = reduce ? 0 : TIMING.screen.duration;
  // The switch fills what the row leaves; the pill's width follows its measured size.
  const [segW, setSegW] = useState(SEG_DAY);

  // The selected-slot pill glides between slots ((width - 8) / 3 for the three equal slots).
  const tab = useSharedValue(modeIndex);
  useEffect(() => {
    tab.value = withTiming(modeIndex, { duration: dur, easing: EASE_OUT });
  }, [modeIndex, dur, tab]);
  const pillStyle = useAnimatedStyle(() => {
    const w = (segW - 8) / 3;
    return { width: w, transform: [{ translateX: tab.value * w }] };
  });

  // Leaving day mode collapses the week strip while it slides out to the left,
  // which hands its height to the week/month view; returning plays it backwards.
  const stripH = weekStripHeight(compact, settings.layout === 'full');
  const strip = useSharedValue(mode === 'day' ? 1 : 0);
  useEffect(() => {
    strip.value = withTiming(mode === 'day' ? 1 : 0, { duration: dur, easing: EASE_OUT });
  }, [mode, dur, strip]);
  const stripStyle = useAnimatedStyle(() => ({
    height: stripH * strip.value,
    opacity: Math.min(1, strip.value * 1.8),
    transform: [{ translateX: (strip.value - 1) * 32 }],
  }));

  // The new view arrives one beat after the switch starts moving, from the side
  // the switch moved towards: one gesture instead of two separate changes.
  const enter = reduce
    ? FadeIn.duration(160)
    : (dir > 0 ? FadeInRight : FadeInLeft).duration(TIMING.screen.duration).delay(SWITCH_DELAY).easing(EASE_OUT);

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      {/* No date title: the switch takes the top row, with the month calendar and "Hôm nay" beside it. */}
      <View style={[st.header, compact && st.headerCompact]}>
        <View style={st.segment} accessibilityRole="tablist" onLayout={(e) => setSegW(e.nativeEvent.layout.width)}>
          <Animated.View style={[st.pill, { backgroundColor: t.accent }, pillStyle]} />
          {MODES.map((m, i) => (
            <ModeTab key={m.key} tourTarget={`calendar.${m.key}`} label={m.label} index={i} progress={tab} selected={m.key === mode} compact={compact} onPress={() => go(m.key)} />
          ))}
        </View>
        {/* One button, two jobs. Away from today it shows today's date and jumps back;
            on today it is the month calendar. Month mode is already a calendar, so it only
            appears there to come back to this month. */}
        {(!showsToday || mode !== 'month') && (
          <Press
            tourTarget={showsToday ? 'calendar.openPicker' : target === 'calendar.returnFromPicker' ? 'calendar.returnFromPicker' : 'calendar.today'}
            onPress={() => (showsToday ? setCalendar(true) : (setDir(date < today ? 1 : -1), setDate(today)))}
            style={[st.iconBtn, compact && st.iconBtnCompact, !showsToday && { backgroundColor: t.accent }]}
            accessibilityRole="button"
            accessibilityLabel={showsToday ? `Đang xem ${title}. Mở lịch tháng` : 'Về hôm nay'}>
            <ScheduleCalendarIcon
              size={compact ? 20 : 22}
              color={showsToday ? t.text : t.onAccent}
              day={showsToday ? undefined : parseKey(today).getDate()}
            />
          </Press>
        )}
        <Press tourTarget="calendar.search" onPress={() => router.push('/search')} style={[st.iconBtn, compact && st.iconBtnCompact]} accessibilityRole="button" accessibilityLabel="Tìm kiếm việc">
          <Icon name="search" size={compact ? 20 : 22} color={t.text} />
        </Press>
      </View>

      {/* Week/month name their range here (the title row is gone); swipe the content to page. */}
      {mode !== 'day' && (
        <View style={st.period}>
          <Press onPress={() => shift(-1)} style={st.periodBtn} accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần trước' : 'Tháng trước'}>
            <Icon name="chevronLeft" size={18} color={t.sub} />
          </Press>
          <Txt v="label">{title}</Txt>
          <Txt v="sub">· {kicker}</Txt>
          <Press onPress={() => shift(1)} style={st.periodBtn} accessibilityRole="button" accessibilityLabel={mode === 'week' ? 'Tuần sau' : 'Tháng sau'}>
            <Icon name="chevronRight" size={18} color={t.sub} />
          </Press>
        </View>
      )}

      {/* Always mounted: leaving day mode collapses it to 0 rather than unmounting
          it, so the strip can slide out and the week view can take the space. */}
      <Animated.View
        style={[st.strip, stripStyle]}
        pointerEvents={mode === 'day' ? 'auto' : 'none'}
        accessibilityElementsHidden={mode !== 'day'}
        importantForAccessibility={mode === 'day' ? 'auto' : 'no-hide-descendants'}>
        <WeekStrip selected={date} onSelect={pickDay} tasks={tasks} showDots={settings.layout === 'full'} />
      </Animated.View>

      <View style={[st.sheet, compact && st.sheetCompact]}>
        {/* Keyed by mode: the old view leaves while the new one arrives a beat
            later from the side the switch moved towards, so a mode change reads
            as one morph instead of a hard cut. */}
        <GestureDetector gesture={swipe}>
        <Animated.View
          key={`${mode}:${periodKey}`}
          style={{ flex: 1 }}
          entering={layoutAnim(enter)}
          exiting={layoutAnim(FadeOut.duration(140))}>
          {mode === 'week' && <WeekView monday={monday} tasks={tasks} onOpen={openOn} onToggle={toggleDone} onDay={showDay} />}
          {mode === 'month' && (
            <MonthView selected={date} onSelect={setDate} tasks={tasks} birthday={settings.birthday} onOpen={openOn} onToggle={toggleDone} onDay={showDay} />
          )}
          {mode === 'day' && (
            <>
              <ScrollView ref={dayScroll} contentContainerStyle={{ paddingHorizontal: 6 }} showsVerticalScrollIndicator={false}>
                {counted.length > 0 && (
                  // Scrolls away with the day instead of sitting on top of it.
                  <View style={[st.summary, compact && st.summaryCompact]}>
                    <Txt v="sub">
                      {done}/{counted.length} việc xong
                    </Txt>
                    {!!estimate && <Txt v="sub">{estimate}</Txt>}
                  </View>
                )}
                <DayBacklog tasks={untimed} date={date} onOpen={(x) => openOn(x, date)} onToggle={(x) => toggleDone(x, date)}
                  onSchedule={(x) => router.push({ pathname: '/task', params: { id: x.id, date, schedule: '1' } })} />
                {(day.length > 0 || untimed.length === 0) && <View onLayout={(e) => { timelineY.current = e.nativeEvent.layout.y; }}><Timeline
                  date={date}
                  onNowY={(y) => {
                    // Once per opened day: bring the now-line into view, leaving earlier context above it.
                    if (tour?.run || scrolledFor.current === `${date}:${reset}`) return;
                    scrolledFor.current = `${date}:${reset}`;
                    setTimeout(() => dayScroll.current?.scrollTo({ y: Math.max(0, timelineY.current + y - 160), animated: true }), 50);
                  }}
                  tasks={day}
                  layout={settings.layout}
                  onOpen={(x) => openOn(x, date)}
                  onToggle={(x) => toggleDone(x, date)}
                  onDelete={remove}
                  onMove={move}
                  onFocus={(x) => focus.start(x, date)}
                /></View>}
              </ScrollView>
            </>
          )}
        </Animated.View>
        </GestureDetector>
      </View>

      <TaskSheet task={openTask} date={open?.date ?? date} onClose={() => setOpen(null)} />

      <Sheet visible={calendar}
        onClose={() => { setCalendar(false); if (target === 'calendar.pickDate') tour?.finish(); }}
        lockDismiss={target === 'calendar.pickDate'}
        overlay={<Spotlight surface="calendarPicker" onSkip={() => setCalendar(false)} />} scroll>
        <View ref={calendarPicker} collapsable={false}>
          <MonthCalendar
            value={date}
            week={mode === 'week'}
            dots={dated}
            tourPractice={target === 'calendar.pickDate'}
            excludeDate={target === 'calendar.pickDate' ? today : undefined}
            onPick={(k) => {
              pickDay(k);
              setCalendar(false);
              tour?.advance('calendar.pickDate');
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 },
  headerCompact: { paddingTop: 8, paddingBottom: 8, gap: 8 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: R.full,
    backgroundColor: t.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnCompact: { width: 40, height: 40 },
  segment: { flex: 1, maxWidth: SEG_DAY + 40, flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.full, padding: 4 },
  period: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  periodBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  // The selected slot, drawn behind the labels and animated as one piece so it
  // glides between slots. Absolute children sit against the padding box, so
  // `0` here already clears the switch's own `padding: 4`.
  pill: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: R.full },
  // Height is animated (see stripStyle); clipping lets the week capsules retreat
  // behind the edge instead of spilling over the week/month view.
  strip: { overflow: 'hidden' },
  segItem: { flex: 1, height: 40, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  segItemCompact: { height: 34 },
  segText: { fontFamily: F.semibold, fontSize: 15, color: t.text },
  segTextCompact: { fontSize: 14 },
  sheet: {
    flex: 1,
    marginTop: 12,
    backgroundColor: t.surface,
    borderTopLeftRadius: R.card + 6,
    borderTopRightRadius: R.card + 6,
    overflow: 'hidden',
  },
  sheetCompact: { marginTop: 8, borderTopLeftRadius: R.card, borderTopRightRadius: R.card },
  summary: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 16 },
  summaryCompact: { paddingTop: 8 },
}));
