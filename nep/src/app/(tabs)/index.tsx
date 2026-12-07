import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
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
import { INLINE_MODE_SWITCH_W, useViewport } from '@/lib/responsive';
import { EASE_OUT, SWITCH_DELAY, TIMING, haptic, layoutAnim } from '@/lib/motion';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { WEEKDAYS_LONG, addDays, addMonths, durationSummary, fmtWeekRange, parseKey, todayKey, weekStart, weekdayIndex } from '@/lib/time';

type Mode = 'day' | 'week' | 'month';
/** Width the day/week/month switch keeps in day mode; it grows to fill the row for week/month. */
const SEG_DAY = 264;
/** Width the switch keeps on a short-and-wide screen, where it sits in the title row. */
const SEG_INLINE = 216;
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
  onPress,
}: {
  label: string;
  index: number;
  progress: SharedValue<number>;
  selected: boolean;
  compact: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const st = useSt();
  const down = useSharedValue(0);
  const wash = useAnimatedStyle(() => ({ opacity: down.value * 0.6 }));
  const ink = useAnimatedStyle(() => ({
    color: interpolateColor(clamp(1 - Math.abs(progress.value - index), 0, 1), [0, 1], [t.text, t.onAccent]),
  }));
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        down.value = withTiming(1, { duration: 100 });
      }}
      onPressOut={() => {
        down.value = withTiming(0, { duration: 220, easing: EASE_OUT });
      }}
      style={[st.segItem, compact && st.segItemCompact]}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={`Xem theo ${label.toLowerCase()}`}>
      {!selected && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: t.faint, borderRadius: R.full }, wash]}
        />
      )}
      <Animated.Text style={[st.segText, compact && st.segTextCompact, ink]}>{label}</Animated.Text>
    </Pressable>
  );
}

