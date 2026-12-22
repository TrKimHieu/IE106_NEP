import Animated, { FadeInUp } from 'react-native-reanimated';
import { useFocusTimer } from '@/components/FocusTimer';
import { useTour, useTourTarget } from '@/components/tour/session';
import { useIsFocused, router } from 'expo-router';
import { MascotSay } from '@/components/mascot/MascotSay';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback, useTaskActions } from '@/components/Feedback';
import { highestBadges, unlocked } from '@/lib/badges';
import { Icon } from '@/components/Icon';
import { ProgressRing } from '@/components/ProgressRing';
import { PeriodCompare } from '@/components/PeriodCompare';
import { ShareSheet } from '@/components/ShareSheet';
import { periodSummary } from '@/lib/stats';
import { absence, completions, REST_MAX, streakHistory } from '@/lib/streak';
import { completionProgress } from '@/lib/taskSchedule';
import type { Post } from '@/store/types';
import { TaskSheet } from '@/components/TaskSheet';
import { Button, CheckCircle, Press, Sheet, Txt } from '@/components/ui';
import { PACKS } from '@/content/packs';
import { activePack, restartPlan } from '@/lib/packs';
import { WeekChart } from '@/components/WeekChart';
import { countedOn, inboxTasks, isDone, tasksOn, useStore } from '@/store';
import { haptic, layoutAnim, EASE_OUT, TIMING } from '@/lib/motion';
import { overdueTasks, replan } from '@/lib/replan';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { tuckBubble } from '@/lib/tuckBubble';
import { addDays, fmtDate, fmtDur, fmtTime, nowMinutes, todayKey, weekStart } from '@/lib/time';

const PREVIEW_COUNT = 3;

