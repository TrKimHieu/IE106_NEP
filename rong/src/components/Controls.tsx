import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { color as c, font, radius, space, TOUCH } from '@/theme';
import { tap } from '@/lib/feedback';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export function Chip({ label, icon, selected, onPress, left }: { label: string; icon?: IconName; selected?: boolean; onPress: () => void; left?: ReactNode }) {
  const fg = selected ? c.white : c.ink700;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected }}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.chip, selected ? s.chipOn : { backgroundColor: pressed ? c.ink100 : c.white }]}
    >
      {left}{icon && <Icon name={icon} size={16} color={fg} />}
      <Txt v="label" color={fg}>{label}</Txt>
    </Pressable>
  );
}

/** A full-width choice row (radio, checkbox or plain). The whole row is the touch target. */
export function OptionRow({ kind = 'radio', selected, onPress, title, subtitle, left, right, style, center }: {
  kind?: 'radio' | 'check' | 'none'; selected: boolean; onPress: () => void; title: string; subtitle?: string;
  left?: ReactNode; right?: ReactNode; style?: StyleProp<ViewStyle>; center?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={kind === 'check' ? 'checkbox' : 'radio'} accessibilityLabel={title}
      accessibilityState={kind === 'check' ? { checked: selected } : { selected }}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.opt, selected && s.optOn, pressed && !selected && { backgroundColor: c.ink100 }, center && { justifyContent: 'center' }, style]}
    >
      {kind === 'radio' && <View style={[s.radio, selected && s.radioOn]} />}
      {kind === 'check' && <View style={[s.check, selected && s.checkOn]}>{selected && <Icon name="check" size={16} color={c.white} strokeWidth={3} />}</View>}
      {left}
      <View style={center ? undefined : { flex: 1 }}>
        <Txt v="bodyStrong">{title}</Txt>
        {subtitle ? <Txt v="caption" color={c.ink600}>{subtitle}</Txt> : null}
      </View>
      {right}
    </Pressable>
  );
}

type Tone = 'sun' | 'co' | 'ok' | 'err';
const TONE: Record<Tone, [string, string]> = { sun: [c.sun100, c.sun800], co: [c.co50, c.co700], ok: [c.ok100, c.ok700], err: [c.err100, c.err700] };
export function Tag({ label, tone = 'sun', icon, style }: { label: string; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const [bg, fg] = TONE[tone];
  return (
    <View style={[s.tag, { backgroundColor: bg }, style]}>
      {icon && <Icon name={icon} size={16} color={fg} />}
      <Txt v="captionStrong" color={fg} numberOfLines={1}>{label}</Txt>
    </View>
  );
}

export function Avatar({ uri, size = 40, ring }: { uri: string; size?: number; ring?: string }) {
  return <Image source={uri} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.ink200, borderWidth: ring ? 2 : 0, borderColor: ring }} />;
}

/** Progress ring for "mức độ kín". */
export function Ring({ value, size = 48 }: { value: number; size?: number }) {
  const r = (size - 8) / 2, len = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Kín ${Math.round(value * 100)} phần trăm`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.co50} strokeWidth={4} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.co500} strokeWidth={4} fill="none" strokeLinecap="round"
          strokeDasharray={`${len * value} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <Txt v="captionStrong" color={c.co700}>{Math.round(value * 100)}%</Txt>
    </View>
  );
}

export function TextField({ label, value, onChangeText, placeholder, error, autoFocus }: {
  label: string; value: string; onChangeText: (t: string) => void; placeholder?: string; error?: string; autoFocus?: boolean;
}) {
  return (
    <View>
      <Txt v="label" style={{ marginBottom: space.s1 }}>{label}</Txt>
      <TextInput
        value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.ink600}
        accessibilityLabel={label} autoFocus={autoFocus} maxFontSizeMultiplier={1.4}
        style={[s.input, error ? s.inputErr : null]}
      />
      {error ? (
        <View style={s.hint}><Icon name="alert" size={16} color={c.err700} /><Txt v="caption" color={c.err700}>{error}</Txt></View>
      ) : null}
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  return (
    <View style={s.search}>
      <Icon name="search" color={c.ink600} />
      <TextInput
        value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.ink600}
        accessibilityLabel={placeholder} returnKeyType="search" maxFontSizeMultiplier={1.4}
        style={s.searchInput}
      />
    </View>
  );
}

export function StepBar({ step, total }: { step: number; total: number }) {
  return (
    <View style={s.steps} accessibilityLabel={`Bước ${step} trên ${total}`}>
      {Array.from({ length: total }, (_, i) => <View key={i} style={[s.step, i < step && { backgroundColor: c.co500 }]} />)}
    </View>
  );
}

const s = StyleSheet.create({
  chip: { minHeight: TOUCH, paddingHorizontal: space.s2, borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', gap: space.s1, borderWidth: 1, borderColor: c.ink200 },
  chipOn: { backgroundColor: c.co500, borderColor: c.co500 },
  opt: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.control, backgroundColor: c.white, borderWidth: 1, borderColor: c.ink200 },
  optOn: { backgroundColor: c.co50, borderColor: c.co500, borderWidth: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: c.ink600 },
  radioOn: { borderWidth: 8, borderColor: c.co500 },
  check: { width: 24, height: 24, borderRadius: radius.sm, borderWidth: 2, borderColor: c.ink600, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: c.co500, borderColor: c.co500 },
  tag: { minHeight: 24, paddingHorizontal: space.s1, borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center', gap: space.s1, alignSelf: 'flex-start' },
  input: { minHeight: TOUCH, borderRadius: radius.control, borderWidth: 1.5, borderColor: c.ink300, backgroundColor: c.white, paddingHorizontal: space.s2, fontFamily: font.semibold, fontSize: 16, color: c.ink900 },
  inputErr: { borderColor: c.err500, borderWidth: 2 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: space.s1, marginTop: space.s1 },
  search: { minHeight: TOUCH, borderRadius: radius.control, backgroundColor: c.white, flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingHorizontal: space.s2 },
  searchInput: { flex: 1, minHeight: TOUCH, fontFamily: font.semibold, fontSize: 16, color: c.ink900 },
  steps: { flexDirection: 'row', gap: space.s1 },
  step: { flex: 1, height: 8, borderRadius: 4, backgroundColor: c.ink200 },
});
