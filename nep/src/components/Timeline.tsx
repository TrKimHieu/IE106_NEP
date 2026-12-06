import { Fragment, useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { isDone } from '@/store';
import type { Layout, Task } from '@/store/types';
import { EASE_OUT, TIMING, haptic, layoutAnim } from '@/lib/motion';
import { F, R, makeStyles, mix, onAccent, taskSurface, useTheme } from '@/lib/theme';
import { fmtDur, fmtRange, fmtTime, moveStartMinute, nowMinutes, todayKey } from '@/lib/time';

import { Icon } from './Icon';
import { CheckCircle, IconBubble, Press, Txt } from './ui';

const BUBBLE = 50;
const LINE = 2;
/** Swipe this far to commit (done to the right, delete to the left). */
const SWIPE = 64;
/** Dragging a held task: 6 px per 5 minutes, about an hour per thumb-length. */
const PX_PER_STEP = 6;

/** Taller capsules for longer tasks. */
function bubbleHeight(t: Task): number {
  return t.duration >= 30 ? BUBBLE + Math.min(t.duration, 180) * 0.42 : BUBBLE;
}

type RowHandlers = {
  onOpen: (t: Task) => void;
  onToggle: (t: Task) => void;
  /** Gestures are on only when these are given (the customization preview leaves them out). */
  onDelete?: (t: Task) => void;
  onMove?: (t: Task, start: number) => void;
  onFocus?: (t: Task) => void;
};

/**
 * The day as a vertical rail. Capsules are solid once a task has started.
 * The highlighter "now" line marks the present and counts down to what's next.
 */
export function Timeline({
  date,
  tasks,
  layout,
  onNowY,
  ...handlers
}: {
  date: string;
  tasks: Task[];
  layout: Layout;
  /** Where the now-line sits, in Timeline coordinates, so the screen can scroll to it. */
  onNowY?: (y: number) => void;
} & RowHandlers) {
  const t = useTheme();
  const st = useSt();
  const today = todayKey();
  const now = date === today ? nowMinutes() : date < today ? 24 * 60 : -1;
  const showTime = layout !== 'minimal';
  const timeW = showTime ? 50 : 0;
  const railW = 64;

  if (!tasks.length) {
    return (
      <View style={st.empty}>
        <View style={st.emptyMark}>
          <Icon name="calendar" size={30} color={t.onAccent} />
        </View>
        <Txt v="h2">Không có tác vụ</Txt>
      </View>
    );
  }

  const nowLine = (next?: Task) => (
    <View style={st.nowRow} onLayout={(e) => onNowY?.(e.nativeEvent.layout.y)} accessibilityLabel={`Bây giờ là ${fmtTime(now)}`}>
      <View style={st.nowBadge}>
        <Text style={st.nowTime}>{fmtTime(now)}</Text>
      </View>
      <View style={st.nowBar} />
      {next && layout !== 'minimal' && (
        <Txt v="caption" color={t.text} style={st.nowNext} numberOfLines={1}>
          còn {fmtDur((next.start ?? 0) - now)} đến {next.title}
        </Txt>
      )}
    </View>
  );

  // The line sits after every task that has started, so it also shows while a task is running.
  const nowAt = date === today ? tasks.filter((x) => (x.start ?? 0) <= now).length : -1;

  return (
    <View style={{ paddingTop: 14, paddingBottom: 100 /* room for the Nếp AI bubble */ }}>
      {nowAt === 0 && nowLine(tasks[0])}
      {tasks.map((task, i) => {
        const start = task.start ?? 0;
        const end = start + task.duration;
        const next = tasks[i + 1];
        const gapStart = Math.max(end, start);
        const gap = next ? (next.start ?? 0) - gapStart : 0;
        const nowHere = nowAt === i + 1;
        const gapH = !next ? 0 : gap < 15 ? 10 : Math.max(34, Math.min(gap * 0.4, 110));
        const railColor = (next?.start ?? 0) <= now ? mix(task.color, t.surface, 0.55) : t.line;

        return (
          <Fragment key={task.id}>
            <Animated.View entering={layoutAnim(FadeInDown.delay(Math.min(i, 8) * 40).duration(TIMING.base.duration).easing(EASE_OUT))}>
              <TaskRow
                task={task}
                date={date}
                now={now}
                first={i === 0}
                last={!next}
                layout={layout}
                timeW={timeW}
                railW={railW}
                {...handlers}
              />
            </Animated.View>

            {next && (
              <View style={[st.gapRow, { minHeight: gapH }]}>
                {showTime && <View style={{ width: timeW }} />}
                <View style={{ width: railW, alignItems: 'center', alignSelf: 'stretch' }}>
                  <View style={{ width: LINE, flex: 1, backgroundColor: railColor }} />
                </View>
                {gap >= 30 && !nowHere && layout !== 'minimal' && (
                  <View style={st.gapLabel}>
                    <Txt v="caption">Trống {fmtDur(gap)}</Txt>
                  </View>
                )}
              </View>
            )}
            {nowHere && nowLine(next)}
          </Fragment>
        );
      })}
    </View>
  );
}

/**
 * One task on the rail. Two gestures race on it:
 * - a horizontal swipe on the content (right = done, left = delete), and
 * - a long press that lifts the whole row so it can be dragged to a new time.
 * Taps still open the task, and the check circle stays a separate target.
 */
export function TaskRow({
  task,
  date,
  now,
  first,
  last,
  layout,
  timeW,
  railW,
  onOpen,
  onToggle,
  onDelete,
  onMove,
  onFocus,
  frozen,
}: {
  task: Task;
  date: string;
  now: number;
  first: boolean;
  last: boolean;
  layout: Layout;
  timeW: number;
  railW: number;
  /** Pins a gesture state for the design component gallery. */
  frozen?: { swipeX?: number; dragStart?: number };
} & RowHandlers) {
  const t = useTheme();
  const st = useSt();
  const start = task.start ?? 0;
  const end = start + task.duration;
  const done = isDone(task, date);
  const h = bubbleHeight(task);
  const started = start <= now;
  const showTime = layout !== 'minimal';
  const subCount = task.subtasks.length;
  const subDone = task.subtasks.filter((s) => s.done).length;
  const running = date === todayKey() && !done && task.duration > 0 && now >= start && now < end;

  const canSwipe = !!onDelete;
  const canDelete = canSwipe && !task.kind; // wake/sleep anchors are driven by settings
  // A repeating task has one start for every day, so a drag would move all of them.
  const canDrag = !!onMove && !task.kind && task.repeat === 'none';

  // A swipe or drag ends with the pointer lifting over the row; on web (and
  // sometimes on Android) that also lands as a tap, which can arrive before the
  // gesture finishes. Swallow taps during a gesture and just after one.
  const gesture = useRef({ active: false, endedAt: 0 });
  const gestureStart = useCallback(() => {
    gesture.current.active = true;
  }, []);
  const gestureEnd = useCallback(() => {
    gesture.current = { active: false, endedAt: Date.now() };
  }, []);
  const open = () => {
    const g = gesture.current;
    if (!g.active && Date.now() - g.endedAt > 300) onOpen(task);
  };

  // ----- swipe -----
  const tx = useSharedValue(frozen?.swipeX ?? 0);
  const armed = useSharedValue(0); // -1 delete, 0 none, 1 done
  const swiping = useSharedValue(false);

  const commitDone = useCallback(() => onToggle(task), [onToggle, task]);
  const commitDelete = useCallback(() => onDelete?.(task), [onDelete, task]);

  const swipe = usePanGesture({
    enabled: canSwipe,
    // Testers found swipe-to-delete too strict: a slightly diagonal thumb used to cancel it.
    activeOffsetX: [-12, 12],
    failOffsetY: [-24, 24],
    onActivate: () => {
      'worklet';
      swiping.value = true;
      scheduleOnRN(gestureStart);
    },
    onUpdate: (e) => {
      'worklet';
      // Rubber-band the side that has no action.
      const x = e.translationX < 0 && !canDelete ? e.translationX * 0.15 : e.translationX;
      tx.value = x;
      const next = x > SWIPE ? 1 : x < -SWIPE ? -1 : 0;
      if (next !== armed.value) {
        armed.value = next;
        if (next !== 0) scheduleOnRN(haptic.tick);
      }
    },
    // Finalize (not deactivate) so a cancelled swipe still springs back.
    onFinalize: () => {
      'worklet';
      if (!swiping.value) return;
      swiping.value = false;
      scheduleOnRN(gestureEnd);
      if (armed.value === -1) {
        tx.value = withTiming(-600, { duration: 180 }, () => scheduleOnRN(commitDelete));
      } else {
        // Commit only once the row is home: a re-render mid-animation freezes it on web.
        const commit = armed.value === 1;
        tx.value = withTiming(0, { duration: 200 }, (finished) => {
          if (commit && finished) scheduleOnRN(commitDone);
        });
      }
      armed.value = 0;
    },
  });

  // ----- long-press drag -----
  const ty = useSharedValue(0);
  const lift = useSharedValue(frozen?.dragStart != null ? 1 : 0);
  const target = useSharedValue(start);
  const dragging = useSharedValue(false);
  const [preview, setPreview] = useState<number | null>(frozen?.dragStart ?? null);

  const pickUp = useCallback(() => {
    gestureStart();
    haptic.tick();
    setPreview(start);
  }, [start, gestureStart]);
  const stepTo = useCallback((m: number) => {
    haptic.tick();
    setPreview(m);
  }, []);
  const drop = useCallback(
    (m: number) => {
      gestureEnd();
      setPreview(null);
      onMove?.(task, m);
    },
    [onMove, task, gestureEnd],
  );

  const drag = usePanGesture({
    enabled: canDrag,
    activateAfterLongPress: 320,
    onActivate: () => {
      'worklet';
      dragging.value = true;
      target.value = start;
      lift.value = withTiming(1, TIMING.fast);
      scheduleOnRN(pickUp);
    },
    onUpdate: (e) => {
      'worklet';
      ty.value = e.translationY;
      const m = moveStartMinute(start, e.translationY / PX_PER_STEP * 5);
      if (m !== target.value) {
        target.value = m;
        scheduleOnRN(stepTo, m);
      }
    },
    onFinalize: () => {
      'worklet';
      if (!dragging.value) return;
      dragging.value = false;
      // The drop re-sorts the list, so the row's home changes: snap rather than spring back.
      ty.value = 0;
      lift.value = 0;
      scheduleOnRN(drop, target.value);
    },
  });

  const gestures = useCompetingGestures(drag, swipe);

  const rowAnim = useAnimatedStyle(() => ({
    zIndex: lift.value > 0 ? 10 : 0,
    transform: [{ translateY: ty.value }, { scale: 1 + lift.value * 0.03 }],
    shadowOpacity: lift.value * 0.22,
  }));
  const slideAnim = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }));
  const doneBg = useAnimatedStyle(() => ({ opacity: tx.value > 4 ? 1 : 0 }));
  const delBg = useAnimatedStyle(() => ({ opacity: tx.value < -4 ? 1 : 0 }));
  const doneIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(tx.value, [0, SWIPE, SWIPE + 1], [0.6, 1, 1.15], 'clamp') }],
  }));
  const delIcon = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(-tx.value, [0, SWIPE, SWIPE + 1], [0.6, 1, 1.15], 'clamp') }],
  }));

  const shownStart = preview ?? start;
  const block = taskSurface(task.color, t, done);
  const label = `${task.title}, ${fmtTime(start)}${done ? ', đã xong' : ''}`;

  return (
    <GestureDetector gesture={gestures}>
      <Animated.View style={[st.row, { minHeight: h + 12 }, preview !== null && st.rowLifted, rowAnim]}>
        {showTime && (
          <View style={[st.timeCol, { width: timeW, height: h }]}>
            <Text style={[st.time, (started || preview !== null) && { color: t.text }]}>{fmtTime(shownStart)}</Text>
            {task.duration >= 30 && <Text style={st.timeEnd}>{fmtTime(shownStart + task.duration)}</Text>}
          </View>
        )}
        <View style={[st.rail, { width: railW }]}>
          <View
            style={[
              st.line,
              { top: first ? h / 2 : 0, bottom: last ? h / 2 : 0, backgroundColor: started ? mix(task.color, t.surface, 0.55) : t.line },
              preview !== null && { opacity: 0 },
            ]}
          />
          {/* Opaque backing: a faded (done) bubble must hide the rail behind it, not let it cut through. */}
          <View style={{ backgroundColor: t.surface, borderRadius: BUBBLE / 2 }}>
            <Press onPress={open} accessible={false} style={{ opacity: done ? 0.45 : 1 }}>
              <IconBubble icon={task.icon} color={task.color} filled={started} size={BUBBLE} height={h} />
            </Press>
          </View>
        </View>

        <View style={st.swipeArea}>
          {canSwipe && (
            <>
              <Animated.View pointerEvents="none" style={[st.action, { backgroundColor: task.color, justifyContent: 'flex-start' }, doneBg]}>
                <Animated.View style={doneIcon}>
                  <Icon name={done ? 'reset' : 'check'} size={24} color={onAccent(task.color)} />
                </Animated.View>
              </Animated.View>
              <Animated.View pointerEvents="none" style={[st.action, { backgroundColor: t.danger, justifyContent: 'flex-end' }, delBg]}>
                <Animated.View style={delIcon}>
                  <Icon name="trash" size={22} color="#FFFFFF" />
                </Animated.View>
              </Animated.View>
            </>
          )}
          <Animated.View style={[st.slide, { backgroundColor: block.bg, borderColor: block.border }, preview !== null && { backgroundColor: t.raised, borderColor: task.color }, slideAnim]}>
            <View style={st.content}>
              <Press
                onPress={open}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={canSwipe ? 'Vuốt phải để đánh dấu xong, vuốt trái để xóa, nhấn giữ rồi kéo để đổi giờ' : undefined}
                accessibilityActions={
                  canSwipe
                    ? [{ name: 'activate' }, { name: 'done', label: done ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong' }, ...(canDelete ? [{ name: 'delete', label: 'Xóa' }] : [])]
                    : undefined
                }
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === 'done') onToggle(task);
                  else if (e.nativeEvent.actionName === 'delete') onDelete?.(task);
                  else onOpen(task);
                }}
                style={st.contentPress}>
                {/* Zero-length tasks (Thức dậy, Đi ngủ) have nothing to say here: a lone repeat icon looked stray. */}
                {(preview !== null || task.duration > 0) && <View style={st.metaRow}>
                  {/* The rail on the left already shows start/end; repeat them only while dragging to a new time. */}
                  <Txt v="mono" color={preview !== null ? t.text : block.meta}>
                    {preview !== null ? (task.duration > 0 ? fmtRange(shownStart, task.duration) : fmtTime(shownStart)) : task.duration > 0 ? fmtDur(task.duration) : ''}
                  </Txt>
                  {task.repeat === 'daily' && <Icon name="repeat" size={13} color={block.meta} />}
                </View>}
                <Txt v="title" style={[st.title, done && [st.titleDone, { color: block.meta }]]} numberOfLines={2}>
                  {task.title}
                </Txt>
                {(subCount > 0 || !!task.notes) && layout === 'full' && (
                  <View style={st.metaRow}>
                    {subCount > 0 && (
                      <>
                        <Icon name="checklist" size={14} color={block.meta} />
                        <Txt v="caption" color={block.meta} style={{ marginRight: 8 }}>
                          {subDone}/{subCount}
                        </Txt>
                      </>
                    )}
                    {!!task.notes && <Icon name="notes" size={14} color={block.meta} />}
                  </View>
                )}
              </Press>
              {running && onFocus && preview === null && (
                <Press
                  onPress={() => onFocus(task)}
                  style={[st.focusChip, { backgroundColor: task.color }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Tập trung vào ${task.title}, còn ${fmtDur(end - now)}`}>
                  <Icon name="timer" size={15} color={onAccent(task.color)} />
                  <Txt v="caption" color={onAccent(task.color)} style={{ fontFamily: F.semibold }}>
                    Tập trung · còn {fmtDur(end - now)}
                  </Txt>
                </Press>
              )}
            </View>
            <View style={st.checkCol}>
              <CheckCircle done={done} color={task.color} onPress={() => onToggle(task)} label={task.title} />
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const useSt = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderRadius: R.card,
    shadowColor: '#000',
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0,
  },
  rowLifted: { backgroundColor: t.raised, elevation: 8 },
  timeCol: { justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 2, paddingVertical: 3 },
  time: { fontFamily: F.mono, fontSize: 12.5, color: t.sub, fontVariant: ['tabular-nums'] },
  timeEnd: { fontFamily: F.mono, fontSize: 11, color: t.sub, fontVariant: ['tabular-nums'] },
  rail: { alignItems: 'center', alignSelf: 'stretch', marginVertical: -6 },
  line: { position: 'absolute', width: LINE },
  // Clip the sliding card so a left swipe never covers the icon rail.
  swipeArea: { flex: 1, alignSelf: 'stretch', overflow: 'hidden', borderRadius: R.control, marginLeft: 6 },
  action: {
    ...StyleSheet.absoluteFill,
    borderRadius: R.control,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  slide: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', borderRadius: R.control, borderWidth: 1, paddingLeft: 12, paddingVertical: 4 },
  content: { flex: 1, paddingTop: 2, paddingBottom: 2, minHeight: BUBBLE, justifyContent: 'center', gap: 6 },
  contentPress: { gap: 2, minHeight: BUBBLE - 4, justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 18, lineHeight: 23 },
  titleDone: { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub },
  checkCol: { width: 50, alignItems: 'center', paddingTop: 10 },
  focusChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: R.full,
  },
  gapRow: { flexDirection: 'row', alignItems: 'center' },
  gapLabel: { paddingLeft: 4 },
  nowRow: { flexDirection: 'row', alignItems: 'center', height: 30, marginVertical: 2, paddingRight: 14 },
  nowBadge: { backgroundColor: t.accent, borderRadius: R.full, paddingHorizontal: 8, height: 24, justifyContent: 'center', zIndex: 1 },
  nowTime: { fontFamily: F.monoBold, fontSize: 12, color: t.onAccent, fontVariant: ['tabular-nums'] },
  nowBar: { position: 'absolute', left: 10, right: 14, height: 2, backgroundColor: t.accentStrong },
  nowNext: {
    marginLeft: 'auto',
    backgroundColor: t.surface,
    paddingLeft: 8,
    maxWidth: '62%',
  },
  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 40, gap: 10 },
  emptyMark: { width: 64, height: 64, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
}));
