import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Platform, ScrollView, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { Icon } from '@/components/Icon';
import { MonthCalendar } from '@/components/MonthCalendar';
import { Press, Selection, Txt } from '@/components/ui';
import { parseDuration } from '@/lib/taskDraft';
import { F, PALETTE, R, isHex, makeStyles, mix, onAccent, taskInk, useTheme } from '@/lib/theme';
import { WEEKDAYS_SHORT, addDays, fmtDate, todayKey, weekdayIndex } from '@/lib/time';

const ROW = 44;
/** Inner radius + padding = outer radius, for every padded track. */
const PAD = 6, CHIP_R = 10, SW_PAD = 6;
const pad = (n: number) => String(n).padStart(2, '0');

/** One selectable pill; selected pills fill with the task color. */
function Chip({ selected, color, onPress, label, flex = true, expanded, fill }: { selected: boolean; color: string; onPress: () => void; label: ReactNode; flex?: boolean; expanded?: boolean; fill?: boolean }) {
  const st = useSt();
  const t = useTheme();
  return (
    <Press onPress={onPress} style={[st.chip, flex && { flexGrow: 1 }, fill && st.fill]} accessibilityRole="radio" accessibilityState={{ selected, expanded }} accessibilityLabel={typeof label === 'string' ? label : 'Chọn ngày khác'}>
      {selected && <Selection color={color} radius={CHIP_R} />}
      <Txt v="label" numberOfLines={1} color={selected ? onAccent(color) : taskInk(color, t)}>{label}</Txt>
    </Press>
  );
}

/** Today / tomorrow / other day / Inbox, all visible. */
export function DateChips({ date, color, onChange }: { date: string | null; color: string; onChange: (d: string | null) => void }) {
  const st = useSt();
  const t = useTheme();
  const [calendar, setCalendar] = useState(false);
  const today = todayKey(), tomorrow = addDays(today, 1);
  const other = date !== null && date !== today && date !== tomorrow;
  return (
    <>
      <View style={st.row}>
        <Chip selected={date === today} color={color} label="Hôm nay" onPress={() => { onChange(today); setCalendar(false); }} />
        <Chip selected={date === tomorrow} color={color} label="Ngày mai" onPress={() => { onChange(tomorrow); setCalendar(false); }} />
        <Chip selected={other} expanded={calendar} color={color} label={other ? fmtDate(date!).slice(0, 5) : <Icon name="calendar" size={20} color={taskInk(color, t)} />} onPress={() => setCalendar((v) => !v)} />
        <Chip selected={date === null} color={color} label="Inbox" onPress={() => { onChange(null); setCalendar(false); }} />
      </View>
      {calendar && (
        <View style={{ marginTop: 8 }}>
          <MonthCalendar value={date ?? today} color={color} onPick={(k) => { onChange(k); setCalendar(false); }} />
        </View>
      )}
    </>
  );
}