export default function Dashboard() {
  const practicing = !!useTour()?.run;
  const focused = useIsFocused();
  const heroTarget = useTourTarget('dashboard.hero');
  const { tasks, settings, dispatch, ready } = useStore();
  const { toggleDone } = useTaskActions();
  const focus = useFocusTimer();
  const { toast } = useFeedback();

  // Announce each newly unlocked badge once. First run: record what is already earned without a toast flood.
  const earned = unlocked(tasks, todayKey()).join(',');
  useEffect(() => {
    if (!ready || practicing || !focused) return;
    const ids = earned ? earned.split(',') : [];
    const seen = settings.seenBadges;
    const fresh = seen ? ids.filter((id) => !seen.includes(id)) : [];
    if (seen && !fresh.length) return;
    dispatch({ type: 'settings', patch: { seenBadges: [...new Set([...(seen ?? []), ...ids])] } });
    const [b] = highestBadges(fresh);
    if (b) toast({ message: `Mở huy hiệu mới: ${b.title}`, icon: b.icon, action: { label: 'Xem', run: () => router.navigate('/profile') } });
  }, [earned, ready, settings.seenBadges, dispatch, toast, practicing, focused]);
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  const t = useTheme();
  const st = useSt();
  const [, tick] = useState(0);
  // Re-render every 30 s so "Tiếp theo" and the counts follow the clock.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  const [openId, setOpenId] = useState<{ id: string; date: string | null } | null>(null);
  const [showStreak, setShowStreak] = useState(false);
  const [share, setShare] = useState<{ text: string; card: NonNullable<Post['card']> } | null>(null);
  const today = todayKey();
  const now = nowMinutes();

  const day = tasksOn(tasks, today);
  const counted = countedOn(tasks, today);
  const { done, total, ratio } = completionProgress(counted, today);
  const remaining = counted.filter((x) => !isDone(x, today));
  const remainingDuration = remaining.reduce((sum, x) => sum + x.duration, 0);
  const next = day.find((x) => !x.kind && !isDone(x, today) && (x.start ?? 0) + x.duration >= now);
  // Past their end time and still open: shown apart so "Còn lại" means what is still ahead.
  const isOverdue = (x: (typeof remaining)[number]) => x.start !== null && x.start + x.duration < now && x.id !== next?.id;
  const overdueList = remaining.filter((x) => !x.kind && isOverdue(x));
  const remainingList = remaining.filter((x) => !x.kind && x.id !== next?.id && !isOverdue(x));
  // Late one-off tasks, including earlier days that the Quá hạn list itself does not show.
  const late = overdueTasks(tasks, today, now);
  // Earlier days' late tasks are listed by name too (a bare "1 việc trễ" left testers guessing which one).
  const overdueAll = [...late.filter((x) => x.date! < today), ...overdueList];
  const [showAllLate, setShowAllLate] = useState(false);
  const [showAllRemaining, setShowAllRemaining] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [showAllInbox, setShowAllInbox] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const replanLate = () => {
    const tomorrow = addDays(today, 1);
    const moves = replan(tasks, today, nowMinutes(), settings.wake, settings.sleep);
    if (!moves.length) return;
    const before = moves.map((m) => { const x = tasks.find((y) => y.id === m.id)!; return { id: m.id, date: x.date!, start: x.start }; });
    dispatch({ type: 'patchMany', patches: moves.map(({ id, date, start }) => ({ id, patch: { date, start } })) });
    haptic.drop();
    const later = moves.filter((m) => m.date === tomorrow).length;
    toast({
      message: later ? `Đã xếp lại ${moves.length} việc, ${later} việc sang ngày mai` : `Đã xếp lại ${moves.length} việc`,
      icon: 'clock',
      action: { label: 'Hoàn tác', run: () => dispatch({ type: 'undoMoves', moves, before }) },
    });
  };
  const nextLabel = next && (next.start ?? 0) <= now ? 'Đến giờ' : 'Tiếp theo';
  const inbox = inboxTasks(tasks);
  const sh = streakHistory(tasks, today);
  // Welcome back once per absence; the absence is keyed by its last completion date.
  const away = absence(tasks, today);
  const showWelcome = ready && !!away && settings.comebackSeen !== away.lastDone;
  const restartId = activePack(tasks, today);
  const restartable = PACKS.find((p) => p.id === restartId);
  const closeWelcome = () => away && dispatch({ type: 'settings', patch: { comebackSeen: away.lastDone } });
  const restart = () => {
    if (!restartable) return;
    dispatch({ type: 'restartPack', tasks: restartPlan(restartable, tasks, today, settings.wake, settings.sleep) });
    closeWelcome();
    toast({ message: 'Đã xếp lại gói từ hôm nay' });
  };
  const days = sh.current;
  // Rest days used inside the current streak, which ends today or yesterday.
  const streakEnd = sh.status[today] ? today : addDays(today, -1);
  const restUsed = Array.from({ length: days }, (_, i) => addDays(streakEnd, -i))
    .filter((d) => sh.status[d] === 'rest')
    .reverse()
    .map((d) => `${d.slice(8)}/${d.slice(5, 7)}`);
  const upcoming = overdueAll.length && next ? [next, ...remainingList] : remainingList;
  const inboxSection = (
    <View style={st.stack}>
      <Press style={st.shortcut} onPress={() => setShowInbox((open) => !open)} accessibilityRole="button" aria-expanded={showInbox}>
        <Icon name="inbox" size={20} color={t.accentText} />
        <Txt v="label" style={st.flex}>Hộp chờ</Txt>
        <Txt v="mono">{inbox.length} việc chưa xếp ngày</Txt>
        <Icon name={showInbox ? 'chevronUp' : 'chevronDown'} size={18} color={t.sub} />
      </Press>
      {showInbox && <Animated.View entering={layoutAnim(FadeInUp.duration(TIMING.base.duration).easing(EASE_OUT))} style={st.card}>
        {(showAllInbox ? inbox : inbox.slice(0, PREVIEW_COUNT)).map((task) => (
          <View key={task.id} style={st.row}>
            <Press style={st.rowMain} onPress={() => setOpenId({ id: task.id, date: null })} accessibilityRole="button">
              <Txt v="title" numberOfLines={2}>{task.title}</Txt>
            </Press>
            <Press style={st.link} onPress={() => router.push({ pathname: '/task', params: { id: task.id, schedule: '1' } })}
              accessibilityRole="button" accessibilityLabel={`Xếp lịch ${task.title}`}>
              <Txt v="label" color={t.accentText}>Xếp lịch</Txt>
            </Press>
          </View>
        ))}
        {inbox.length > PREVIEW_COUNT && (
          <Press style={st.link} onPress={() => setShowAllInbox((open) => !open)} accessibilityRole="button" aria-expanded={showAllInbox}>
            <Txt v="label" color={t.accentText}>{showAllInbox ? 'Thu gọn' : `Xem thêm ${inbox.length - PREVIEW_COUNT} việc trong Hộp chờ`}</Txt>
          </Press>
        )}
      </Animated.View>}
    </View>
  );

  const queue = [
    { title: 'Quá hạn', items: overdueAll, expanded: showAllLate, setExpanded: setShowAllLate, urgent: true },
    { title: 'Còn lại hôm nay', items: upcoming, expanded: showAllRemaining, setExpanded: setShowAllRemaining, urgent: false },
  ];
  const weekStartKey = weekStart(today);
  const history = completions(tasks).filter(({ date }) => date <= today);
  const hasWeekData = history.some(({ date }) => date >= weekStartKey);
  const hasMonthData = history.some(({ date }) => date.slice(0, 7) === today.slice(0, 7));
  const addToday = () => router.push({ pathname: '/task', params: { date: today } });
  const focusNext = next && next.start !== null && next.duration > 0 && next.start <= now && next.start + next.duration > now;
  const nextVisible = overdueAll.length === 0 ? next : undefined;
  const untimed = remainingList.find((task) => task.start === null);

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <ScrollView onScroll={tuckBubble} scrollEventThrottle={64} contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {!ready ? (
          <View accessible accessibilityLabel="Đang tải Tổng quan" accessibilityRole="progressbar" style={st.stack}>
            <View style={st.hero}>
              <View style={[st.skeletonLine, { width: 90 }]} />
              <View style={st.heroTop}>
                <View style={[st.skeletonLine, { width: '45%', height: 44 }]} />
                <View style={st.skeletonRing} />
              </View>
              <View style={[st.skeletonLine, { width: '100%', height: 48 }]} />
            </View>
            <View style={[st.card, st.skeletonQueue]} />
          </View>
        ) : (
          <>
            <View ref={heroTarget} collapsable={false} style={st.hero}>
              <View style={st.heroHeading}>
                <Txt v="h2" accessibilityRole="header">{now >= settings.sleep && done > 0 ? 'Tổng kết hôm nay' : 'Hôm nay'}</Txt>
                {days > 0 && (
                  <Press style={st.streakBadge} onPress={() => setShowStreak(true)} accessibilityRole="button"
                    accessibilityLabel={`Chuỗi ${days} ngày liên tiếp có việc hoàn thành`} accessibilityHint="Xem cách tính chuỗi ngày">
                    <Icon name="flame" size={18} color={t.accentText} />
                    <Txt v="label">{days} ngày</Txt>
                  </Press>
                )}
              </View>
              {counted.length > 0 ? (
                <View style={st.heroTop}>
                  <View style={st.flex}>
                    <Txt v="number" numberOfLines={1} adjustsFontSizeToFit style={st.metric}>{done}/{total}</Txt>
                    <Txt v="label">việc đã xong</Txt>
                    <Txt v="sub">
                      {remaining.length === 0 ? 'Đã hoàn thành hết việc hôm nay' :
                        `Còn ${remaining.length} việc${remainingDuration > 0 ? ` · ${fmtDur(remainingDuration)} dự kiến` : ''}`}
                    </Txt>
                  </View>
                  <ProgressRing value={ratio} size={68} stroke={8} color={t.accent} track={t.chip}>
                    <Txt v="label" style={st.tabular}>{Math.round(ratio * 100)}%</Txt>
                  </ProgressRing>
                </View>
              ) : <Txt v="title">Chưa có việc hôm nay</Txt>}

              {overdueAll.length > 0 ? (
                <View style={st.actionArea}>
                  <View style={st.inline}>
                    <Icon name="clock" size={18} color={t.danger} />
                    <Txt v="label" color={t.danger}>{overdueAll.length} việc quá hạn</Txt>
                  </View>
                  <Button label={late.length ? `Xếp lại ${late.length} việc trễ` : 'Mở việc quá hạn'} icon="calendarEdit" onPress={
                    late.length ? replanLate : () => setOpenId({ id: overdueAll[0].id, date: today })
                  } />
                </View>
              ) : nextVisible ? (
                <View style={st.actionArea}>
                  <View style={st.inline}>
                    <Icon name={nextVisible.icon} size={20} color={t.accentText} />
                    <View style={st.flex}>
                      <Txt v="mono">{nextLabel} · {fmtTime(nextVisible.start ?? 0)}</Txt>
                      <Txt v="title" numberOfLines={2}>{nextVisible.title}</Txt>
                    </View>
                  </View>
                  <Button label={focusNext ? 'Tập trung' : 'Mở việc tiếp theo'} icon={focusNext ? 'timer' : undefined} onPress={() => {
                    if (focusNext) focus.start(nextVisible, today);
                    else setOpenId({ id: nextVisible.id, date: today });
                  }} />
                </View>
              ) : counted.length === 0 ? (
                <Button label="Thêm việc hôm nay" icon="plus" onPress={addToday} />
              ) : untimed ? (
                <Button label="Đặt giờ cho việc hôm nay" icon="clock" onPress={() => router.push({ pathname: '/task', params: { id: untimed.id, date: today, schedule: '1' } })} />
              ) : null}
            </View>

            {queue.map(({ title, items, expanded, setExpanded, urgent }) => items.length > 0 && (
              <View key={title} style={st.card}>
                <View style={st.sectionHead}>
                  <Txt v="h2" accessibilityRole="header" style={st.flex} color={urgent ? t.danger : undefined}>{title}</Txt>
                  <Txt v="mono">{items.length} việc</Txt>
                </View>
                {(expanded ? items : items.slice(0, PREVIEW_COUNT)).map((task) => {
                  const date = task.repeat === 'none' && task.date ? task.date : today;
                  return (
                    <View key={task.id} style={st.row}>
                      <Press style={st.rowMain} onPress={() => setOpenId({ id: task.id, date })} accessibilityRole="button">
                        <View style={st.flex}>
                          <Txt v="title" numberOfLines={2}>{task.title}</Txt>
                          <Txt v="mono" color={urgent ? t.danger : undefined}>
                            {date !== today ? `Từ ${fmtDate(date).slice(0, 5)} · ` : ''}
                            {task.start === null ? 'Chưa có giờ' : fmtTime(task.start)}
                          </Txt>
                        </View>
                      </Press>
                      <CheckCircle done={false} color={task.color} onPress={() => toggleDone(task, date)} size={24} label={task.title} />
                    </View>
                  );
                })}
                {items.length > PREVIEW_COUNT && (
                  <Press onPress={() => setExpanded(!expanded)} style={st.link} accessibilityRole="button" aria-expanded={expanded}>
                    <Txt v="label" color={t.accentText}>{expanded ? 'Thu gọn' : `Xem thêm ${items.length - PREVIEW_COUNT} việc`}</Txt>
                  </Press>
                )}
              </View>
            ))}

            {inbox.length > 0 && (remaining.length > 0 || counted.length === 0) && inboxSection}

            <View style={st.stack}>
              <Txt v="h2" accessibilityRole="header">Xu hướng</Txt>
              {hasWeekData ? <WeekChart tasks={tasks} /> : (
                <View style={st.card}>
                  <Txt v="title">Tuần này chưa có việc hoàn thành</Txt>
                  {counted.length > 0 && <Txt v="sub">Đánh dấu xong một việc để bắt đầu theo dõi.</Txt>}
                </View>
              )}
              {history.length > 0 && (
                <>
                  <Press style={st.shortcut} onPress={() => setShowCompare((open) => !open)} accessibilityRole="button" aria-expanded={showCompare}>
                    <Icon name="chart" size={20} color={t.accentText} />
                    <Txt v="label" style={st.flex}>So sánh tuần và tháng</Txt>
                    <Icon name={showCompare ? 'chevronUp' : 'chevronDown'} size={18} color={t.sub} />
                  </Press>
                  {showCompare && <PeriodCompare tasks={tasks} onShare={(period) => {
                    const summary = periodSummary(tasks, period, today);
                    setShare({
                      text: summary.insight,
                      card: {
                        title: period === 'week' ? 'Tổng kết tuần' : 'Tổng kết tháng',
                        lines: [...summary.byTag.slice(0, 2).map((tag) => `${tag.tag} ${fmtDur(tag.cur)}${tag.pct === null ? ' · mới' : ` · ${tag.pct > 0 ? '+' : ''}${tag.pct}%`}`), `${summary.doneCount} việc xong`],
                      },
                    });
                  }} />}
                  {hasMonthData && <Press style={st.shortcut} onPress={() => router.push('/wrapped')} accessibilityRole="button">
                    <Icon name="star" size={20} color={t.accentText} />
                    <Txt v="label" style={st.flex}>{`Tổng kết tháng ${Number(today.slice(5, 7))}`}</Txt>
                    <Icon name="chevronRight" size={18} color={t.sub} />
                  </Press>}
                </>
              )}
            </View>
            {inbox.length > 0 && counted.length > 0 && remaining.length === 0 && inboxSection}
          </>
        )}
      </ScrollView>

      <ShareSheet card={share?.card ?? null} text={share?.text ?? ''} onClose={() => setShare(null)} />
      <TaskSheet task={tasks.find((x) => x.id === openId?.id) ?? null} date={openId?.date ?? null} onClose={() => setOpenId(null)} />
      <Sheet visible={showStreak} onClose={() => setShowStreak(false)} scroll>
        <View style={st.streakInfo}>
          <Txt v="h2" accessibilityRole="header">Chuỗi {days} ngày</Txt>
          <Txt>
            Mỗi ngày hoàn thành ít nhất một việc trong lịch sẽ được tính vào chuỗi. Đánh dấu thức dậy hay đi ngủ không tính.
          </Txt>
          <Txt>
            Cứ 7 ngày làm đều, bạn kiếm được 1 ngày nghỉ (giữ tối đa 2). Lỡ một ngày, ngày nghỉ tự được dùng để chuỗi không đứt.
          </Txt>
          <View style={st.row}>
            <Icon name="leaf" size={20} color={t.accentText} />
            <Txt v="label">Ngày nghỉ còn lại: {sh.restLeft}/{REST_MAX}</Txt>
          </View>
          {restUsed.length > 0 && <Txt v="sub">Đã dùng ngày nghỉ: {restUsed.join(', ')}</Txt>}
          <Txt v="sub">Nếu hôm nay chưa có việc hoàn thành, chuỗi được tính đến hôm qua.</Txt>
          <Press style={st.streakClose} onPress={() => setShowStreak(false)} accessibilityRole="button">
            <Txt v="label" color={t.accentText}>Đã hiểu</Txt>
          </Press>
        </View>
      </Sheet>
      <Sheet visible={showWelcome} onClose={closeWelcome} scroll>
        <View style={st.streakInfo}>
          <Txt v="h2" accessibilityRole="header">Chào mừng bạn quay lại</Txt>
          <MascotSay state="happy">{`Bạn đã nghỉ ${away?.days} ngày. Không sao cả, quay lại hôm nay đã là một bước.`}</MascotSay>
          <Txt v="sub">Hoàn thành một việc hôm nay để mở huy hiệu “Quay lại”.</Txt>
          {restartable && <Button label={`Chạy lại "${restartable.title}" từ hôm nay`} onPress={restart} />}
          <Press style={st.streakClose} onPress={closeWelcome} accessibilityRole="button">
            <Txt v="label" color={t.accentText}>Để sau</Txt>
          </Press>
        </View>
      </Sheet>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: 20, paddingBottom: 112, gap: 20 },
  stack: { gap: 12 },
  flex: { flex: 1, minWidth: 0 },
  card: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, gap: 8 },
  hero: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, gap: 12 },
  heroHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metric: { fontSize: 42, lineHeight: 48 },
  tabular: { fontVariant: ['tabular-nums'] },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 10, borderRadius: R.full, backgroundColor: t.chip, flexShrink: 1 },
  actionArea: { gap: 8, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 12 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  rowMain: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: 'center' },
  link: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' },
  shortcut: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 52, gap: 8, backgroundColor: t.surface, borderRadius: R.control, padding: 12 },
  streakInfo: { gap: 16 },
  streakClose: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  skeletonLine: { height: 20, borderRadius: R.control, backgroundColor: t.chip },
  skeletonRing: { width: 68, height: 68, borderRadius: R.full, backgroundColor: t.chip },
  skeletonQueue: { minHeight: 96 },
}));
