import { Input } from '@/components/Input';
import { useTour, useTourTarget } from '@/components/tour/session';
import { Spotlight } from '@/components/tour/Spotlight';
import { STEPS, type TourTargetId } from '@/components/tour/steps';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, Text, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ICON_GROUPS, Icon, type IconName } from '@/components/Icon';
import { useFeedback } from '@/components/Feedback';
import { confirm } from '@/lib/confirm';
import { IconPicker } from '@/components/IconPicker';
import { ColorRow, DateChips, DurationPicker, ReminderPicker, RepeatPicker, StartClock, TagPicker } from '@/components/task-editor/FormPickers';
import { Button, Press, SectionTitle, Sheet, SubtaskMark, Txt } from '@/components/ui';
import { useKeyboardHeight } from '@/lib/keyboard';
import { editFuture, editOccurrence } from '@/lib/series';
import { validateTaskDraft } from '@/lib/taskDraft';
import { tasksOn, useStore } from '@/store';
import { uid } from '@/store/seed';
import type { Subtask, Task } from '@/store/types';
import { F, R, makeStyles, onAccent, taskInk, textFill, useTheme } from '@/lib/theme';
import { fmtDate, fmtDateLong, fmtDur, fmtRange, nextSlot, nowMinutes, todayKey } from '@/lib/time';

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

/** Guess an icon from the title while the user types. */
function guessIcon(title: string): IconName | null {
  const words = normalize(title).split(/\s+/).filter((w) => w.length >= 2);
  for (const g of ICON_GROUPS)
    for (const i of g.icons) {
      const kw = normalize(i.kw).split(' ');
      if (words.some((w) => kw.includes(w))) return i.name;
    }
  return null;
}

