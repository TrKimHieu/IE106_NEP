import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ICON_GROUPS, Icon, type IconName } from '@/components/Icon';
import { IconPicker } from '@/components/IconPicker';
import { MonthCalendar } from '@/components/MonthCalendar';
import { TimeWheel } from '@/components/TimeWheel';
import { Button, Press, SectionTitle, Selection, Sheet } from '@/components/ui';
import { useStore } from '@/store';
import { uid } from '@/store/seed';
import type { Subtask, Task } from '@/store/types';
import { F, PALETTE, R, isHex, makeStyles, mix, onAccent, taskInk, useTheme } from '@/lib/theme';
import { fmtDateLong, fmtDur, fmtRange, nextSlot, nowMinutes, todayKey } from '@/lib/time';

const CHIPS = [1, 15, 30, 45, 60, 90];
const chipLabel = (m: number) => (m === 60 ? '1g' : m === 90 ? '1,5g' : String(m));

const SUGGESTIONS: { title: string; icon: IconName; duration: number; color: string }[] = [
  { title: 'Trả lời email', icon: 'at', duration: 15, color: PALETTE[0] },
  { title: 'Xem phim', icon: 'tv', duration: 90, color: PALETTE[7] },
  { title: 'Gặp bạn bè', icon: 'people', duration: 60, color: PALETTE[5] },
  { title: 'Chạy bộ', icon: 'run', duration: 45, color: PALETTE[3] },
];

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
  const t = useTheme();
  const st = useSt();
  const p = useLocalSearchParams<{ id?: string; date?: string; inbox?: string; schedule?: string }>();
  const { tasks, settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const existing = tasks.find((t) => t.id === p.id);
  const scheduling = !!existing && p.schedule === '1';
  const mode: 'new' | 'edit' | 'schedule' = !existing ? 'new' : scheduling ? 'schedule' : 'edit';
  const baseDate = p.date || todayKey();

  const [step, setStep] = useState<'what' | 'form'>(mode === 'new' ? 'what' : 'form');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [icon, setIcon] = useState<IconName>(existing?.icon ?? 'at');
  const iconTouched = useRef(!!existing);
  const [color, setColor] = useState(existing?.color ?? settings.accent);
  const [date, setDate] = useState<string | null>(
    scheduling ? baseDate : existing ? existing.date : p.inbox === '1' ? null : baseDate,
  );
  const [dateTouched, setDateTouched] = useState(false);
  const [start, setStart] = useState(
    existing?.start ?? nextSlot(baseDate === todayKey() ? nowMinutes() : 9 * 60),
  );
  const [duration, setDuration] = useState(existing?.duration ?? 15);
  const [repeat, setRepeat] = useState<Task['repeat']>(existing?.repeat ?? 'none');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [subtasks, setSubtasks] = useState<Subtask[]>(existing?.subtasks ?? []);
  const [newSub, setNewSub] = useState('');
  // Progressive disclosure: optional fields stay folded unless the task already uses them.
  const [more, setMore] = useState(!!existing && (existing.repeat === 'daily' || existing.subtasks.length > 0 || !!existing.notes));
  const [sheet, setSheet] = useState<null | 'icon' | 'when' | 'date' | 'duration' | 'color'>(null);

  const isAnchor = !!existing?.kind;
  const ink = taskInk(color, t);
  const titleRef = useRef<TextInputInstance>(null);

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
    if (!title.trim()) return;
    // A daily task keeps its anchor date unless the user picked a new day.
    const keepDate = existing && existing.repeat === 'daily' && repeat === 'daily' && !dateTouched && date !== null;
    const data = {
      title: title.trim(),
      icon,
      color,
      date: keepDate ? existing!.date : date,
      start: date === null ? null : start,
      duration,
      repeat: date === null ? 'none' : repeat,
      notes,
      subtasks,
    } satisfies Partial<Task>;
    if (existing) dispatch({ type: 'update', id: existing.id, patch: data });
    else dispatch({ type: 'add', task: { id: uid(), doneDates: [], ...data } });
    router.back();
  };

  const header = mode === 'new' ? ['Tạo', 'task'] : mode === 'edit' ? ['Sửa', 'task'] : ['Xếp', 'lịch'];
  const topPad = Platform.OS === 'ios' ? 14 : insets.top + 8;

  const suggestions = useMemo(() => {
    const s0 = nextSlot(nowMinutes());
    return SUGGESTIONS.map((x) => ({ ...x, start: s0 }));
  }, []);

  return (
    <KeyboardAvoidingView style={[st.root, { paddingTop: topPad }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={st.top}>
        <Press onPress={() => router.back()} hitSlop={12} accessibilityLabel="Đóng">
          <Icon name="close" size={26} color={t.text} />
        </Press>
        <Text style={st.heading}>
          {header[0]} <Text style={{ color: ink }}>{header[1]}</Text>
        </Text>
      </View>

      <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 'what' && <SectionTitle>Tên</SectionTitle>}

        <View style={[st.titleRow, step === 'form' && { marginTop: 18 }]}>
          <Press style={st.iconBtn} onPress={() => setSheet('icon')} accessibilityLabel="Chọn icon">
            <Icon name={icon} size={30} color={ink} />
          </Press>
          <TextInput
            value={title}
            onChangeText={onTitle}
            placeholder="Tên task"
            placeholderTextColor={t.sub}
            style={[st.titleInput, { borderBottomColor: color }]}
            ref={titleRef}
            returnKeyType="next"
            onSubmitEditing={() => title.trim() && setStep('form')}
          />
        </View>

        {step === 'what' ? (
          <View style={{ marginTop: 22, gap: 14 }}>
            {suggestions.map((sg) => (
              <Press
                key={sg.title}
                style={st.suggestion}
                onPress={() => {
                  setTitle(sg.title);
                  setIcon(sg.icon);
                  setDuration(sg.duration);
                  setColor(sg.color);
                  iconTouched.current = true;
                  setStep('form');
                }}>
                <Icon name={sg.icon} size={28} color={sg.color} />
                <View>
                  <Text style={st.sugTime}>
                    {inInbox ? fmtDur(sg.duration) : `${fmtRange(sg.start, sg.duration)} (${fmtDur(sg.duration)})`}
                  </Text>
                  <Text style={st.sugTitle}>{sg.title}</Text>
                </View>
              </Press>
            ))}
          </View>
        ) : (
          <>
            <SectionTitle
              right={
                !isAnchor && (
                  <Press onPress={() => setSheet('when')} hitSlop={14}>
                    <Text style={[st.more, { color: ink }]}>Thêm...</Text>
                  </Press>
                )
              }>
              Thời gian
            </SectionTitle>
            {inInbox ? (
              <View style={st.inboxRow}>
                <View style={[st.inboxPill, { backgroundColor: mix(color, t.surface, t.dark ? 0.22 : 0.16) }]}>
                  <Icon name="inbox" size={18} color={ink} />
                  <Text style={[st.inboxText, { color: ink }]}>Trong Inbox</Text>
                </View>
                <Press
                  onPress={() => {
                    setDate(baseDate);
                    setDateTouched(true);
                  }}
                  style={[st.addTime, { borderColor: color }]}>
                  <Text style={[st.inboxText, { color: ink }]}>+ Thêm giờ</Text>
                </Press>
              </View>
            ) : (
              <>
                <TimeWheel value={start} onChange={setStart} color={color} label={(m) => fmtRange(m, duration)} />
                <Press style={st.dateRow} onPress={() => setSheet('date')} disabled={isAnchor}>
                  <Icon name={repeat === 'daily' ? 'repeat' : 'calendar'} size={20} color={ink} />
                  <Text style={[st.dateText, { color: ink }]}>{repeat === 'daily' && !dateTouched ? 'Hằng ngày' : fmtDateLong(date!)}</Text>
                </Press>
              </>
            )}

            <SectionTitle
              right={
                <Press onPress={() => setSheet('duration')} hitSlop={14}>
                  <Text style={[st.more, { color: ink }]}>Thêm...</Text>
                </Press>
              }>
              Thời lượng
            </SectionTitle>
            <View style={st.chips}>
              {!CHIPS.includes(duration) && (
                <View style={[st.chip, { backgroundColor: color }]}>
                  <Text style={[st.chipText, { color: onAccent(color) }]}>{fmtDur(duration)}</Text>
                </View>
              )}
              {CHIPS.map((m) => {
                const sel = m === duration;
                return (
                  <Press key={m} onPress={() => setDuration(m)} style={st.chip}>
                    {sel && <Selection color={color} radius={10} />}
                    <Text style={[st.chipText, { color: sel ? onAccent(color) : ink }]}>{sel ? fmtDur(m) : chipLabel(m)}</Text>
                  </Press>
                );
              })}
            </View>

            <SectionTitle
              right={
                <Press onPress={() => setSheet('color')} hitSlop={14}>
                  <Text style={[st.more, { color: ink }]}>Thêm...</Text>
                </Press>
              }>
              Màu
            </SectionTitle>
            <View style={st.swatches}>
              {PALETTE.map((c) => (
                <Press
                  key={c}
                  onPress={() => setColor(c)}
                  accessibilityLabel={`Màu ${c}`}
                  style={[st.swatchRing, c.toLowerCase() === color.toLowerCase() && { borderColor: c }]}>
                  <View style={[st.swatch, { backgroundColor: c }]} />
                </Press>
              ))}
            </View>

            {!more ? (
              <Press style={st.disclose} onPress={() => setMore(true)} accessibilityRole="button" accessibilityLabel="Thêm lặp lại, việc con, ghi chú">
                <Icon name="plus" size={20} color={ink} />
                <Text style={[st.discloseText, { color: t.text }]}>Lặp lại, việc con, ghi chú</Text>
                <Icon name="chevronRight" size={18} color={t.sub} />
              </Press>
            ) : (
            <>
            {!inInbox && !isAnchor && (
              <>
                <SectionTitle>Lặp lại</SectionTitle>
                <View style={st.segment}>
                  {(['none', 'daily'] as const).map((r) => (
                    <Press key={r} onPress={() => setRepeat(r)} style={st.segItem}>
                      {repeat === r && <Selection color={color} radius={10} />}
                      <Text style={[st.segText, { color: repeat === r ? onAccent(color) : ink }]}>{r === 'none' ? 'Một lần' : 'Hằng ngày'}</Text>
                    </Press>
                  ))}
                </View>
              </>
            )}

            <SectionTitle>Việc con và ghi chú</SectionTitle>
            <View style={st.details}>
              {subtasks.map((s) => (
                <View key={s.id} style={st.subRow}>
                  <Press
                    onPress={() => setSubtasks((xs) => xs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                    style={[st.box, { borderColor: s.done ? color : ink }]}
                    hitSlop={12}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: s.done }}>
                    {s.done && <Selection color={color} radius={6} />}
                    {s.done && <Icon name="check" size={13} color={onAccent(color)} />}
                  </Press>
                  <Text style={[st.subText, s.done && { textDecorationLine: 'line-through', color: t.sub }]}>{s.title}</Text>
                  <Press onPress={() => setSubtasks((xs) => xs.filter((x) => x.id !== s.id))} hitSlop={15} accessibilityLabel="Xóa việc con">
                    <Icon name="close" size={18} color={t.sub} />
                  </Press>
                </View>
              ))}
              <View style={st.subRow}>
                <Icon name="plus" size={20} color={ink} />
                <TextInput
                  value={newSub}
                  onChangeText={setNewSub}
                  placeholder="Thêm việc con"
                  placeholderTextColor={t.sub}
                  style={st.subInput}
                  blurOnSubmit={false}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (!newSub.trim()) return;
                    setSubtasks((xs) => [...xs, { id: uid(), title: newSub.trim(), done: false }]);
                    setNewSub('');
                  }}
                />
              </View>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Ghi chú"
                placeholderTextColor={t.sub}
                multiline
                style={st.notes}
              />
            </View>
            </>
            )}
          </>
        )}
      </ScrollView>

      <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        {step === 'what' ? (
          <Button label="Tiếp tục" color={color} onPress={() => setStep('form')} disabled={!title.trim()} />
        ) : (
          <Button
            label={mode === 'edit' ? 'Cập nhật' : mode === 'schedule' ? 'Thêm vào lịch' : 'Tạo task'}
            color={color}
            onPress={save}
            disabled={!title.trim()}
          />
        )}
      </View>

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

      <Sheet visible={sheet === 'when'} onClose={() => setSheet(null)}>
        {[
          { label: inInbox ? 'Xếp vào lịch' : 'Đưa vào Inbox', icon: 'inbox' as const, on: () => setDate(inInbox ? baseDate : null) },
          { label: 'Đặt về giờ hiện tại', icon: 'timer' as const, on: () => setStart(nextSlot(nowMinutes())) },
          { label: 'Đổi ngày', icon: 'calendar' as const, on: () => setTimeout(() => setSheet('date'), 50) },
        ].map((o) => (
          <Press
            key={o.label}
            style={st.menuItem}
            onPress={() => {
              setSheet(null);
              setDateTouched(true);
              o.on();
            }}>
            <Icon name={o.icon} size={22} color={ink} />
            <Text style={st.menuText}>{o.label}</Text>
          </Press>
        ))}
      </Sheet>

      <Sheet visible={sheet === 'date'} onClose={() => setSheet(null)}>
        <MonthCalendar
          value={date ?? baseDate}
          color={color}
          onPick={(k) => {
            setDate(k);
            setDateTouched(true);
            setSheet(null);
          }}
        />
      </Sheet>

      <DurationSheet visible={sheet === 'duration'} value={duration} color={color} onChange={setDuration} onClose={() => setSheet(null)} />
      <ColorSheet key={sheet === 'color' ? color : 'closed'} visible={sheet === 'color'} value={color} onChange={setColor} onClose={() => setSheet(null)} />
    </KeyboardAvoidingView>
  );
}

