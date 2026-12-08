import { router } from 'expo-router';
import { MascotSay } from '@/components/mascot/MascotSay';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback, useTaskActions } from '@/components/Feedback';
import { BADGES, unlocked } from '@/lib/badges';
import { Icon } from '@/components/Icon';
import { ProgressRing } from '@/components/ProgressRing';
import { PeriodCompare } from '@/components/PeriodCompare';
import { ShareSheet } from '@/components/ShareSheet';
import { periodSummary } from '@/lib/stats';
import { absence, REST_MAX, streakHistory } from '@/lib/streak';
import type { Post } from '@/store/types';
import { TaskSheet } from '@/components/TaskSheet';
import { Button, CheckCircle, Press, Sheet, Txt } from '@/components/ui';
import { PACKS } from '@/content/packs';
import { activePack, restartPlan } from '@/lib/packs';
import { WeekChart } from '@/components/WeekChart';
import { countedOn, inboxTasks, isDone, tasksOn, useStore } from '@/store';
import { EASE_OUT, TIMING, haptic, layoutAnim } from '@/lib/motion';
import { overdueTasks, replan } from '@/lib/replan';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { R, makeStyles, mix, taskInk, useTheme } from '@/lib/theme';
import { addDays, fmtDate, fmtDur, fmtTime, nowMinutes, todayKey } from '@/lib/time';

const enter = (i: number) => layoutAnim(FadeInDown.delay(i * 60).duration(TIMING.base.duration).easing(EASE_OUT));

