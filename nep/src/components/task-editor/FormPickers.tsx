import { Input } from '@/components/Input';
import { useTour, useTourTarget } from '@/components/tour/session';
import { STEPS } from '@/components/tour/steps';
import type { TourTargetId } from '@/components/tour/steps';
import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Platform, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { Icon } from '@/components/Icon';
import { MonthCalendar } from '@/components/MonthCalendar';
import { Press, Selection, Txt } from '@/components/ui';
import { DEFAULT_LEAD } from '@/lib/reminderPlan';
import { parseDuration } from '@/lib/taskDraft';
import { F, PALETTE, R, isHex, makeStyles, mix, onAccent, textFill, useTheme } from '@/lib/theme';
import { WEEKDAYS_SHORT, addDays, fmtDate, todayKey, weekdayIndex } from '@/lib/time';

const ROW = 44;
/** Inner radius + padding = outer radius, for every padded track. */
const PAD = 6, CHIP_R = 10, SW_PAD = 6;
const pad = (n: number) => String(n).padStart(2, '0');

function hsl(h: number, sat: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return '#' + [0, 8, 4].map((n) => Math.round(f(n) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
/** Wheel of extra colors behind the "+" swatch: 12 hues in a light, mid and deep tone, plus greys. */
const WHEEL = [
  ...[0.78, 0.64, 0.48].flatMap((l) => Array.from({ length: 12 }, (_, i) => hsl(i * 30, 0.62, l))),
  '#D5D8DD', '#A9AFB8', '#7C838E', '#5A6069', '#3D4249', '#25292E',
];

/** One selectable pill; selected pills fill with the task color. */
function Chip({ selected, color, onPress, label, flex = true, expanded, fill, tourTarget }: { selected: boolean; color: string; onPress: () => void; label: ReactNode; flex?: boolean; expanded?: boolean; fill?: boolean; tourTarget?: TourTargetId }) {
  const st = useSt();
  const t = useTheme();
  const fillColor = selected ? textFill(color) : t.chip;
  return (
    <Press tourTarget={tourTarget} onPress={onPress} style={[st.chip, flex && { flexGrow: 1 }, fill && st.fill]} accessibilityRole="radio" aria-checked={selected} aria-expanded={expanded} accessibilityLabel={typeof label === 'string' ? label : 'Chọn ngày khác'}>
      <Selection key={selected ? 'selected' : 'idle'} color={fillColor} radius={CHIP_R} />
      <Txt v="label" numberOfLines={1} color={selected ? onAccent(fillColor) : t.text}>{label}</Txt>
    </Press>
  );
}

/** Today / tomorrow / other day / Hộp chờ, all visible. Real dates on every chip so "Ngày mai" is never read relative to the day being viewed. */
export function DateChips({ date, color, onChange }: { date: string | null; color: string; onChange: (d: string | null) => void }) {
  const st = useSt();
  const t = useTheme();
  const tour = useTour();
  const target = tour?.run && STEPS[tour.run.index].target[0];
  const pickerTarget = useTourTarget('task.pickDate');
  const [calendar, setCalendar] = useState(false);
  const today = todayKey(), tomorrow = addDays(today, 1);
  const other = date !== null && date !== today && date !== tomorrow;
  return (
    <>
      <View style={st.row}>
        <Chip tourTarget={target === 'task.returnToday' ? 'task.returnToday' : 'task.today'} selected={date === today} color={color} label={`Hôm nay ${fmtDate(today).slice(0, 5)}`} onPress={() => { onChange(today); setCalendar(false); }} />
        <Chip selected={date === tomorrow} color={color} label={`Ngày mai ${fmtDate(tomorrow).slice(0, 5)}`} onPress={() => { onChange(tomorrow); setCalendar(false); }} />
        <Chip tourTarget="task.openCalendar" selected={other} expanded={calendar} color={color} label={other ? fmtDate(date!).slice(0, 5) : <Icon name="calendar" size={20} color={t.text} />} onPress={() => setCalendar((v) => !v)} />
        <Chip tourTarget="task.inbox" selected={date === null} color={color} label="Hộp chờ" onPress={() => { onChange(null); setCalendar(false); }} />
      </View>
      {calendar && (
        <View ref={pickerTarget} collapsable={false} style={{ marginTop: 8 }}>
          <MonthCalendar value={date ?? today} color={color} tourPractice={target === 'task.pickDate'} onPick={(k) => { onChange(k); setCalendar(false); tour?.advance('task.pickDate'); }} />
        </View>
      )}
    </>
  );
}

/** One chip per tag, plus "+ Nhãn" to add a new one inline. */
export function TagPicker({ value, tags, color, onChange, onAdd }: { value: string; tags: string[]; color: string; onChange: (tag: string) => void; onAdd: (tag: string) => void }) {
  const st = useSt();
  const t = useTheme();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const commit = () => {
    const name = text.trim();
    if (name) { onAdd(name); onChange(name); }
    setText(''); setAdding(false);
  };
  return (
    <View style={st.row}>
      {tags.map((tag) => <Chip key={tag} flex={false} selected={value === tag} color={color} label={tag} onPress={() => onChange(tag)} />)}
      {adding
        ? <Input autoFocus value={text} onChangeText={setText} onSubmitEditing={commit} onBlur={commit} placeholder="Tên nhãn" placeholderTextColor={t.sub} style={[st.chip, { color: t.text, minWidth: 110 }]} accessibilityLabel="Tên nhãn mới" />
        : <Chip flex={false} selected={false} color={color} label="+ Nhãn" onPress={() => setAdding(true)} />}
    </View>
  );
}

/**
 * Independent hour and minute lists, every value selectable. The list is drawn three
 * times and always re-centred on the middle copy, so it scrolls round both ways (00 ↔ 59).
 */
export function ClockColumn({ label, count, value, color, onChange, tourPractice }: {
  label: string; count: number; value: number; color: string; onChange: (n: number) => void; tourPractice?: boolean;
}) {
  const st = useSt();
  const t = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const wrap = (n: number) => ((n % count) + count) % count;
  const mid = (n: number) => (count + n) * ROW;
  const [initial] = useState(value);
  const [selected, setSelected] = useState(value);
  const mounted = useRef(false);
  const dragging = useRef(false);
  const committed = useRef(value);
  const webGesture = useRef(false);
  useEffect(() => {
    // Parent echoes from a drag must not cancel native momentum. Only outside edits reposition the column.
    if (value !== committed.current && mounted.current && !dragging.current) {
      ref.current?.scrollTo({ y: (count + value) * ROW, animated: false });
      setSelected(value);
    }
    committed.current = value;
  }, [count, value]);
  const choose = (n: number) => {
    const next = wrap(n);
    ref.current?.scrollTo({ y: mid(next), animated: false });
    setSelected(next);
    committed.current = next;
    onChange(next);
  };
  const indexAt = (e: NativeSyntheticEvent<NativeScrollEvent>) => Math.round(e.nativeEvent.contentOffset.y / ROW);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = wrap(indexAt(e));
    setSelected(next);
    // RN Web emits onScroll but not drag/momentum-end; only a real gesture may commit.
    if (Platform.OS === 'web' && webGesture.current && next !== committed.current) {
      committed.current = next;
      onChange(next);
    }
  };
  const commit = (e: NativeSyntheticEvent<NativeScrollEvent>, recentre: boolean) => {
    dragging.current = false;
    const i = indexAt(e);
    const next = wrap(i);
    // Left the middle copy: jump back to the same value there, invisibly. Never mid-fling, which would stop it.
    if (recentre && (i < count || i >= 2 * count)) ref.current?.scrollTo({ y: mid(next), animated: false });
    committed.current = next;
    onChange(next);
  };
  return (
    <View style={st.column}>
      <Txt v="caption" style={{ textAlign: 'center', marginBottom: 4 }}>{label}</Txt>
      <View style={st.wheel} accessible accessibilityRole="adjustable" accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: count - 1, now: value, text: pad(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => choose(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
        <View pointerEvents="none" style={[st.highlight, { backgroundColor: mix(color, t.surface, 0.22) }]} />
        <ScrollView ref={ref} nestedScrollEnabled showsVerticalScrollIndicator={false}
          {...(Platform.OS === 'web' ? { onWheel: () => { webGesture.current = true; } } : {})}
          onTouchStart={() => { if (Platform.OS === 'web') webGesture.current = true; }}
          onPointerDown={() => { if (Platform.OS === 'web') webGesture.current = true; }}
          contentContainerStyle={{ paddingVertical: ROW }} contentOffset={{ x: 0, y: mid(initial) }}
          onContentSizeChange={() => {
            if (mounted.current) return;
            mounted.current = true;
            ref.current?.scrollTo({ y: mid(initial), animated: false });
          }}
          snapToInterval={ROW} decelerationRate="fast" bounces={false} overScrollMode="never"
          onScroll={onScroll} onScrollBeginDrag={() => { dragging.current = true; }}
          onScrollEndDrag={(e) => commit(e, (e.nativeEvent.velocity?.y ?? 0) === 0)} onMomentumScrollEnd={(e) => commit(e, true)}
          scrollEventThrottle={32} keyboardShouldPersistTaps="handled">
          {Array.from({ length: count * 3 }, (_, i) => (
            <Press tourControl={tourPractice} key={i} onPress={() => choose(i)} style={st.wheelRow}>
              <Txt v="number" color={i % count === selected ? t.text : t.sub} style={{ fontSize: 26 }}>{pad(i % count)}</Txt>
            </Press>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

/** `onChange` is a state setter, so the hour and minute columns never overwrite each other's change. */
export function StartClock({ value, color, onChange, tourPractice }: { value: number; color: string; onChange: Dispatch<SetStateAction<number>>; tourPractice?: boolean }) {
  const st = useSt();
  return (
    <View style={st.clock}>
      <ClockColumn tourPractice={tourPractice} label="Giờ" count={24} value={Math.floor(value / 60)} color={color} onChange={(h) => onChange((v) => h * 60 + (v % 60))} />
      <Txt v="number" style={{ marginTop: 20 }}>:</Txt>
      <ClockColumn tourPractice={tourPractice} label="Phút" count={60} value={value % 60} color={color} onChange={(m) => onChange((v) => Math.floor(v / 60) * 60 + m)} />
    </View>
  );
}

const PRESETS = [15, 30, 60, 90];
const presetLabel = (m: number) => (m === 60 ? '1g' : m === 90 ? '1,5g' : `${m}p`);

/** A few common lengths plus a field for an exact one. */
export function DurationPicker({ value, color, onChange, onCustomOpen }: {
  value: number;
  color: string;
  onChange: (n: number) => void;
  onCustomOpen?: () => void;
}) {
  const st = useSt();
  const t = useTheme();
  const [custom, setCustom] = useState(!PRESETS.includes(value) && value > 0);
  const [hours, setHours] = useState(String(Math.floor(value / 60)));
  const [minutes, setMinutes] = useState(String(value % 60));
  const parsed = parseDuration(hours, minutes);
  const edit = (h: string, m: string) => {
    setHours(h); setMinutes(m);
    const n = parseDuration(h, m);
    if (n !== null) onChange(n);
  };
  return (
    <>
      <View style={st.row}>
        <Chip selected={!custom && value === 0} color={color} label="Không" onPress={() => { setCustom(false); onChange(0); }} />
        {PRESETS.map((m) => (
          <Chip key={m} tourTarget={m === 15 ? 'task.duration' : undefined} selected={!custom && value === m} color={color} label={presetLabel(m)} onPress={() => { setCustom(false); onChange(m); }} />
        ))}
        <Chip selected={custom} color={color} label="Khác" onPress={() => {
          if (!custom) onCustomOpen?.();
          setCustom(true);
          setHours(String(Math.floor(value / 60))); setMinutes(String(value % 60));
        }} />
      </View>
      {custom && (
        <View style={st.fields}>
          <Input value={hours} onChangeText={(v) => edit(v, minutes)} keyboardType="number-pad" accessibilityLabel="Số giờ" style={st.input} underlineColorAndroid="transparent" maxLength={2} selectTextOnFocus />
          <Txt v="label">giờ</Txt>
          <Input value={minutes} onChangeText={(v) => edit(hours, v)} keyboardType="number-pad" accessibilityLabel="Số phút" style={st.input} underlineColorAndroid="transparent" maxLength={2} selectTextOnFocus />
          <Txt v="label">phút</Txt>
        </View>
      )}
      {custom && parsed === null && <Txt v="sub" color={t.danger} accessibilityRole="alert">Nhập từ 1 phút đến 12 giờ; phút từ 0 đến 59.</Txt>}
    </>
  );
}

/** Once / every day / chosen weekdays. `days` undefined = every day. */
export function RepeatPicker({ repeat, days, date, color, onChange }: {
  repeat: 'none' | 'daily'; days: number[] | undefined; date: string; color: string;
  onChange: (repeat: 'none' | 'daily', days: number[] | undefined) => void;
}) {
  const st = useSt();
  const mode = repeat === 'none' ? 'none' : days ? 'days' : 'daily';
  return (
    <>
      <View style={st.row}>
        <Chip selected={mode === 'none'} color={color} label="Một lần" onPress={() => onChange('none', undefined)} />
        <Chip selected={mode === 'daily'} color={color} label="Hằng ngày" onPress={() => onChange('daily', undefined)} />
        <Chip selected={mode === 'days'} color={color} label="Chọn thứ" onPress={() => onChange('daily', days ?? [weekdayIndex(date)])} />
      </View>
      {mode === 'days' && (
        <View style={[st.row, { marginTop: 8 }]}>
          {WEEKDAYS_SHORT.map((label, i) => {
            const on = days!.includes(i);
            return (
              <Chip key={label} selected={on} color={color} label={label} onPress={() => {
                const next = on ? days!.filter((d) => d !== i) : [...days!, i].sort();
                if (next.length) onChange('daily', next);
              }} />
            );
          })}
        </View>
      )}
    </>
  );
}

/** Palette swatches plus a "#" swatch that opens a hex field in place. */
export function ColorRow({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const tour = useTour();
  const choosing = !!tour?.run && STEPS[tour.run.index].target[0] === 'task.color';
  const st = useSt();
  const t = useTheme();
  const inPalette = PALETTE.some((c) => c.toLowerCase() === value.toLowerCase());
  const [hexOpen, setHexOpen] = useState(!inPalette);
  const [hex, setHex] = useState(value.replace('#', '').toUpperCase());
  // All swatches plus "#" share one row: size them from the measured width.
  const [w, setW] = useState(0);
  const ring = w ? Math.min(38, Math.floor((w - 2 * SW_PAD - PALETTE.length * 2) / (PALETTE.length + 1))) : 32;
  const ringStyle = { width: ring, height: ring, borderRadius: ring / 2 };
  const dot = { width: ring - 10, height: ring - 10, borderRadius: (ring - 10) / 2 };
  return (
    <>
      <View style={[st.swatches, { borderRadius: ring / 2 + SW_PAD }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {PALETTE.map((c) => (
          <Press tourControl={choosing} key={c} onPress={() => { onChange(c); setHexOpen(false); setHex(c.slice(1).toUpperCase()); if (choosing) tour?.advance('task.color'); }} accessibilityLabel={`Màu ${c}`}
            style={[st.swatchRing, ringStyle]} accessibilityRole="button" accessibilityState={{ selected: c.toLowerCase() === value.toLowerCase() }}>
            <View style={[dot, st.colorDot, { backgroundColor: c }]}>
              {c.toLowerCase() === value.toLowerCase() && <Icon name="check" size={14} color={onAccent(c)} />}
            </View>
          </Press>
        ))}
        <Press onPress={() => setHexOpen((v) => !v)} accessibilityLabel="Thêm màu" accessibilityState={{ expanded: hexOpen }}
          style={[st.swatchRing, ringStyle]}>
          <View style={[dot, { backgroundColor: inPalette ? t.chip : value, alignItems: 'center', justifyContent: 'center' }]}>
            <Icon name={inPalette ? 'plus' : 'check'} size={16} color={inPalette ? t.text : onAccent(value)} />
          </View>
        </Press>
      </View>
      {hexOpen && (
        <View style={st.wheelGrid}>
          {WHEEL.map((c) => {
            const on = c.toLowerCase() === value.toLowerCase();
            return (
              <Press key={c} onPress={() => { onChange(c); setHex(c.slice(1)); }} accessibilityLabel={`Màu ${c}`} accessibilityState={{ selected: on }}
                style={st.wheelCell}>
                <View style={[st.wheelDot, st.colorDot, { backgroundColor: c }]}>
                  {on && <Icon name="check" size={11} color={onAccent(c)} />}
                </View>
              </Press>
            );
          })}
        </View>
      )}
      {hexOpen && (
        <View style={[st.fields, { marginTop: 8 }]}>
          <View style={[st.swatch, { backgroundColor: isHex(hex) ? `#${hex}` : t.faint }]} />
          <Txt v="label">#</Txt>
          <Input value={hex} autoCapitalize="characters" autoCorrect={false} maxLength={6} accessibilityLabel="Mã màu hex"
            style={[st.input, { flex: 1 }]}
            onChangeText={(v) => {
              const next = v.replace('#', '').toUpperCase().slice(0, 6);
              setHex(next);
              if (isHex(next)) onChange(`#${next}`);
            }} />
        </View>
      )}
    </>
  );
}

const useSt = makeStyles((t) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: t.surface, borderRadius: CHIP_R + PAD, padding: PAD, gap: 4 },
  chip: { minHeight: 44, minWidth: 44, paddingHorizontal: 8, borderRadius: CHIP_R, alignItems: 'center', justifyContent: 'center' },
  // Equal shares of one line: the row never wraps.
  fill: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  clock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  column: { flex: 1, maxWidth: 120 },
  wheel: { height: ROW * 3, overflow: 'hidden', borderRadius: R.control, backgroundColor: t.surface },
  wheelRow: { height: ROW, alignItems: 'center', justifyContent: 'center' },
  highlight: { position: 'absolute', top: ROW, left: 4, right: 4, height: ROW, borderRadius: R.control - 4 },
  fields: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  input: { minWidth: 64, minHeight: 48, paddingHorizontal: 14, backgroundColor: t.chip, borderRadius: R.control, fontSize: 20, fontFamily: F.mono, color: t.text, textAlign: 'center' },
  swatches: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: t.surface, padding: SW_PAD },
  swatchRing: { alignItems: 'center', justifyContent: 'center' },
  colorDot: { alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: R.control },
  // 12 per row: one hue per column, tones stacked.
  wheelGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, padding: SW_PAD, backgroundColor: t.surface, borderRadius: R.card },
  wheelCell: { width: `${100 / 12}%`, aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  wheelDot: { width: '76%', height: '76%', borderRadius: 999 },
}));

const REMIND_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Tắt' },
  { value: 0, label: 'Đúng giờ' },
  { value: 5, label: 'Trước 5 phút' },
  { value: 15, label: 'Trước 15 phút' },
];

/** Per-task reminder: off, or minutes before start. `undefined` shows as the 5-minute default. */
export function ReminderPicker({ value, color, onChange }: { value: number | null | undefined; color: string; onChange: (v: number | null) => void }) {
  const st = useSt();
  const cur = value === undefined ? DEFAULT_LEAD : value;
  return (
    <View style={st.row}>
      {REMIND_OPTIONS.map((o) => <Chip key={o.label} selected={cur === o.value} color={color} label={o.label} onPress={() => onChange(o.value)} />)}
    </View>
  );
}
