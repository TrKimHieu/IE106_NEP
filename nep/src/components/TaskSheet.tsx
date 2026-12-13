import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useFocusTimer } from './FocusTimer';
import { useTour } from './tour/session';
import { Spotlight } from './tour/Spotlight';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isDone, useStore } from '@/store';
import type { Task } from '@/store/types';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { fmtDate, fmtDur, fmtRange, repeatLabel, todayKey } from '@/lib/time';

import { useTaskActions } from './Feedback';
import { Icon, type IconName } from './Icon';
import { Button, IconBubble, Pill, Press, Selection, Sheet, SubtaskMark, Txt } from './ui';

/** Detail sheet shown when tapping a task anywhere in the app. */
export function TaskSheet({ task, date, onClose, tourDetails }: { task: Task | null; date: string | null; onClose: () => void; tourDetails?: boolean }) {
  const { dispatch } = useStore();
  const { toggleDone, remove } = useTaskActions();
  const focus = useFocusTimer();
  const tour = useTour();
  const t = useTheme();
  const st = useSt();
  const { right } = useSafeAreaInsets();
  // Tertiary and destructive actions live behind the kebab (Hick's law), top corner (out of the thumb's easy reach).
  const [menu, setMenu] = useState(false);
  if (!task) return <Sheet visible={false} onClose={onClose}>{null}</Sheet>;

  const done = date ? isDone(task, date) : task.doneDates.length > 0;
  const inInbox = task.date === null;
  const start = task.start ?? 0;
  const when = inInbox
    ? `Hộp chờ${task.duration ? `, ${fmtDur(task.duration)}` : ''}`
    : `${task.repeat === 'daily' ? repeatLabel(task) : fmtDate(task.date!)}, ${task.start === null ? 'Chưa có giờ' : fmtRange(start, task.duration)}`;
  const subDone = task.subtasks.filter((s) => s.done).length;

  const close = (fn?: () => void) => {
    setMenu(false);
    onClose();
    // Let the Modal finish dismissing before navigating (iOS refuses to present during a dismiss).
    if (fn) setTimeout(fn, 280);
  };

  const overflow: { icon: IconName; label: string; onPress: () => void; danger?: boolean; hidden?: boolean }[] = [
    { icon: 'copy', label: 'Nhân bản', onPress: () => close(() => dispatch({ type: 'duplicate', id: task.id })) },
    { icon: 'trash', label: 'Xóa', danger: true, hidden: !!task.kind, onPress: () => close(() => remove(task)) },
  ];

  return (
    <Sheet lockDismiss={tourDetails} overlay={tourDetails && <Spotlight surface="detail" onSkip={onClose} />} visible onClose={() => {
      if (menu) setMenu(false);
      else if (tourDetails) { onClose(); tour?.finish(); }
      else close();
    }} handleColor={task.color}>
      <ScrollView bounces={false} style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
        <View style={st.head}>
          <IconBubble icon={task.icon} color={task.color} filled size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt v="mono">{when}</Txt>
            <Txt v="h1" style={done && { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub }}>
              {task.title}
            </Txt>
            {task.repeat === 'daily' && (
              <View style={{ flexDirection: 'row' }}>
                <Pill icon="repeat">Lặp: {repeatLabel(task).toLowerCase()}</Pill>
              </View>
            )}
          </View>
          <Press
            onPress={() => setMenu((m) => !m)}
            style={st.kebab}
            accessibilityRole="button"
            accessibilityState={{ expanded: menu }}
            accessibilityLabel="Thao tác khác">
            {menu && <Selection color={t.chip} radius={R.full} />}
            <Icon name="more" size={22} color={t.text} />
          </Press>
        </View>

        {!!task.notes && <Txt style={st.notes}>{task.notes}</Txt>}

        {task.subtasks.length > 0 && (
          <View style={st.subs}>
            <Txt v="caption" style={{ marginBottom: 4 }}>
              Việc con {subDone}/{task.subtasks.length}
            </Txt>
            {task.subtasks.map((s) => (
              <View key={s.id}>
              <Press
                style={st.subRow}
                onPress={() => dispatch({ type: 'toggleSubtask', id: task.id, subId: s.id })}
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

        {!inInbox && task.start === null && <Button label="Đặt giờ" icon="calendarEdit" variant="surface" style={{ marginTop: 22 }}
          onPress={() => close(() => router.push({ pathname: '/task', params: { id: task.id, date: date ?? task.date ?? todayKey(), schedule: '1' } }))} />}
        {!inInbox && task.start !== null && !done && task.duration > 0 && (
          <Button
            label="Bắt đầu tập trung"
            icon="timer"
            variant="surface"
            style={{ marginTop: 22 }}
            onPress={() => close(() => focus.start(task, date ?? todayKey()))}
          />
        )}
        <Button
          label="Sửa tác vụ"
          icon="pencil"
          variant="surface"
          style={{ marginTop: !inInbox && !done && task.duration > 0 ? 10 : 22 }}
          onPress={() => close(() => router.push({ pathname: '/task', params: { id: task.id, date: date ?? '' } }))}
        />
        <Button
          label={inInbox ? 'Xếp vào lịch' : done ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong'}
          icon={inInbox ? 'calendarEdit' : 'checkCircle'}
          variant={done && !inInbox ? 'surface' : 'solid'}
          style={{ marginTop: 10 }}
          onPress={() =>
            inInbox
              ? close(() => router.push({ pathname: '/task', params: { id: task.id, schedule: '1' } }))
              : close(() => toggleDone(task, date ?? todayKey()))
          }
        />
      </ScrollView>
      {tourDetails && <Button tourTarget="search.closeDetail" label="Đóng chi tiết" onPress={onClose} />}
      {menu && (
        <View style={st.popup} pointerEvents="box-none">
          <Press style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} accessibilityRole="button" accessibilityLabel="Đóng menu tác vụ" />
          <Animated.View entering={layoutAnim(ZoomIn.duration(TIMING.fast.duration).easing(EASE_OUT))} style={[st.menu, { right: Math.max(20, right) }]} accessibilityViewIsModal>
            {overflow.filter((action) => !action.hidden).map((action, index) => (
              <Press key={action.label} style={[st.menuItem, index > 0 && st.menuLine]} onPress={action.onPress}
                accessibilityRole="button" accessibilityLabel={`${action.label} tác vụ`}>
                <Icon name={action.icon} size={20} color={action.danger ? t.danger : t.text} />
                <Txt v="label" color={action.danger ? t.danger : t.text}>{action.label}</Txt>
              </Press>
            ))}
          </Animated.View>
        </View>
      )}
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingBottom: 6 },
  notes: { marginTop: 16 },
  subs: { marginTop: 18, backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 12 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  kebab: { width: 48, height: 48, borderRadius: R.full, alignItems: 'center', justifyContent: 'center', marginTop: -6 },
  popup: { ...StyleSheet.absoluteFill, zIndex: 10 },
  menu: { position: 'absolute', top: 57, minWidth: 164, maxWidth: '80%', backgroundColor: t.raised, borderRadius: R.control, paddingHorizontal: 14, elevation: 6, boxShadow: '0 5px 20px #0003' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  menuLine: { borderTopWidth: 1, borderTopColor: t.line },
}));