function Stepper({ label, value, onChange, max, step = 1 }: { label: string; value: number; onChange: (n: number) => void; max: number; step?: number }) {
  const st = useSt();
  return (
    <View style={st.stepper}>
      <Press style={st.stepBtn} onPress={() => onChange(Math.max(0, value - step))} accessibilityLabel={`Giảm ${label}`}>
        <Text style={st.stepSign}>−</Text>
      </Press>
      <View style={{ alignItems: 'center', minWidth: 70 }}>
        <Text style={st.stepValue}>{value}</Text>
        <Text style={st.stepLabel}>{label}</Text>
      </View>
      <Press style={st.stepBtn} onPress={() => onChange(Math.min(max, value + step))} accessibilityLabel={`Tăng ${label}`}>
        <Text style={st.stepSign}>+</Text>
      </Press>
    </View>
  );
}

function DurationSheet({
  visible,
  value,
  color,
  onChange,
  onClose,
}: {
  visible: boolean;
  value: number;
  color: string;
  onChange: (n: number) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const st = useSt();
  const ink = taskInk(color, t);
  const h = Math.floor(value / 60);
  const m = value % 60;
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={st.sheetTitle}>Thời lượng</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 10 }}>
        <Stepper label="giờ" value={h} max={12} onChange={(n) => onChange(n * 60 + m)} />
        <Stepper label="phút" value={m} max={55} step={5} onChange={(n) => onChange(h * 60 + n)} />
      </View>
      <Text style={[st.group, { marginTop: 16 }]}>Có sẵn</Text>
      <View style={[st.chips, { flexWrap: 'wrap' }]}>
        {[1, 15, 30, 45, 60, 90, 120, 180].map((x) => (
          <Press key={x} onPress={() => onChange(x)} style={[st.chip, { flex: 0, paddingHorizontal: 14 }]}>
            {x === value && <Selection color={color} radius={10} />}
            <Text style={[st.chipText, { color: x === value ? onAccent(color) : ink }]}>{fmtDur(x)}</Text>
          </Press>
        ))}
      </View>
      <Button label="Xong" color={color} onPress={onClose} style={{ marginTop: 20 }} />
    </Sheet>
  );
}