export default function Dashboard() {
  const { tasks, settings, dispatch, ready } = useStore();
  const { toggleDone } = useTaskActions();
  const { toast } = useFeedback();

  // Announce each newly unlocked badge once. First run: record what is already earned without a toast flood.
  const earned = unlocked(tasks, todayKey()).join(',');
  useEffect(() => {
    if (!ready) return;
    const ids = earned ? earned.split(',') : [];
    const seen = settings.seenBadges;
    const fresh = seen ? ids.filter((id) => !seen.includes(id)) : [];
    if (seen && !fresh.length) return;
    dispatch({ type: 'settings', patch: { seenBadges: [...new Set([...(seen ?? []), ...ids])] } });
    const b = BADGES.find((x) => x.id === fresh[0]);
    if (b) toast({ message: `Mở huy hiệu mới: ${b.title}`, icon: b.icon, action: { label: 'Xem', run: () => router.navigate('/profile') } });
  }, [earned, ready, settings.seenBadges, dispatch, toast]);
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  // Two cards and a clear slice of the third, so the row reads as scrollable instead of clipped.
  const cardW = Math.round((Math.min(vp.width, CONTENT_MAX_WIDTH) - 40 - 24) / 2.35);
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
  const done = counted.filter((x) => isDone(x, today)).length;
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
  const OVERDUE_SHOWN = 3;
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
  const ratio = counted.length ? done / counted.length : 0;

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <ScrollView
        contentContainerStyle={[st.scroll, { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}>
        {/* No page header: the tab bar already names this screen, and the hero
            card carries the date and the numbers. Content starts at the top. */}
        <Animated.View entering={enter(0)} style={st.hero}>
          <View style={st.heroHeading}>
            <Txt v="label" color={t.onAccent}>
              Hôm nay
            </Txt>
            {days > 0 && (
              <Press
                style={[st.streakBadge, { backgroundColor: mix(t.onAccent, t.accent, 0.08) }]}
                onPress={() => setShowStreak(true)}
                accessibilityRole="button"
                accessibilityLabel={`Chuỗi ${days} ngày liên tiếp có việc hoàn thành`}
                accessibilityHint="Xem cách tính chuỗi ngày">
                <Icon name="flame" size={18} color={t.onAccent} />
                <Txt v="label" color={t.onAccent}>{days} ngày</Txt>
              </Press>
            )}
          </View>
          <View style={st.heroTop}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="number" color={t.onAccent} style={{ fontSize: 44, lineHeight: 50 }}>
                {done}/{counted.length}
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
          <Txt v="sub" color={t.onAccent} style={st.remaining}>
            {counted.length === 0
              ? 'Chưa có việc hôm nay'
              : remaining.length === 0
                ? 'Đã hoàn thành hết việc hôm nay'
                : `Còn ${remaining.length} việc${remainingDuration > 0 ? ` · ${fmtDur(remainingDuration)} dự kiến` : ''}`}
          </Txt>
          {next && (
            <Press
              style={[st.heroNext, { borderTopColor: mix(t.onAccent, t.accent, 0.15) }]}
              onPress={() => setOpenId({ id: next.id, date: today })}
              accessibilityRole="button"
              accessibilityLabel={`${nextLabel}: ${next.title}, ${fmtTime(next.start ?? 0)}`}>
              <Icon name={next.icon} size={20} color={t.onAccent} />
              <View style={{ flex: 1 }}>
                <Txt v="caption" color={t.onAccent}>
                  {nextLabel}, {fmtTime(next.start ?? 0)}
                </Txt>
                <Txt v="title" color={t.onAccent} numberOfLines={1}>
                  {next.title}
                </Txt>
              </View>
              <Icon name="chevronRight" size={18} color={t.onAccent} />
            </Press>
          )}
        </Animated.View>

        <Animated.View entering={enter(1)}>
          <WeekChart tasks={tasks} />
        </Animated.View>

        <Animated.View entering={enter(2)}>
          <Press onPress={() => router.push('/wrapped')} style={[st.wrapped, { backgroundColor: t.accent }]} accessibilityRole="button">
            <Icon name="star" size={22} color={t.onAccent} />
            <Txt v="title" color={t.onAccent} style={{ flex: 1 }} numberOfLines={1}>{`Nếp Wrapped tháng ${new Date().getMonth() + 1}`}</Txt>
            <Icon name="chevronRight" size={20} color={t.onAccent} />
          </Press>
        </Animated.View>

        <Animated.View entering={enter(2)}>
          <PeriodCompare tasks={tasks} onShare={(period) => {
            const s = periodSummary(tasks, period, today);
            setShare({
              text: s.insight,
              card: {
                title: period === 'week' ? 'Tổng kết tuần' : 'Tổng kết tháng',
                lines: [...s.byTag.slice(0, 2).map((r) => `${r.tag} ${fmtDur(r.cur) || '0p'}${r.pct === null ? ' · mới' : ` · ${r.pct > 0 ? '+' : ''}${r.pct}%`}`), `${s.doneCount} việc xong`],
              },
            });
          }} />
        </Animated.View>

        {([['Quá hạn', overdueAll], ['Còn lại hôm nay', remainingList]] as const).map(([heading, list], li) =>
          list.length > 0 && (
            <View key={heading} style={{ gap: 20 }}>
              <View style={st.sectionHead}>
                <Txt v="h2" color={li === 0 ? t.danger : undefined}>{heading}</Txt>
                {li === 0 && late.length > 0 && (
                  <Press onPress={replanLate} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Xếp lại ${late.length} việc trễ`}>
                    <Txt v="label" color={t.accentText}>Xếp lại</Txt>
                  </Press>
                )}
                {li === 1 && (
                  <Press onPress={() => router.navigate('/')} hitSlop={10} accessibilityRole="link">
                    <Txt v="label" color={t.accentText}>
                      Mở lịch
                    </Txt>
                  </Press>
                )}
              </View>
              {(li === 0 && !showAllLate ? list.slice(0, OVERDUE_SHOWN) : list).map((x) => {
                const on = x.repeat === 'none' && x.date ? x.date : today;
                return (
                <View key={x.id} style={st.row}>
                  <Press style={st.rowMain} onPress={() => setOpenId({ id: x.id, date: on })} accessibilityRole="button">
                    {/* Start over end, stacked: "17:30 -" / "18:15" used to break mid-range in the narrow column. */}
                    <Txt v="mono" style={{ width: 56, textAlign: 'center' }}>
                      {x.start === null ? 'Chưa\ncó giờ' : x.duration ? `${fmtTime(x.start)}\n–\n${fmtTime(x.start + x.duration)}` : fmtTime(x.start)}
                    </Txt>
                    <View style={{ flex: 1 }}>
                      <Txt v="title" numberOfLines={1}>{x.title}</Txt>
                      {on !== today && <Txt v="caption" color={t.danger}>Từ {fmtDate(on).slice(0, 5)}</Txt>}
                    </View>
                  </Press>
                  <CheckCircle done={false} color={x.color} onPress={() => toggleDone(x, on)} size={26} label={x.title} />
                </View>
                );
              })}
              {li === 0 && list.length > OVERDUE_SHOWN && (
                <Press onPress={() => setShowAllLate((v) => !v)} style={st.moreLate} accessibilityRole="button">
                  <Txt v="label" color={t.accentText}>{showAllLate ? 'Thu gọn' : `+${list.length - OVERDUE_SHOWN} việc quá hạn khác`}</Txt>
                </Press>
              )}
            </View>
          ),
        )}

        <View style={st.sectionHead}>
          <View style={{ flex: 1 }}>
            <Txt v="h2">Hộp chờ · chưa xếp ngày</Txt>
            <Txt v="caption">{inbox.length ? `${inbox.length} việc chưa gắn ngày. Bấm "Xếp lịch" khi bạn sẵn sàng.` : 'Ghi nhanh việc cần làm, xếp ngày sau.'}</Txt>
          </View>
        </View>
        {/* No separate "Thêm" here: the tab bar's + already adds tasks. */}
        {inbox.length === 0 ? (
          <Press onPress={() => router.push('/task')} style={st.inboxEmpty} accessibilityRole="button" accessibilityLabel="Thêm việc vào hộp chờ">
            <Icon name="plus" size={18} color={t.accentText} />
            <Txt v="sub" style={{ flex: 1 }}>Chưa có việc nào đang chờ.</Txt>
            <Txt v="label" color={t.accentText}>Thêm việc</Txt>
          </Press>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + 12} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingLeft: 20, paddingRight: 20 }} style={{ marginHorizontal: -20 }}>
            {inbox.map((x) => (
              // The card's tap target sits behind its content as a sibling of the schedule button:
              // a button inside a button is invalid on web and confuses screen readers.
              <View key={x.id} style={[st.inboxCard, { width: cardW,  backgroundColor: mix(x.color, t.surface, t.dark ? 0.18 : 0.12) }]}>
                <Press style={StyleSheet.absoluteFill} onPress={() => setOpenId({ id: x.id, date: null })} accessibilityRole="button" accessibilityLabel={x.title} />
                <View pointerEvents="none" style={{ flex: 1 }}>
                  <Icon name={x.icon} size={26} color={taskInk(x.color, t)} />
                  <Txt v="title" numberOfLines={2} style={{ marginTop: 'auto' }}>
                    {x.title}
                  </Txt>
                </View>
                <View style={st.inboxFoot} pointerEvents="box-none">
                  <Txt v="caption" style={{ flex: 1 }}>{x.duration ? fmtDur(x.duration) : 'Chưa ước lượng'}</Txt>
                  <Press
                    hitSlop={10}
                    style={st.schedule}
                    accessibilityRole="button"
                    accessibilityLabel={`Xếp lịch ${x.title}`}
                    onPress={() => router.push({ pathname: '/task', params: { id: x.id, schedule: '1' } })}>
                    <Txt v="caption" color={t.text}>Xếp lịch</Txt>
                  </Press>
                </View>
              </View>
            ))}
          </ScrollView>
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
  moreLate: { alignSelf: 'flex-start', paddingVertical: 4 },
  root: { flex: 1, backgroundColor: t.bg },
  // Bottom room for the floating Nếp AI bubble.
  scroll: { padding: 20, paddingBottom: 112, gap: 20 },
  // Dimmed in dark mode: a full-strength lime block glared over the dark page.
  hero: { backgroundColor: t.accent, borderRadius: R.card, padding: 20 },
  heroHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 4, marginBottom: 8 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 48, borderRadius: R.full, flexShrink: 1 },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  remaining: { marginTop: 12 },
  heroNext: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, paddingTop: 14, minHeight: 48, borderTopWidth: 1 },
  streakInfo: { gap: 16 },
  streakClose: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  inboxCard: { height: 150, borderRadius: R.card, padding: 16 },
  inboxFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  wrapped: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: R.card },
  inboxEmpty: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: R.card, backgroundColor: t.surface },
  schedule: { paddingHorizontal: 10, height: 30, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
}));
