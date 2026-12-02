import { backOrReplace } from '@/lib/navigation';
import { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { TaskSheet } from '@/components/TaskSheet';
import { useTaskActions } from '@/components/Feedback';
import { CheckCircle, IconBubble, Press, Selection, Txt } from '@/components/ui';
import { occursOn, useStore } from '@/store';
import { tagCounts } from '@/lib/tags';
import type { Task } from '@/store/types';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { F, R, makeStyles, useTheme } from '@/lib/theme';
import { addDays, fmtDateLong, fmtRange, fmtTime, repeatLabel, todayKey } from '@/lib/time';

type Filter = 'all' | 'today' | 'upcoming' | 'past' | 'inbox' | 'done';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'today', label: 'Hôm nay' },
  { key: 'upcoming', label: '7 ngày tới' },
  { key: 'past', label: 'Đã qua' },
  { key: 'inbox', label: 'Hộp chờ' },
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
  return t.date === null ? 'inbox' : t.repeat === 'daily' ? `daily:${repeatLabel(t)}` : t.date;
}

function groupLabel(k: string) {
  if (k.startsWith('daily:')) return k === 'daily:Hằng ngày' ? 'Mỗi ngày' : `Lặp ${k.slice(6)}`;
  return k === 'inbox' ? 'Hộp chờ' : k === 'today' ? 'Hôm nay' : fmtDateLong(k);
}

/**
 * Accent-insensitive match on the ORIGINAL string, so highlight slices line up
 * with what the user typed. Mirrors `norm` (NFD + strip marks + lowercase + đ→d)
 * but keeps original character indices for slicing.
 */
function accentChars(s: string): { ch: string; orig: number; len: number }[] {
  const out: { ch: string; orig: number; len: number }[] = [];
  let oi = 0;
  for (const c of s) {
    const cleaned = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');
    if (cleaned) out.push({ ch: cleaned, orig: oi, len: c.length });
    oi += c.length;
  }
  return out;
}

function accentMatch(text: string, q: string): { index: number; length: number } | null {
  if (!q) return null;
  const qt = accentChars(text);
  const qs = accentChars(q);
  const n = qs.length;
  outer: for (let i = 0; i + n <= qt.length; i++) {
    for (let k = 0; k < n; k++) {
      if (qt[i + k].ch !== qs[k].ch) continue outer;
    }
    const last = qt[i + n - 1];
    return { index: qt[i].orig, length: last.orig + last.len - qt[i].orig };
  }
  return null;
}