function ColorSheet({ visible, value, onChange, onClose }: { visible: boolean; value: string; onChange: (c: string) => void; onClose: () => void }) {
  const t = useTheme();
  const st = useSt();
  const [hex, setHex] = useState(value.replace('#', '').toUpperCase());
  const valid = isHex(hex);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={st.sheetTitle}>Chọn màu</Text>
      <View style={st.hexRow}>
        <View style={[st.hexPreview, { backgroundColor: valid ? `#${hex}` : t.faint }]} />
        <Text style={st.hash}>#</Text>
        <TextInput
          value={hex}
          onChangeText={(v) => setHex(v.replace('#', '').toUpperCase().slice(0, 6))}
          autoCapitalize="characters"
          autoCorrect={false}
          style={st.hexInput}
          maxLength={6}
        />
      </View>
      <Text style={st.group}>Có sẵn</Text>
      <View style={st.swatches}>
        {PALETTE.map((c) => (
          <Press key={c} onPress={() => setHex(c.slice(1))} style={st.swatchRing}>
            <View style={[st.swatch, { backgroundColor: c }]} />
          </Press>
        ))}
      </View>
      <Button
        label="Dùng màu này"
        color={valid ? `#${hex}` : t.faint}
        disabled={!valid}
        onPress={() => {
          onChange(`#${hex}`);
          onClose();
        }}
        style={{ marginTop: 20 }}
      />
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  disclose: { marginTop: 28, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16 },
  discloseText: { flex: 1, fontFamily: F.semibold, fontSize: 16 },
  root: { flex: 1, backgroundColor: t.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 20, paddingVertical: 8 },
  heading: { fontSize: 30, fontFamily: F.black, color: t.text },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBtn: { width: 62, height: 62, borderRadius: R.control, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  titleInput: { flex: 1, fontSize: 24, fontFamily: F.bold, color: t.text, borderBottomWidth: 1.5, paddingVertical: 8 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 18, backgroundColor: t.surface, borderRadius: R.card, padding: 18 },
  sugTime: { fontSize: 15, color: t.sub },
  sugTitle: { fontSize: 19, fontFamily: F.semibold, color: t.text, marginTop: 2 },
  more: { fontSize: 18, fontFamily: F.bold },
  inboxRow: { flexDirection: 'row', gap: 12 },
  inboxPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 46, borderRadius: 23 },
  inboxText: { fontSize: 16, fontFamily: F.bold },
  addTime: { justifyContent: 'center', paddingHorizontal: 16, height: 46, borderRadius: 23, borderWidth: 1.5 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 },
  dateText: { fontSize: 19, fontFamily: F.bold },
  chips: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.card, padding: 8, gap: 4 },
  chip: { flex: 1, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 17, fontFamily: F.bold },
  swatches: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: t.surface, borderRadius: R.card, padding: 10 },
  swatchRing: { width: 38, height: 38, borderRadius: 19, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: R.control },
  segment: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.card, padding: 8, gap: 6 },
  segItem: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segText: { fontSize: 16, fontFamily: F.bold },
  details: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 4 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderBottomWidth: 1, borderBottomColor: t.line },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  subText: { flex: 1, fontFamily: F.regular, fontSize: 16, color: t.text },
  subInput: { flex: 1, fontFamily: F.regular, fontSize: 16, color: t.text, paddingVertical: 12 },
  notes: { fontFamily: F.regular, fontSize: 16, color: t.text, minHeight: 90, paddingVertical: 12, textAlignVertical: 'top' },
  footer: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: t.bg },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: t.surface, borderRadius: R.control, padding: 18, marginBottom: 10 },
  menuText: { fontSize: 17, fontFamily: F.semibold, color: t.text },
  sheetTitle: { fontSize: 22, fontFamily: F.black, color: t.text, marginBottom: 12 },
  group: { fontSize: 15, fontFamily: F.bold, color: t.sub, marginBottom: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontSize: 26, fontFamily: F.semibold, color: t.text },
  stepValue: { fontSize: 34, fontFamily: F.black, color: t.text, fontVariant: ['tabular-nums'] },
  stepLabel: { fontSize: 14, color: t.sub },
  hexRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderRadius: R.control, padding: 12, marginBottom: 18 },
  hexPreview: { width: 40, height: 40, borderRadius: 20 },
  hash: { fontSize: 22, color: t.sub, fontFamily: F.bold },
  hexInput: { flex: 1, fontSize: 22, fontFamily: F.bold, color: t.text, letterSpacing: 2 },
}));
