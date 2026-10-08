import QRCode from 'qrcode';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { color as c, radius, space, TOUCH } from '@/theme';
import { tap } from '@/lib/feedback';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

/** Setting row: the whole 56pt row toggles the switch. */
export function SwitchRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }}
      onPress={() => { tap(); onChange(!value); }} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.ink100 }]}>
      <View style={{ flex: 1 }}>
        <Txt v="bodyStrong">{label}</Txt>
        {hint ? <Txt v="caption" color={c.ink600}>{hint}</Txt> : null}
      </View>
      <Switch value={value} onValueChange={v => { tap(); onChange(v); }} trackColor={{ true: c.co500, false: c.ink300 }} thumbColor={c.white}
        accessibilityElementsHidden importantForAccessibility="no" />
    </Pressable>
  );
}

/** − value + with 48pt buttons. */
export function Stepper({ label, value, onChange, min, max, step = 1, format = String }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string;
}) {
  return (
    <View style={s.stepper} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}>
      <Txt v="bodyStrong" style={{ flex: 1 }}>{label}</Txt>
      <IconButton icon="minus" label={`Giảm ${label}`} onPress={() => onChange(Math.max(min, value - step))} />
      <Txt v="head" style={{ minWidth: 72, textAlign: 'center' }}>{format(value)}</Txt>
      <IconButton icon="plus" label={`Tăng ${label}`} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

export function QR({ value, size = 176 }: { value: string; size?: number }) {
  const { n, d } = useMemo(() => {
    const m = QRCode.create(value, { errorCorrectionLevel: 'M' }).modules;
    let path = '';
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.data[y * m.size + x]) path += `M${x} ${y}h1v1h-1z`;
    return { n: m.size, d: path };
  }, [value]);
  return (
    <View style={s.qr} accessibilityRole="image" accessibilityLabel="Mã QR mời tham gia chuyến đi">
      <Svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`}>
        <Rect x={-2} y={-2} width={n + 4} height={n + 4} fill={c.white} />
        <Path d={d} fill={c.ink900} />
      </Svg>
    </View>
  );
}

/** Header bell with unread count. */
export function BellButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <View>
      <IconButton icon="bell" label={count ? `Thông báo, ${count} chưa đọc` : 'Thông báo'} variant="header" onPress={onPress} />
      {count > 0 && <View style={s.badge} pointerEvents="none"><Txt v="captionStrong" color={c.co700}>{count > 9 ? '9+' : count}</Txt></View>}
    </View>
  );
}

export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return <View style={s.title}><Txt v="head" accessibilityRole="header">{title}</Txt>{right}</View>;
}

export function StatTile({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <View style={s.stat}>
      <Icon name={icon} color={c.co600} />
      <Txt v="title" style={{ marginTop: space.s1 }}>{value}</Txt>
      <Txt v="caption" color={c.ink600}>{label}</Txt>
    </View>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.card, backgroundColor: c.white },
  stepper: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.card, backgroundColor: c.white, borderWidth: 1, borderColor: c.ink200 },
  qr: { alignSelf: 'center', padding: space.s1, borderRadius: radius.card, backgroundColor: c.white, borderWidth: 1, borderColor: c.ink200 },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 4, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.co500 },
  title: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: TOUCH },
  stat: { flex: 1, minWidth: '45%', backgroundColor: c.white, borderRadius: radius.card, padding: space.s2 },
});
