import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { color as c, radius, space, TOUCH } from '@/theme';
import { tap } from '@/lib/feedback';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

type Variant = 'cta' | 'secondary' | 'ghost' | 'danger';
const V: Record<Variant, { bg: string; pressed: string; fg: string }> = {
  cta: { bg: c.sun400, pressed: c.sun500, fg: c.ink900 },        // the ONE accent action per screen
  secondary: { bg: c.co50, pressed: c.co100, fg: c.co700 },
  ghost: { bg: c.ink100, pressed: c.ink200, fg: c.ink700 },
  danger: { bg: c.err100, pressed: '#FFC9D2', fg: c.err700 },
};

export function Button({ label, variant = 'secondary', icon, onPress, loading, disabled, style }: {
  label: string; variant?: Variant; icon?: IconName; onPress?: () => void;
  loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = V[variant];
  const off = disabled && !loading;
  const fg = off ? c.ink400 : v.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => { tap(variant === 'cta' ? 'medium' : 'light'); onPress?.(); }}
      style={({ pressed }) => [s.btn, { backgroundColor: off ? c.ink100 : pressed ? v.pressed : v.bg, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}
    >
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Txt v="bodyStrong" color={fg} numberOfLines={1}>{loading ? 'Đang xử lý…' : label}</Txt>
    </Pressable>
  );
}

type IconVariant = 'header' | 'light' | 'on' | 'float';
const IV: Record<IconVariant, { bg: string; pressed: string; fg: string; border?: string }> = {
  header: { bg: c.co600, pressed: c.co700, fg: c.white },   // on the Cobalt header
  light: { bg: c.white, pressed: c.ink200, fg: c.ink700, border: c.ink200 },
  on: { bg: c.co50, pressed: c.co100, fg: c.co600 },          // selected toggle
  float: { bg: c.white, pressed: c.ink100, fg: c.ink700 },    // over photos
};

export function IconButton({ icon, label, variant = 'light', onPress, selected, style }: {
  icon: IconName; label: string; variant?: IconVariant; onPress?: () => void; selected?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const v = IV[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={0}
      onPress={() => { tap(); onPress?.(); }}
      style={({ pressed }) => [s.icon, { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border ?? 'transparent', transform: [{ scale: pressed ? 0.94 : 1 }] }, style]}
    >
      <Icon name={icon} color={v.fg} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: TOUCH, borderRadius: radius.control, paddingHorizontal: space.s2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s1 },
  icon: { width: TOUCH, height: TOUCH, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