/** Independent hour and minute lists, every minute selectable. */
export function ClockColumn({ label, count, value, color, onChange }: {
  label: string; count: number; value: number; color: string; onChange: (n: number) => void;
}) {
  const st = useSt();
  const t = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const [initial] = useState(value);
  const [selected, setSelected] = useState(value);
  const mounted = useRef(false);
  const dragging = useRef(false);
  const committed = useRef(value);
  const webGesture = useRef(false);
  useEffect(() => {
    // Parent echoes from a drag must not cancel native momentum. Only outside edits reposition the column.
    if (value !== committed.current && mounted.current && !dragging.current) {
      ref.current?.scrollTo({ y: value * ROW, animated: false });
      setSelected(value);
    }
    committed.current = value;
  }, [value]);
  const choose = (n: number) => {
    const next = Math.max(0, Math.min(count - 1, n));
    ref.current?.scrollTo({ y: next * ROW, animated: false });
    setSelected(next);
    committed.current = next;
    onChange(next);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)));
    setSelected(next);
    // RN Web emits onScroll but not drag/momentum-end; only a real gesture may commit.
    if (Platform.OS === 'web' && webGesture.current && next !== committed.current) {
      committed.current = next;
      onChange(next);
    }
  };
  const commit = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragging.current = false;
    const next = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.y / ROW)));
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
          contentContainerStyle={{ paddingVertical: ROW }} contentOffset={{ x: 0, y: initial * ROW }}
          onContentSizeChange={() => {
            if (mounted.current) return;
            mounted.current = true;
            ref.current?.scrollTo({ y: initial * ROW, animated: false });
          }}
          snapToInterval={ROW} decelerationRate="fast" bounces={false} overScrollMode="never"
          onScroll={onScroll} onScrollBeginDrag={() => { dragging.current = true; }}
          onScrollEndDrag={commit} onMomentumScrollEnd={commit}
          scrollEventThrottle={32} keyboardShouldPersistTaps="handled">
          {Array.from({ length: count }, (_, i) => (
            <Press key={i} onPress={() => choose(i)} style={st.wheelRow}>
              <Txt v="number" style={{ fontSize: 26, opacity: i === selected ? 1 : 0.3 }}>{pad(i)}</Txt>
            </Press>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

/** `onChange` is a state setter, so the hour and minute columns never overwrite each other's change. */
export function StartClock({ value, color, onChange }: { value: number; color: string; onChange: Dispatch<SetStateAction<number>> }) {
  const st = useSt();
  return (
    <View style={st.clock}>
      <ClockColumn label="Giờ" count={24} value={Math.floor(value / 60)} color={color} onChange={(h) => onChange((v) => h * 60 + (v % 60))} />
      <Txt v="number" style={{ marginTop: 20 }}>:</Txt>
      <ClockColumn label="Phút" count={60} value={value % 60} color={color} onChange={(m) => onChange((v) => Math.floor(v / 60) * 60 + m)} />
    </View>
  );
}

const PRESETS = [15, 30, 60, 90];
const presetLabel = (m: number) => (m === 60 ? '1g' : m === 90 ? '1,5g' : `${m}p`);

/** A few common lengths plus a field for an exact one. */
export function DurationPicker({ value, color, onChange }: { value: number; color: string; onChange: (n: number) => void }) {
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
      <View style={[st.row, { flexWrap: 'nowrap' }]}>
        <Chip fill selected={!custom && value === 0} color={color} label="Không" onPress={() => { setCustom(false); onChange(0); }} />
        {PRESETS.map((m) => (
          <Chip fill key={m} selected={!custom && value === m} color={color} label={presetLabel(m)} onPress={() => { setCustom(false); onChange(m); }} />
        ))}
        <Chip fill selected={custom} color={color} label="Khác" onPress={() => {
          setCustom(true);
          setHours(String(Math.floor(value / 60))); setMinutes(String(value % 60));
        }} />
      </View>
      {custom && (
        <View style={st.fields}>
          <TextInput value={hours} onChangeText={(v) => edit(v, minutes)} keyboardType="number-pad" accessibilityLabel="Số giờ" style={st.input} maxLength={2} selectTextOnFocus />
          <Txt v="label">giờ</Txt>
          <TextInput value={minutes} onChangeText={(v) => edit(hours, v)} keyboardType="number-pad" accessibilityLabel="Số phút" style={st.input} maxLength={2} selectTextOnFocus />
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
          <Press key={c} onPress={() => { onChange(c); setHexOpen(false); setHex(c.slice(1).toUpperCase()); }} accessibilityLabel={`Màu ${c}`}
            style={[st.swatchRing, ringStyle, c.toLowerCase() === value.toLowerCase() && { borderColor: c }]}>
            <View style={[dot, { backgroundColor: c }]} />
          </Press>
        ))}
        <Press onPress={() => setHexOpen((v) => !v)} accessibilityLabel="Nhập mã màu"
          style={[st.swatchRing, ringStyle, !inPalette && { borderColor: value }]}>
          <View style={[dot, { backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' }]}><Txt v="label">#</Txt></View>
        </Press>
      </View>
      {hexOpen && (
        <View style={[st.fields, { marginTop: 8 }]}>
          <View style={[st.swatch, { backgroundColor: isHex(hex) ? `#${hex}` : t.faint }]} />
          <Txt v="label">#</Txt>
          <TextInput value={hex} autoCapitalize="characters" autoCorrect={false} maxLength={6} accessibilityLabel="Mã màu hex"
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
  swatchRing: { borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: R.control },
}));