export default function TaskEditor() {
  const tour = useTour();
  const [practicing] = useState(() => !!tour?.run);
  const titleTarget = useTourTarget('task.name');
  const target = tour?.run && STEPS[tour.run.index].target[0];
  const t = useTheme();
  const st = useSt();
  const p = useLocalSearchParams<{ id?: string; date?: string; inbox?: string; schedule?: string }>();
  const { tasks, settings, dispatch, setViewDate } = useStore();
  const { toast } = useFeedback();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const existing = tasks.find((t) => t.id === p.id);
  const scheduling = !!existing && p.schedule === '1';
  const mode: 'new' | 'edit' | 'schedule' = !existing ? 'new' : scheduling ? 'schedule' : 'edit';
  const baseDate = p.date || todayKey();

  const [step, setStep] = useState<'what' | 'form'>(mode === 'new' ? 'what' : 'form');
  const [title, setTitle] = useState(existing?.title ?? '');
  const hasTitle = title.trim().length > 0;
  const [icon, setIcon] = useState<IconName>(existing?.icon ?? 'at');
  const iconTouched = useRef(!!existing);
  const [color, setColor] = useState(existing?.color ?? settings.accent);
  const [tag, setTag] = useState(existing?.tag ?? 'Cá nhân');
  const [seriesPatch, setSeriesPatch] = useState<(Partial<Task> & { date: string | null }) | null>(null);
  const [date, setDate] = useState<string | null>(
    scheduling ? baseDate : existing ? existing.date : practicing || p.inbox === '1' ? null : baseDate,
  );
  const [dateTouched, setDateTouched] = useState(false);
  const [start, setStart] = useState<number | null>(
    existing ? existing.start : practicing ? null : nextSlot(baseDate === todayKey() ? nowMinutes() : 9 * 60),
  );
  const [duration, setDuration] = useState(existing?.duration ?? 15);
  const [repeat, setRepeat] = useState<Task['repeat']>(existing?.repeat ?? 'none');
  const [repeatDays, setRepeatDays] = useState(existing?.days ? [...existing.days] : undefined);
  const [remindBefore, setRemindBefore] = useState(existing?.remindBefore);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [subtasks, setSubtasks] = useState<Subtask[]>(existing?.subtasks ?? []);
  const [newSub, setNewSub] = useState('');
  const [sheet, setSheet] = useState<null | 'icon'>(null);
  const [byEnd, setByEnd] = useState(false);
  const clashes = useMemo(() => {
    if (date === null || start === null) return [];
    const end = start + Math.max(duration, 1);
    return tasksOn(tasks, date).filter((o) => o.id !== existing?.id && o.start! < end && start < o.start! + Math.max(o.duration, 1));
  }, [tasks, date, start, duration, existing?.id]);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const positions = useRef<Partial<Record<TourTargetId, number>>>({});
  const clockTarget = useTourTarget('task.clock');
  const repeatTarget = useTourTarget('task.repeat');
  const tagsTarget = useTourTarget('task.tags');
  const colorTarget = useTourTarget('task.color');
  const detailsTarget = useTourTarget('task.details');
  const getTourTarget = tour?.getTarget;
  useEffect(() => {
    if (!target) return;
    const reveal = () => {
      const y = positions.current[target];
      if (y === undefined) return;
      const node = Platform.OS === 'web' ? getTourTarget?.(target) as unknown as HTMLElement | undefined : undefined;
      if (node?.scrollIntoView) node.scrollIntoView({ block: 'center', inline: 'nearest' });
      else scrollRef.current?.scrollTo({ y, animated: false });
    };
    const frame = requestAnimationFrame(reveal);
    const settle = setTimeout(reveal, 180);
    return () => { cancelAnimationFrame(frame); clearTimeout(settle); };
  }, [getTourTarget, target]);
  const revealRepeat = useRef(false);
  const addSub = () => {
    if (!newSub.trim()) return;
    setSubtasks((xs) => [...xs, { id: uid(), title: newSub.trim(), done: false }]);
    setNewSub('');
  };

  const isAnchor = !!existing?.kind;
  const ink = taskInk(color, t);
  const titleRef = useRef<TextInputInstance>(null);
  const [saved, setSaved] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [discardAction, setDiscardAction] = useState<{ repeat: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);
  const [baseline] = useState(() => JSON.stringify({ title, icon, color, tag, date, start, duration, repeat, repeatDays, remindBefore, notes, subtasks }));
  const dirty = !!newSub.trim() || baseline !== JSON.stringify({ title, icon, color, tag, date, start, duration, repeat, repeatDays, remindBefore, notes, subtasks });
  const leave = () => { if (practicing) return; if (router.canGoBack()) router.back(); else router.replace('/'); };
  usePreventRemove(dirty && !saved && !discarding && !practicing, ({ repeat }) => setDiscardAction({ repeat }));
  useEffect(() => { if (saved) { if (router.canGoBack()) router.back(); else router.replace('/'); } }, [saved]);

  // autoFocus fires before the modal transition ends on Android, so focus a bit later.
  useEffect(() => {
    if (mode !== 'new') return;
    const t = setTimeout(() => titleRef.current?.focus(), 400);
    return () => clearTimeout(t);
  }, [mode]);
  const inInbox = date === null;

  const onTitle = (v: string) => {
    setTitle(v);
    if (!iconTouched.current) {
      const g = guessIcon(v);
      if (g) setIcon(g);
    }
  };

  const save = () => {
    if (!title.trim() || saving.current) return;
    // A daily task keeps its anchor date unless the user picked a new day.
    const keepDate = existing && existing.repeat === 'daily' && repeat === 'daily' && !dateTouched && date !== null;
    const data = {
      title: title.trim(),
      icon,
      color,
      tag,
      date: keepDate ? existing!.date : date,
      start: date === null ? null : start,
      duration,
      repeat: date === null ? 'none' : repeat,
      days: date === null || repeat === 'none' ? undefined : repeatDays,
      remindBefore,
      notes,
      subtasks: newSub.trim() ? [...subtasks, { id: uid(), title: newSub.trim(), done: false }] : subtasks,
    } satisfies Partial<Task>;
    const result = validateTaskDraft(data);
    if (!result.value) { setError(result.error!); return; }
    if (scheduling && (result.value.date === null || result.value.start === null)) { setError('Chọn giờ bắt đầu để thêm vào lịch.'); return; }
    // Editing one day of a repeating task: ask whether the change is for that day or the rest of the series.
    if (existing && existing.repeat === 'daily' && result.value.repeat === 'daily' && p.date && !scheduling && !seriesPatch) {
      Keyboard.dismiss();
      setSeriesPatch(result.value);
      return;
    }
    commit(result.value, 'all');
  };

  const commit = (value: Partial<Task> & { date: string | null }, scope: 'all' | 'one' | 'future') => {
    saving.current = true;
    Keyboard.dismiss();
    const occurrence = p.date!;
    const after = !existing ? null
      : scope === 'one' ? editOccurrence(existing, occurrence, { ...value, date: occurrence })
      : scope === 'future' ? editFuture(existing, occurrence, (({ date: _date, ...rest }) => rest)(value))
      : [{ ...existing, ...value }];
    if (existing && after) dispatch({ type: 'replaceTask', id: existing.id, tasks: after });
    else dispatch({ type: 'add', task: { id: uid(), doneDates: [], ...(value as Omit<Task, 'id' | 'doneDates'>) } });
    const savedDate = scope === 'all' ? value.date : occurrence;
    const day = savedDate && `${fmtDateLong(savedDate)} (${fmtDate(savedDate).slice(0, 5)})`;
    if (!practicing) toast({
      message: existing
        ? day ? `Đã cập nhật việc ${scope === 'future' ? 'từ' : 'cho'} ${day}` : 'Đã cập nhật việc trong Hộp chờ'
        : day ? `Đã lưu vào ${day}` : 'Đã lưu vào Hộp chờ',
      icon: 'checkCircle',
      color,
      action: existing && after ? { label: 'Hoàn tác', run: () => dispatch({ type: 'undoTaskEdit', before: existing, after }) }
        : savedDate === null ? undefined : { label: 'Xem', run: () => { setViewDate(savedDate); router.navigate('/'); } },
    });
    setSaved(true);
  };

  const header = mode === 'new' ? ['Tạo', 'việc'] : mode === 'edit' ? ['Sửa', 'việc'] : ['Xếp', 'lịch'];
  const topPad = Platform.OS === 'ios' ? 14 : insets.top + 8;

  const suggestions = useMemo(() => {
    const s0 = nextSlot(nowMinutes());
    return settings.quickTasks.filter((x) => x.title.trim()).map((x) => ({ ...x, start: s0 }));
  }, [settings.quickTasks]);
  const isQuick = settings.quickTasks.some((q) => q.title === title.trim());
  const saveQuick = () => dispatch({ type: 'settings', patch: { quickTasks: [...settings.quickTasks, { title: title.trim(), icon, duration, color, tag }] } });

  // Swipe down on the header closes the form; only the header, so picker wheels keep their own drags.
  const pulled = useSharedValue(false);
  const pullDown = usePanGesture({
    activeOffsetY: 12,
    failOffsetX: [-24, 24],
    onActivate: () => { 'worklet'; pulled.value = false; scheduleOnRN(Keyboard.dismiss); },
    onUpdate: (e) => {
      'worklet';
      if (!pulled.value && e.translationY > 80) { pulled.value = true; scheduleOnRN(leave); }
    },
  });

  return (
    // Taps that no control takes (empty space, labels) put the keyboard away.
    <View style={[st.root, { paddingTop: topPad }]} onStartShouldSetResponder={() => { if (!practicing) Keyboard.dismiss(); return false; }}>
      <GestureDetector gesture={pullDown}>
      <View style={st.top}>
        <View style={[st.grabber, { backgroundColor: t.line }]} />
        <Press onPress={leave} hitSlop={12} accessibilityRole="button" accessibilityLabel="Đóng form">
          <Icon name="close" size={26} color={t.text} />
        </Press>
        <Text style={st.heading}>
          {header[0]} <Text style={{ color: ink }}>{header[1]}</Text>
        </Text>
      </View>
      </GestureDetector>

      {/* The title stays put above the scrolling form, so scrolling never cuts it in half. */}
      <View style={st.titleWrap}>
        {step === 'what' && <SectionTitle>Tên</SectionTitle>}

        <View ref={titleTarget} collapsable={false} style={[st.titleRow, step === 'form' && { marginTop: 10 }]}>
          <Press style={st.iconBtn} onPress={() => setSheet('icon')} accessibilityLabel="Chọn icon">
            <Icon name={icon} size={30} color={ink} />
          </Press>
          <Input
            value={title}
            onChangeText={onTitle}
            placeholder="Tên việc"
            accessibilityLabel="Tên việc"
            placeholderTextColor={t.sub}
            focusFill="bare"
            style={[st.titleInput, { borderBottomColor: ink }]}
            underlineColorAndroid="transparent"
            ref={titleRef}
            editable={!practicing || target === 'task.name'}
            returnKeyType="next"
            onSubmitEditing={() => { if (hasTitle && (!practicing || target === 'task.name')) { Keyboard.dismiss(); setStep('form'); tour?.advance('task.next'); } }}
          />
        </View>
        {!hasTitle && (
          <Txt v="sub" accessibilityLiveRegion="polite" style={st.titleHint}>
            {step === 'what' ? 'Nhập tên tác vụ để tiếp tục.' : 'Nhập tên tác vụ để lưu.'}
          </Txt>
        )}
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={[st.scroll, { paddingBottom: 40 + kb }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>

        {step === 'what' ? (
          <View style={{ marginTop: 8, gap: 14 }}>
            {suggestions.map((sg) => (
              <Press
                key={sg.title}
                style={st.suggestion}
                accessibilityRole="button" accessibilityLabel={`Mẫu: ${sg.title}`}
                onPress={() => {
                  Keyboard.dismiss();
                  setTitle(sg.title);
                  setIcon(sg.icon);
                  setDuration(sg.duration);
                  setColor(sg.color);
                  if (sg.tag) setTag(sg.tag);
                  iconTouched.current = true;
                  setStep('form');
                }}>
                <Icon name={sg.icon} size={28} color={sg.color} />
                <View>
                  <Text style={st.sugTime}>
                    {inInbox ? fmtDur(sg.duration) : `Gợi ý ${fmtRange(sg.start, sg.duration)} (${fmtDur(sg.duration)})`}
                  </Text>
                  <Text style={st.sugTitle}>{sg.title}</Text>
                </View>
              </Press>
            ))}
            <Press style={st.editQuick} onPress={() => router.push('/quick-tasks')} accessibilityRole="button">
              <Icon name="pencil" size={18} color={ink} />
              <Text style={[st.inboxText, { color: ink }]}>Sửa tác vụ nhanh</Text>
            </Press>
          </View>
        ) : (
          <>
            {!isAnchor && (
              <>
                <SectionTitle>Ngày</SectionTitle>
                <View onLayout={(e) => { const y = e.nativeEvent.layout.y; positions.current['task.inbox'] = y; positions.current['task.returnToday'] = y; positions.current['task.pickDate'] = y; }}>
                  <DateChips date={date} color={color} onChange={(d) => {
                  setDate(d);
                  setDateTouched(true);
                  if (practicing && d === null) setStart(null);
                  if (!practicing && d !== null && start === null) setStart(nextSlot(d === todayKey() ? nowMinutes() : 9 * 60));
                }} />
                </View>
              </>
            )}

            {!inInbox && (
              <>
                <SectionTitle right={start !== null && <Text style={[st.range, { color: ink }]}>{fmtRange(start, duration)}</Text>}>Giờ bắt đầu</SectionTitle>
                {start === null ? (
                  <Press accessibilityRole="button" tourTarget="task.setTime" onPress={() => setStart(nextSlot(date === todayKey() ? nowMinutes() : 9 * 60))} style={st.addTime}>
                    <Text style={[st.inboxText, { color: ink }]}>+ Đặt giờ</Text>
                  </Press>
                ) : (
                  <View ref={clockTarget} collapsable={false} onLayout={(e) => { positions.current['task.clock'] = e.nativeEvent.layout.y; }}>
                    <StartClock tourPractice={target === 'task.clock'} value={start} color={color} onChange={(fn) => setStart((v) => (typeof fn === 'function' ? fn(v ?? 0) : fn))} />
                  </View>
                )}
                {clashes.length > 0 && (
                  <Text accessibilityRole="alert" style={[st.warn, { color: t.danger }]}>
                    Trùng giờ với: {clashes.map((o) => `${o.title} (${fmtRange(o.start!, o.duration)})`).join(', ')}
                  </Text>
                )}
              </>
            )}

            <SectionTitle right={!inInbox && start !== null && (
              <Press onPress={() => setByEnd((v) => !v)} hitSlop={10} accessibilityRole="button">
                <Text style={[st.range, { color: ink }]}>{byEnd ? 'Chọn thời lượng' : 'Chọn giờ kết thúc'}</Text>
              </Press>
            )}>{byEnd && start !== null && !inInbox ? 'Giờ kết thúc' : 'Thời lượng'}</SectionTitle>
            {byEnd && start !== null && !inInbox ? (
              // Ending at or before the start means the next day (overnight), at most 24 hours.
              <StartClock value={(start + duration) % 1440} color={color} onChange={(fn) => setDuration((d) => {
                const end = (start + d) % 1440;
                const next = typeof fn === 'function' ? fn(end) : fn;
                return (next - start + 1440) % 1440 || 1440;
              })} />
            ) : (
              <View onLayout={({ nativeEvent: { layout } }) => {
                positions.current['task.duration'] = layout.y;
                if (!revealRepeat.current) return;
                revealRepeat.current = false;
                scrollRef.current?.scrollTo({ y: layout.y, animated: true });
              }}>
                <DurationPicker
                  value={duration}
                  color={color}
                  onChange={setDuration}
                  onCustomOpen={() => { revealRepeat.current = !inInbox && !isAnchor; }}
                />
              </View>
            )}

            {!inInbox && !isAnchor && (
              <>
                <SectionTitle>Lặp lại</SectionTitle>
                <View ref={repeatTarget} collapsable={false} onLayout={(e) => { positions.current['task.repeat'] = e.nativeEvent.layout.y; }}>
                  <RepeatPicker repeat={repeat} days={repeatDays} date={date!} color={color}
                  onChange={(r, d) => { setRepeat(r); setRepeatDays(d); }} /></View>
              </>
            )}

            {!inInbox && !isAnchor && start !== null && (
              <>
                <SectionTitle>Nhắc nhở</SectionTitle>
                <ReminderPicker value={remindBefore} color={color} onChange={setRemindBefore} />
              </>
            )}

            <SectionTitle>Nhãn</SectionTitle>
            <View ref={tagsTarget} collapsable={false} onLayout={(e) => { positions.current['task.tags'] = e.nativeEvent.layout.y; }}>
              <TagPicker value={tag} tags={settings.tags} color={color} onChange={setTag} onAdd={(name) => dispatch({ type: 'addTag', name })} />
            </View>

            <SectionTitle>Màu</SectionTitle>
            <View ref={colorTarget} collapsable={false} onLayout={(e) => { positions.current['task.color'] = e.nativeEvent.layout.y; }}>
              <ColorRow value={color} onChange={setColor} />
            </View>

            <View ref={detailsTarget} collapsable={false} onLayout={(e) => { positions.current['task.details'] = e.nativeEvent.layout.y; }}>
              <SectionTitle>Việc con</SectionTitle>
              <View style={st.details}>
                {subtasks.map((s) => (
                  <View key={s.id} style={st.subRow}>
                    <Press
                      onPress={() => setSubtasks((xs) => xs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                      hitSlop={12}
                      accessibilityRole="checkbox"
                      accessibilityLabel={s.title}
                      accessibilityState={{ checked: s.done }}>
                      <SubtaskMark done={s.done} color={color} />
                    </Press>
                    <Text style={[st.subText, s.done && { textDecorationLine: 'line-through', textDecorationColor: t.text, color: t.sub }]}>{s.title}</Text>
                  <Press onPress={() => confirm(`Xóa việc con “${s.title}”?`, 'Việc con sẽ được bỏ khỏi bản nháp.', () => {
                    setSubtasks((xs) => xs.filter((x) => x.id !== s.id));
                    toast({ message: 'Đã xóa việc con', icon: 'trash' });
                  }, 'Xóa việc con')} hitSlop={15} accessibilityRole="button" accessibilityLabel={`Xóa việc con ${s.title}`}>
                    <Icon name="trash" size={18} color={t.danger} />
                    </Press>
                  </View>
                ))}
                <View style={st.subRow}>
                  <Icon name="plus" size={20} color={ink} />
                  <Input
                    value={newSub}
                    accessibilityLabel="Thêm việc con"
                    focusFill="bare"
                    onChangeText={setNewSub}
                    placeholder="Thêm việc con"
                    placeholderTextColor={t.sub}
                    style={st.subInput}
                    underlineColorAndroid="transparent"
                    blurOnSubmit={false}
                    returnKeyType="done"
                    onSubmitEditing={addSub}
                  />
                  {!!newSub.trim() && (
                    <Press onPress={addSub} hitSlop={10} style={[st.addSub, { backgroundColor: textFill(color) }]} accessibilityRole="button" accessibilityLabel="Thêm việc con này">
                      <Text style={[st.inboxText, { color: onAccent(textFill(color)) }]}>Thêm</Text>
                    </Press>
                  )}
                </View>
              </View>
              <SectionTitle>Ghi chú</SectionTitle>
              <View style={st.details}>
                <Input
                  onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250)}
                  value={notes}
                  accessibilityLabel="Ghi chú"
                  focusFill="bare"
                  onChangeText={setNotes}
                  placeholder="Ghi chú"
                  placeholderTextColor={t.sub}
                  multiline
                  style={st.notes}
                  underlineColorAndroid="transparent"
                />
              </View>
            </View>
            {title.trim() && !isQuick && (
              <Press style={st.editQuick} onPress={saveQuick} accessibilityRole="button">
                <Icon name="plus" size={18} color={ink} />
                <Text style={[st.inboxText, { color: ink }]}>Lưu làm tác vụ nhanh</Text>
              </Press>
            )}
          </>
        )}
      </ScrollView>

      <View style={[st.footer, { paddingBottom: Platform.OS === 'ios' && kb > 0 ? kb + 16 : Math.max(insets.bottom, 14) }]}>
        {error && <Text accessibilityRole="alert" style={{ color: t.danger, marginBottom: 8 }}>{error}</Text>}
        {step === 'what' ? (
          <Button tourTarget="task.next" label="Tiếp tục" color={color} onPress={() => { Keyboard.dismiss(); setStep('form'); }} disabled={!hasTitle} />
        ) : (
          <Button
            label={mode === 'edit' ? 'Cập nhật' : mode === 'schedule' ? 'Thêm vào lịch' : 'Tạo việc'}
            color={color}
            tourTarget="task.save" tourManual onPress={save}
            disabled={!hasTitle || saved}
          />
        )}
      </View>

      <Sheet visible={seriesPatch !== null} onClose={() => setSeriesPatch(null)}>
        <Text style={st.sheetTitle}>Áp dụng thay đổi cho</Text>
        <Button label={`Chỉ ngày ${fmtDate(p.date ?? baseDate).slice(0, 5)}`} color={color} onPress={() => { const v = seriesPatch!; setSeriesPatch(null); commit(v, 'one'); }} />
        <Button label="Từ ngày này về sau" variant="surface" onPress={() => { const v = seriesPatch!; setSeriesPatch(null); commit(v, 'future'); }} />
        <Button label="Tất cả các ngày" variant="ghost" onPress={() => { const v = seriesPatch!; setSeriesPatch(null); commit(v, 'all'); }} />
      </Sheet>
      <Sheet visible={discardAction !== null} onClose={() => setDiscardAction(null)}>
        <Text style={st.sheetTitle}>Bỏ thay đổi?</Text>
        <Button label="Tiếp tục sửa" color={color} onPress={() => setDiscardAction(null)} />
        <Button label="Bỏ thay đổi" variant="ghost" onPress={() => { const action = discardAction; setDiscardAction(null); setDiscarding(true); action?.repeat(); }} />
      </Sheet>
      <Spotlight surface="/task" />
      <IconPicker
        visible={sheet === 'icon'}
        value={icon}
        color={color}
        onPick={(n) => {
          setIcon(n);
          iconTouched.current = true;
        }}
        onClose={() => setSheet(null)}
      />

    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  grabber: { position: 'absolute', top: 4, left: '50%', marginLeft: -18, width: 36, height: 5, borderRadius: 3 },
  heading: { fontSize: 30, fontFamily: F.black, color: t.text },
  scroll: { paddingHorizontal: 20 },
  titleWrap: { paddingHorizontal: 20, paddingBottom: 8, backgroundColor: t.bg },
  titleHint: { marginTop: 8 },
  addSub: { minHeight: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBtn: { width: 62, height: 62, borderRadius: R.control, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  titleInput: { flex: 1, minWidth: 0, fontSize: 24, fontFamily: F.bold, borderBottomWidth: 1.5, paddingHorizontal: 14, paddingVertical: 8 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 18, backgroundColor: t.surface, borderRadius: R.card, padding: 18 },
  sugTime: { fontSize: 15, color: t.sub },
  sugTitle: { fontSize: 19, fontFamily: F.semibold, color: t.text, marginTop: 2 },
  range: { fontSize: 15, fontFamily: F.bold },
  warn: { fontSize: 14, fontFamily: F.semibold, marginTop: 8 },
  editQuick: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, marginTop: 4 },
  inboxRow: { flexDirection: 'row', gap: 12 },
  inboxText: { fontSize: 16, fontFamily: F.bold },
  addTime: { justifyContent: 'center', paddingHorizontal: 16, height: 46, borderRadius: 23, backgroundColor: t.chip },
  details: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderBottomWidth: 1, borderBottomColor: t.line },
  subText: { flex: 1, fontFamily: F.regular, fontSize: 16, color: t.text },
  subInput: { flex: 1, minWidth: 0, fontFamily: F.regular, fontSize: 16, color: t.text, paddingVertical: 12 },
  notes: { fontFamily: F.regular, fontSize: 16, color: t.text, minHeight: 90, paddingVertical: 12, textAlignVertical: 'top' },
  footer: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: t.bg },
  sheetTitle: { fontSize: 22, fontFamily: F.black, color: t.text, marginBottom: 12 },
}));
