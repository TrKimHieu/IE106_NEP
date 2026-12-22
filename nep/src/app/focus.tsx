import { focusClock, useFocusRemaining, useFocusTimer } from '@/components/FocusTimer';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTaskActions } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { ProgressRing } from '@/components/ProgressRing';
import { Button, IconBubble, Press, SubtaskMark, Txt } from '@/components/ui';
import { isDone, useStore } from '@/store';
import { haptic } from '@/lib/motion';
import { useViewport, CONTENT_MAX_WIDTH } from '@/lib/responsive';
import { F, R, makeStyles, markColor, mix, onAccent, useTheme } from '@/lib/theme';
import { fmtRange, todayKey } from '@/lib/time';

/** Back to where we came from; on a fresh web load there is nothing behind, so go to the timeline. */
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Full-screen countdown for one task. If the task is happening right now the
 * timer runs to its scheduled end; otherwise it runs for the task's duration.
 */
export default function FocusScreen() {
  const { id, date: dateParam } = useLocalSearchParams<{ id: string; date?: string }>();
  const { tasks, dispatch } = useStore();
  const { toggleDone } = useTaskActions();
  const task = tasks.find((x) => x.id === id);
  const date = dateParam || todayKey();
  const insets = useSafeAreaInsets();
  const vp = useViewport();
  const t = useTheme();
  const st = useSt();
  const reduce = useReducedMotion();

  const focus = useFocusTimer();
  const closing = useRef(false);
  const { start, stop, toggle, addFive } = focus;
  const session = focus.session && focus.session.id === id && focus.session.date === date ? focus.session : null;
  const left = useFocusRemaining(session);
  const total = session?.total ?? 1;
  const running = !!session && session.endAt !== null;
  const over = !!session && left <= 0;

  useEffect(() => {
    if (!closing.current && !session && task && task.start !== null && task.duration > 0) start(task, date, false);
  }, [date, session, start, task]);

  // A slow "breathing" halo while the timer runs.
  const breath = useSharedValue(0);
  useEffect(() => {
    if (running && !reduce) breath.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    else {
      cancelAnimation(breath);
      breath.value = withTiming(0, { duration: 300 });
    }
  }, [running, reduce, breath]);
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + breath.value * 0.06 }], opacity: 0.55 + breath.value * 0.45 }));

  if (!task) {
    return (
      <View style={[st.root, st.center, { paddingTop: insets.top }]}>
        <Txt v="h2">Việc không còn tồn tại.</Txt>
        <Button label="Quay lại" onPress={() => leave()} style={{ marginTop: 16 }} />
      </View>
    );
  }

  if (task.start === null || task.duration <= 0) {
    return (
      <View style={[st.root, st.center, { paddingTop: insets.top, gap: 16 }]}>
        <Icon name="timer" size={36} color={t.sub} />
        <Txt v="h2">{task.start === null ? 'Chưa có giờ bắt đầu' : 'Chưa đặt thời lượng'}</Txt>
        <Txt v="sub" style={{ textAlign: 'center' }}>Bộ đếm cần giờ bắt đầu và thời lượng của việc.</Txt>
        <Button label={task.start === null ? 'Đặt giờ' : 'Thêm thời lượng'} onPress={() => router.replace({ pathname: '/task', params: { id: task.id, date } })} />
        <Button label="Quay lại" variant="ghost" onPress={leave} />
      </View>
    );
  }

  // Ring fits both axes: wide-and-short (landscape) must not push the timer off screen.
  const compact = vp.short;
  const ring = Math.max(120, Math.min(vp.width - 96, vp.usableH - (compact ? 240 : 320), 300));
  // Full-size portrait keeps the original 54/62 clock; short viewports scale it down with the ring.
  const clockSize = ring >= 280 ? 54 : Math.round(Math.max(26, Math.min(46, ring * 0.2)));
  const clockLine = ring >= 280 ? 62 : Math.round(clockSize * 1.15);
  const mark = markColor(task.color, t.bg);
  const done = isDone(task, date);

  const finish = () => {
    closing.current = true;
    if (!done) toggleDone(task, date);
    stop();
    leave();
  };

  return (
    <View
      style={[
        st.root,
        {
          backgroundColor: mix(task.color, t.bg, t.dark ? 0.07 : 0.1),
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 16),
        },
        vp.extraPad(12),
      ]}>

      <View style={st.header}>
        <Press onPress={leave} style={st.close} accessibilityRole="button" accessibilityLabel="Thoát toàn màn hình">
          <Icon name="chevronLeft" size={22} color={t.text} />
        </Press>
        <Txt v="label" color={t.sub}>
          Chế độ tập trung
        </Txt>
        <Press onPress={() => { closing.current = true; stop(); leave(); }} style={st.close} accessibilityRole="button" accessibilityLabel="Dừng đếm giờ"><Icon name="close" size={22} color={t.text} /></Press>
      </View>

      <ScrollView
        contentContainerStyle={[st.scroll, { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}>
        <View style={st.taskHead}>
          <IconBubble icon={task.icon} color={task.color} filled size={44} />
          <View style={{ flex: 1 }}>
            <Txt v="mono">{fmtRange(task.start ?? 0, task.duration)}</Txt>
            <Txt v="h2" numberOfLines={2}>
              {task.title}
            </Txt>
          </View>
        </View>

        <View style={[st.ringWrap, { width: ring + 40, height: ring + 40 }]}>
          <Animated.View style={[st.halo, { width: ring + 40, height: ring + 40, backgroundColor: mix(task.color, t.bg, t.dark ? 0.14 : 0.2) }, halo]} />
          <ProgressRing value={over ? 1 : left / total} size={ring} stroke={14} color={mark} track={mix(task.color, t.bg, 0.25)}>
            <Text
              style={[st.clock, { color: t.text, fontSize: clockSize, lineHeight: clockLine }]}
              accessibilityRole="timer"
              accessibilityLabel={over ? 'Hết giờ' : `Còn ${Math.ceil(left / 60_000)} phút`}>
              {focusClock(left)}
            </Text>
            <Txt v="sub">{over ? 'Hết giờ' : running ? 'còn lại' : 'đang tạm dừng'}</Txt>
          </ProgressRing>
        </View>

        {!!task.notes && <Txt style={{ alignSelf: 'stretch' }} selectable>{task.notes}</Txt>}
        {task.subtasks.length > 0 && (
          <View style={st.subs}>
            {task.subtasks.map((s) => (
              <View key={s.id}>
              <Press
                style={st.subRow}
                onPress={() => {
                  haptic.tick();
                  dispatch({ type: 'toggleSubtask', id: task.id, subId: s.id });
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.done }}>
                <SubtaskMark done={s.done} color={task.color} />
                <Txt style={[{ flex: 1 }, s.done && { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub }]}>{s.title}</Txt>
              </Press>
              {!!s.notes && <Txt v="sub" selectable style={{ marginLeft: 36, marginBottom: 12 }}>{s.notes}</Txt>}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[st.controls, compact && st.controlsCompact]}>
        <Press onPress={addFive} style={[st.side, compact && st.sideCompact]} accessibilityRole="button" accessibilityLabel="Thêm 5 phút">
          <Icon name="plusFive" size={compact ? 20 : 24} color={t.text} />
          <Txt v="caption">+5 phút</Txt>
        </Press>
        <Press
          onPress={over ? finish : toggle}
          style={[st.main, compact && st.mainCompact, { backgroundColor: task.color }]}
          accessibilityRole="button"
          accessibilityLabel={over ? 'Hoàn thành' : running ? 'Tạm dừng' : 'Tiếp tục'}>
          <Icon name={over ? 'check' : running ? 'pause' : 'play'} size={compact ? 30 : 38} color={onAccent(task.color)} />
        </Press>
        <Press onPress={finish} style={[st.side, compact && st.sideCompact]} accessibilityRole="button" accessibilityLabel={done ? 'Đóng' : 'Đánh dấu xong'}>
          <Icon name="checkCircle" size={compact ? 20 : 24} color={t.text} />
          <Txt v="caption">{done ? 'Đã xong' : 'Xong'}</Txt>
        </Press>
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8 },
  close: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24, alignItems: 'center', gap: 24 },
  taskHead: { flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'stretch' },
  ringWrap: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', borderRadius: R.full },
  clock: { fontFamily: F.monoBold, fontSize: 54, lineHeight: 62, fontVariant: ['tabular-nums'], letterSpacing: -1 },
  subs: { alignSelf: 'stretch', backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 6 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingTop: 8 },
  controlsCompact: { paddingTop: 2 },
  side: { width: 76, height: 76, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center', gap: 2 },
  sideCompact: { width: 56, height: 56 },
  main: { width: 96, height: 96, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  mainCompact: { width: 72, height: 72 },
}));
