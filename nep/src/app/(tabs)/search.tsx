import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { TaskSheet } from '@/components/TaskSheet';
import { IconBubble, Press, Selection, Txt } from '@/components/ui';
import { useStore } from '@/store';
import type { Task } from '@/store/types';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { fmtDateLong, fmtDur, fmtRange, fmtTime, todayKey } from '@/lib/time';

type Filter = 'all' | 'today' | 'upcoming' | 'past' | 'inbox' | 'done';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'today', label: 'Hôm nay' },
  { key: 'upcoming', label: 'Sắp tới' },
  { key: 'past', label: 'Đã qua' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'done', label: 'Đã xong' },
];

/** Accent-insensitive, so "hoc" finds "Học". */
function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

function taskDone(t: Task, today: string) {
  return t.repeat === 'daily' ? t.doneDates.includes(today) : t.doneDates.length > 0;
}

/** Where a task lives, for grouping: Inbox, daily, or its date. */
function groupKey(t: Task) {
  return t.date === null ? 'inbox' : t.repeat === 'daily' ? 'daily' : t.date;
}

function groupLabel(k: string) {
  return k === 'inbox' ? 'Inbox' : k === 'daily' ? 'Mỗi ngày' : fmtDateLong(k);
}

export default function SearchScreen() {
  const { tasks } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<{ id: string; date: string | null } | null>(null);
  const today = todayKey();
  const q = norm(query.trim());

  const groups = useMemo(() => {
    const hits = tasks.filter((x) => {
      if (q) {
        const hay = norm([x.title, x.notes, ...x.subtasks.map((s) => s.title)].join(' '));
        if (!hay.includes(q)) return false;
      }
      switch (filter) {
        case 'today':
          return x.date !== null && (x.date === today || (x.repeat === 'daily' && x.date <= today));
        case 'upcoming':
          return x.date !== null && x.repeat === 'none' && x.date > today;
        case 'past':
          return x.date !== null && x.repeat === 'none' && x.date < today;
        case 'inbox':
          return x.date === null;
        case 'done':
          return taskDone(x, today);
        default:
          return true;
      }
    });
    const map = new Map<string, Task[]>();
    for (const x of hits) {
      const k = groupKey(x);
      map.set(k, [...(map.get(k) ?? []), x]);
    }
    // Inbox first, then daily, then dates from today onwards, then the past (most recent first).
    const rank = (k: string) => (k === 'inbox' ? 0 : k === 'daily' ? 1 : k >= today ? 2 : 3);
    return [...map.entries()]
      .sort(([a], [b]) => rank(a) - rank(b) || (rank(a) === 3 ? b.localeCompare(a) : a.localeCompare(b)))
      .map(([k, items]) => ({ key: k, items: items.sort((x, y) => (x.start ?? 0) - (y.start ?? 0)) }));
  }, [tasks, q, filter, today]);

  const count = groups.reduce((n, g) => n + g.items.length, 0);

  /** Underline the matched part of the title (matching ignores accents, so slice by index). */
  const highlight = (text: string) => {
    const i = q ? norm(text).indexOf(q) : -1;
    if (i < 0) return text;
    return (
      <>
        {text.slice(0, i)}
        <Text style={{ backgroundColor: t.accentSoft, fontFamily: F.bold }}>{text.slice(i, i + q.length)}</Text>
        {text.slice(i + q.length)}
      </>
    );
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <Txt v="display" style={st.h1} accessibilityRole="header">
        Tìm kiếm
      </Txt>
      <View style={[st.search, focused && { borderColor: t.text }]}>
        <Icon name="search" size={20} color={t.sub} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Tên việc, ghi chú, việc con"
          placeholderTextColor={t.sub}
          style={st.input}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Tìm task"
        />
        {!!query && (
          <Press onPress={() => setQuery('')} hitSlop={15} accessibilityRole="button" accessibilityLabel="Xóa ô tìm kiếm">
            <Icon name="close" size={18} color={t.sub} />
          </Press>
        )}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          {FILTERS.map((f) => {
            const sel = f.key === filter;
            return (
              <Press key={f.key} onPress={() => setFilter(f.key)} style={st.chip} hitSlop={{ top: 5, bottom: 5 }} accessibilityRole="button" accessibilityState={{ selected: sel }}>
                {sel && <Selection color={t.accent} radius={R.full} />}
                <Text style={[st.chipText, sel && { color: t.onAccent }]}>{f.label}</Text>
              </Press>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={st.results} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Txt v="caption">{count} kết quả</Txt>
        {count === 0 && (
          <View style={st.empty}>
            <View style={st.emptyMark}>
              <Icon name="search" size={30} color={t.onAccent} />
            </View>
            <Txt v="h2" style={{ textAlign: 'center' }}>
              {q ? `Không có kết quả cho “${query.trim()}”` : 'Không có task'}
            </Txt>
          </View>
        )}
        {groups.map((g) => (
          <View key={g.key}>
            <Txt v="label" color={t.sub} style={st.group}>
              {groupLabel(g.key)}
            </Txt>
            <View style={st.card}>
              {g.items.map((x, i) => {
                const noteHit = q && !norm(x.title).includes(q) ? [x.notes, ...x.subtasks.map((s) => s.title)].find((s) => norm(s).includes(q)) : null;
                const done = taskDone(x, today);
                return (
                  <Press
                    key={x.id}
                    style={[st.row, i > 0 && st.rowLine]}
                    accessibilityRole="button"
                    onPress={() => setOpen({ id: x.id, date: x.date === null ? null : x.repeat === 'daily' ? today : x.date })}>
                    <View style={{ opacity: done ? 0.45 : 1 }}>
                      <IconBubble icon={x.icon} color={x.color} filled size={40} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt v="title" style={done && st.done} numberOfLines={1}>
                        {highlight(x.title)}
                      </Txt>
                      <Txt v="mono" numberOfLines={1}>
                        {x.date === null ? fmtDur(x.duration) : x.duration ? fmtRange(x.start ?? 0, x.duration) : fmtTime(x.start ?? 0)}
                        {noteHit ? `  “${noteHit}”` : ''}
                      </Txt>
                    </View>
                    <Icon name="chevronRight" size={18} color={t.sub} />
                  </Press>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      <TaskSheet task={tasks.find((x) => x.id === open?.id) ?? null} date={open?.date ?? null} onClose={() => setOpen(null)} />
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  h1: { paddingHorizontal: 20, paddingTop: 14 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: t.surface,
    borderRadius: R.control,
    borderWidth: 1.5,
    borderColor: t.line,
    marginHorizontal: 20,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 54,
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 17, color: t.text },
  chips: { gap: 8, paddingHorizontal: 20, paddingVertical: 14 },
  chip: { paddingHorizontal: 16, height: 38, borderRadius: R.full, backgroundColor: t.surface, justifyContent: 'center' },
  chipText: { fontFamily: F.semibold, fontSize: 14, color: t.text },
  results: { paddingHorizontal: 20, paddingBottom: 30 },
  group: { marginTop: 18, marginBottom: 8 },
  card: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: t.line },
  done: { textDecorationLine: 'line-through', color: t.sub },
  empty: { alignItems: 'center', paddingTop: 50, gap: 8, paddingHorizontal: 20 },
  emptyMark: { width: 64, height: 64, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
}));
