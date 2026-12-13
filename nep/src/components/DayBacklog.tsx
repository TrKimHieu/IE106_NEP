import { useTour, useTourTarget } from './tour/session';
import { View } from 'react-native';

import { isDone } from '@/store';
import type { Task } from '@/store/types';
import { R, makeStyles, taskInk, useTheme } from '@/lib/theme';
import { fmtDur } from '@/lib/time';

import { Icon } from './Icon';
import { CheckCircle, Press, Txt } from './ui';

export function DayBacklog({ tasks, date, onOpen, onSchedule, onToggle }: {
  tasks: Task[]; date: string; onOpen: (task: Task) => void; onSchedule: (task: Task) => void; onToggle: (task: Task) => void;
}) {
  const st = useSt();
  const t = useTheme();
  const tour = useTour();
  const sample = useTourTarget('calendar.sample');
  if (!tasks.length) return null;
  return (
    <View style={st.card}>
      <View style={st.heading}><Txt v="h2" accessibilityRole="header">Chưa có giờ</Txt><Txt v="mono">{tasks.length} việc</Txt></View>
      {tasks.map((task) => {
        const done = isDone(task, date);
        return <View key={task.id} ref={task.id === 'tour-example-done' ? sample : undefined} collapsable={false} style={st.row}>
          <CheckCircle tourTarget={tour?.run?.taskId === task.id ? 'task.done' : undefined} done={done} color={task.color} label={task.title} size={24} onPress={() => onToggle(task)} />
          <Press style={st.main} accessibilityRole="button" accessibilityLabel={`Chi tiết ${task.title}, chưa có giờ`} onPress={() => onOpen(task)}>
            <Icon name={task.icon} color={taskInk(task.color, t)} size={20} />
            <View style={{ flex: 1, gap: 3 }}><Txt v="label" style={done && { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub }}>{task.title}</Txt>
              {task.duration > 0 && <Txt v="caption">{fmtDur(task.duration)} dự kiến</Txt>}
            </View>
          </Press>
          <Press style={st.schedule} onPress={() => onSchedule(task)} accessibilityRole="button" accessibilityLabel={`Đặt giờ cho ${task.title}`}><Txt v="sub" color={t.accentText}>Đặt giờ</Txt></Press>
        </View>;
      })}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  card: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, marginHorizontal: 12, marginBottom: 18, gap: 8 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 8 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingVertical: 6 },
  schedule: { minHeight: 48, minWidth: 56, justifyContent: 'center', alignItems: 'center' },
}));