export default function TimelineScreen() {
  // viewDate is shared with the tab bar so its centre "+" adds to the day being viewed.
  const { tasks, settings, viewDate: date, setViewDate: setDate } = useStore();
  const { toggleDone, remove, move } = useTaskActions();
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
  const shift = (n: number) => setDate((cur) => (mode === 'week' ? addDays(cur, n * 7) : addMonths(cur, n)));
  const openOn = (x: Task, k: string) => setOpen({ id: x.id, date: k });
  const showDay = (k: string) => {
    setDate(k);
    go('day');
  };

  const vp = useViewport(true);
  // Landscape phones are short but wide: drop the kicker, shrink the chrome and
  // keep the mode switch on the title row so the timeline keeps real height.
  const compact = vp.short;
  // A 568×320 landscape phone is short enough to need the inline switch too, so
  // this is driven by width rather than the tablet-ish `wide` breakpoint.
  const inlineModes = compact && vp.width >= INLINE_MODE_SWITCH_W;

  const arrowW = compact ? 96 : 112;
  // Day mode has nothing to page through, so the switch keeps its own width and
  // sits centred; week/month slide it left as the period arrows grow out of the
  // right edge, instead of the switch sitting off-centre behind two invisible
  // 48dp buttons that still held space.
  const [rowW, setRowW] = useState(0);
  const narrowW = Math.min(rowW > 0 ? rowW : SEG_DAY, SEG_DAY);
  const wideW = rowW > 0 ? rowW - arrowW : narrowW;
  // Reduce Motion keeps the change but drops the travel, so nothing slides.
  const reduce = useReducedMotion();
  const dur = reduce ? 0 : TIMING.screen.duration;

  const expand = useSharedValue(mode === 'day' ? 0 : 1);
  useEffect(() => {
    expand.value = withTiming(mode === 'day' ? 0 : 1, { duration: dur, easing: EASE_OUT });
  }, [mode, dur, expand]);
  const segStyle = useAnimatedStyle(() => ({ width: narrowW + (wideW - narrowW) * expand.value }));
  const arrowStyle = useAnimatedStyle(() => ({ width: arrowW * expand.value, opacity: expand.value }));

  // The selected-slot pill glides between slots on the same clock as the switch.
  // Its width comes from the switch's own formula ((width - 8) / 3 for the three
  // equal slots) so it stays aligned even while the switch is growing.
  const tab = useSharedValue(modeIndex);
  useEffect(() => {
    tab.value = withTiming(modeIndex, { duration: dur, easing: EASE_OUT });
  }, [modeIndex, dur, tab]);
  const pillStyle = useAnimatedStyle(() => {
    const segW = inlineModes ? SEG_INLINE : narrowW + (wideW - narrowW) * expand.value;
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

  // Day / Week / Month switch, plus the period arrows when not in day mode.
  // Rendered inside the title row on wide-short screens and in its own row otherwise.
  const modes = (
    <>
      <Animated.View style={[st.segment, inlineModes ? st.segmentInline : segStyle]} accessibilityRole="tablist">
        <Animated.View style={[st.pill, { backgroundColor: t.accent }, pillStyle]} />
        {MODES.map((m, i) => (
          <ModeTab
            key={m.key}
            label={m.label}
            index={i}
            progress={tab}
            selected={m.key === mode}
            compact={compact}
            onPress={() => go(m.key)}
          />
        ))}
      </Animated.View>
      <Animated.View
        style={[st.arrows, arrowStyle]}
        pointerEvents={mode === 'day' ? 'none' : 'auto'}
        accessibilityElementsHidden={mode === 'day'}
        importantForAccessibility={mode === 'day' ? 'no-hide-descendants' : 'auto'}>
        <Press
          onPress={() => shift(-1)}
          disabled={mode === 'day'}
          style={[st.iconBtn, compact && st.iconBtnCompact]}
          accessibilityRole="button"
          accessibilityLabel={mode === 'week' ? 'Tuần trước' : 'Tháng trước'}>
          <Icon name="chevronLeft" size={20} color={t.text} />
        </Press>
        <Press
          onPress={() => shift(1)}
          disabled={mode === 'day'}
          style={[st.iconBtn, compact && st.iconBtnCompact]}
          accessibilityRole="button"
          accessibilityLabel={mode === 'week' ? 'Tuần sau' : 'Tháng sau'}>
          <Icon name="chevronRight" size={20} color={t.text} />
        </Press>
      </Animated.View>
    </>
  );

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <View style={[st.header, compact && st.headerCompact]}>
        {/* The title is the date picker: a separate "dd/mm ▾" chip repeated the same date and crowded the row. */}
        <Press
          onPress={() => mode !== 'week' && setCalendar(true)}
          disabled={mode === 'week'}
          style={{ flex: 1 }}
          accessibilityRole={mode === 'week' ? 'header' : 'button'}
          accessibilityLabel={mode === 'week' ? title : `Đang xem ${title}. Chọn ngày khác`}>
          {!compact && <Txt v="sub">{kicker}</Txt>}
          <View style={st.titleRow}>
            {/* Fixed step down (not auto-shrink) when the "Hôm nay" chip also needs the row. */}
            <Txt v={compact || !showsToday ? 'h1' : 'display'} numberOfLines={1} style={{ flexShrink: 1 }}>
              {title}
            </Txt>
            {/* A calendar glyph says "tap for the month" better than a bare chevron. */}
            {mode !== 'week' && <Icon name="calendar" size={compact || !showsToday ? 20 : 24} color={t.sub} />}
          </View>
        </Press>
        {inlineModes && <View style={st.modesInline}>{modes}</View>}
        {!showsToday && (
          <Press onPress={() => setDate(today)} style={[st.chipBtn, compact && st.chipBtnCompact]} accessibilityRole="button" accessibilityLabel="Về hôm nay">
            <Txt v="label">Hôm nay</Txt>
          </Press>
        )}
        <Press onPress={() => router.push('/search')} style={[st.iconBtn, compact && st.iconBtnCompact]} accessibilityRole="button" accessibilityLabel="Tìm kiếm việc">
          <Icon name="search" size={compact ? 20 : 22} color={t.text} />
        </Press>
      </View>

      {!inlineModes && (
        <View
          style={[st.modeRow, compact && st.modeRowCompact]}
          onLayout={(e) => setRowW(e.nativeEvent.layout.width - 40)}>
          {modes}
        </View>
      )}

      {/* Always mounted: leaving day mode collapses it to 0 rather than unmounting
          it, so the strip can slide out and the week view can take the space. */}
      <Animated.View
        style={[st.strip, stripStyle]}
        pointerEvents={mode === 'day' ? 'auto' : 'none'}
        accessibilityElementsHidden={mode !== 'day'}
        importantForAccessibility={mode === 'day' ? 'auto' : 'no-hide-descendants'}>
        <WeekStrip selected={date} onSelect={setDate} tasks={tasks} showDots={settings.layout === 'full'} />
      </Animated.View>

      <View style={[st.sheet, compact && st.sheetCompact]}>
        {/* Keyed by mode: the old view leaves while the new one arrives a beat
            later from the side the switch moved towards, so a mode change reads
            as one morph instead of a hard cut. */}
        <Animated.View
          key={mode}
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
                {(day.length > 0 || untimed.length === 0) ? <View onLayout={(e) => { timelineY.current = e.nativeEvent.layout.y; }}><Timeline
                  date={date}
                  onNowY={(y) => {
                    // Once per opened day: bring the now-line into view, leaving earlier context above it.
                    if (scrolledFor.current === `${date}:${reset}`) return;
                    scrolledFor.current = `${date}:${reset}`;
                    setTimeout(() => dayScroll.current?.scrollTo({ y: Math.max(0, timelineY.current + y - 160), animated: true }), 50);
                  }}
                  tasks={day}
                  layout={settings.layout}
                  onOpen={(x) => openOn(x, date)}
                  onToggle={(x) => toggleDone(x, date)}
                  onDelete={remove}
                  onMove={move}
                  onFocus={(x) => router.push({ pathname: '/focus', params: { id: x.id, date } })}
                /></View> : <Txt v="sub" style={{ padding: 20 }}>Chọn “Đặt giờ” để đưa việc vào dòng thời gian.</Txt>}
              </ScrollView>
            </>
          )}
        </Animated.View>
      </View>

      <TaskSheet task={openTask} date={open?.date ?? date} onClose={() => setOpen(null)} />

      <Sheet visible={calendar} onClose={() => setCalendar(false)} scroll>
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipBtn: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: R.full,
    backgroundColor: t.surface,
    justifyContent: 'center',
  },
  chipBtnCompact: { height: 40, paddingHorizontal: 12 },
  modesInline: { flexDirection: 'row', alignItems: 'center' },
  modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  modeRowCompact: { paddingBottom: 8 },
  // Width is driven by the mode (see segStyle); `flex: 1` would override it.
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.full, padding: 4 },
  // Inside the title row the switch keeps a fixed width so the date keeps its space.
  segmentInline: { flex: 0, width: SEG_INLINE },
  // The selected slot, drawn behind the labels and animated as one piece so it
  // glides between slots. Absolute children sit against the padding box, so
  // `0` here already clears the switch's own `padding: 4`.
  pill: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: R.full },
  // Height is animated (see stripStyle); clipping lets the week capsules retreat
  // behind the edge instead of spilling over the week/month view.
  strip: { overflow: 'hidden' },
  // Grows from 0 to two 48dp buttons as the mode leaves day; clipped so the
  // buttons slide out from behind the switch instead of popping into place.
  arrows: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, overflow: 'hidden' },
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