export default function SearchScreen() {
  const { tasks, settings } = useStore();
  const { toggleDone } = useTaskActions();
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  const t = useTheme();
  const st = useSt();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [tag, setTag] = useState<string | null>(null);
  const tagChips = useMemo(() => tagCounts(tasks, settings.tags).filter((c) => c.count > 0), [tasks, settings.tags]);
  const [open, setOpen] = useState<{ id: string; date: string | null } | null>(null);
  const today = todayKey();
  const q = norm(query.trim());

  const groups = useMemo(() => {
    const hits = tasks.filter((x) => {
      if (tag && x.tag !== tag) return false;
      if (q) {
        const hay = norm([x.title, x.notes, ...x.subtasks.flatMap((s) => [s.title, s.notes ?? ''])].join(' '));
        if (!hay.includes(q)) return false;
      }
      switch (filter) {
        case 'today':
          return occursOn(x, today);
        case 'upcoming':
          return x.date !== null && x.repeat === 'none' && x.date > today && x.date <= addDays(today, 7);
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
      // "Hôm nay" is one timeline: daily and dated tasks share one list sorted by time.
      const k = filter === 'today' ? 'today' : groupKey(x);
      map.set(k, [...(map.get(k) ?? []), x]);
    }
    // Inbox first, then daily, then dates from today onwards, then the past (most recent first).
    const rank = (k: string) => (k === 'inbox' ? 0 : k.startsWith('daily:') ? 1 : k >= today ? 2 : 3);
    return [...map.entries()]
      .sort(([a], [b]) => rank(a) - rank(b) || (rank(a) === 3 ? b.localeCompare(a) : a.localeCompare(b)))
      .map(([k, items]) => ({ key: k, items: items.sort((x, y) => (x.start ?? 1440) - (y.start ?? 1440)) }));
  }, [tasks, q, filter, today, tag]);

  const count = groups.reduce((n, g) => n + g.items.length, 0);

  /** Underline the matched part of the title (matching ignores accents, so marks are folded). */
  const highlight = (text: string) => {
    const m = accentMatch(text, q);
    if (!m) return text;
    const { index, length } = m;
    return (
      <>
        {text.slice(0, index)}
        <Text style={{ backgroundColor: t.accentSoft, fontFamily: F.bold }}>{text.slice(index, index + length)}</Text>
        {text.slice(index + length)}
      </>
    );
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      <View style={[st.h1, st.column, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
        <Press onPress={() => backOrReplace('/')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={26} color={t.text} />
        </Press>
        <Txt v="display" accessibilityRole="header">Tìm kiếm</Txt>
      </View>
      <View style={[st.column, st.chrome]}>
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
            accessibilityLabel="Tìm tác vụ"
          />
          {!!query && (
            <Press onPress={() => setQuery('')} hitSlop={15} accessibilityRole="button" accessibilityLabel="Xóa ô tìm kiếm">
              <Icon name="close" size={18} color={t.sub} />
            </Press>
          )}
        </View>
      </View>

      <View style={st.column}>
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
        {tagChips.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            {tagChips.map((c) => {
              const sel = c.tag === tag;
              return (
                <Press key={c.tag} onPress={() => setTag(sel ? null : c.tag)} style={st.chip} hitSlop={{ top: 5, bottom: 5 }} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={`Nhãn ${c.tag}, ${c.count} việc`}>
                  {sel && <Selection color={t.accentSoft} radius={R.full} />}
                  <Text style={st.chipText}>{c.tag} · {c.count}</Text>
                </Press>
              );
            })}
          </ScrollView>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[st.results, st.column]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {!!q && <Txt v="caption">{count} kết quả</Txt>}
        {count === 0 && (
          <View style={st.empty}>
            <View style={st.emptyMark}>
              <Icon name="search" size={30} color={t.onAccent} />
            </View>
            <Txt v="h2" style={{ textAlign: 'center' }}>
              {q ? `Không có kết quả cho “${query.trim()}”` : 'Không có tác vụ'}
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
                const noteHit = q && !norm(x.title).includes(q) ? [x.notes, ...x.subtasks.flatMap((s) => [s.title, s.notes ?? ''])].find((s) => norm(s).includes(q)) : null;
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
                        {x.start === null ? x.date === null ? 'Chưa gán ngày' : 'Chưa có giờ' : x.duration ? fmtRange(x.start, x.duration) : fmtTime(x.start)}
                        {noteHit ? `  “${noteHit}”` : ''}
                      </Txt>
                    </View>
                    {x.date === null ? (
                      <Icon name="chevronRight" size={18} color={t.sub} />
                    ) : (
                      <CheckCircle done={done} color={x.color} size={26} label={x.title}
                        onPress={() => toggleDone(x, x.repeat === 'daily' ? today : x.date!)} />
                    )}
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
  // Header, search field, filter chips and results share one reading column on
  // wide screens; on a phone the max width never binds.
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  chrome: { paddingHorizontal: 20 },
  h1: { paddingHorizontal: 20, paddingTop: 14 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: t.surface,
    borderRadius: R.control,
    borderWidth: 1.5,
    borderColor: t.line,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 54,
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 17, color: t.text },
  chips: { gap: 6, paddingHorizontal: 20, paddingVertical: 14 },
  chip: { paddingHorizontal: 12, height: 38, borderRadius: R.full, backgroundColor: t.surface, justifyContent: 'center' },
  chipText: { fontFamily: F.semibold, fontSize: 14, color: t.text },
  results: { paddingHorizontal: 20, paddingBottom: 30 },
  group: { marginTop: 18, marginBottom: 8 },
  card: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: t.line },
  done: { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub },
  empty: { alignItems: 'center', paddingTop: 50, gap: 8, paddingHorizontal: 20 },
  emptyMark: { width: 64, height: 64, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
}));
