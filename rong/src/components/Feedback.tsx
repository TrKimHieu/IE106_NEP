import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/store';
import { color as c, elevation, radius, space, TAB_BAR_HEIGHT, TOUCH } from '@/theme';
import { tap } from '@/lib/feedback';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export function Banner({ tone, title, body }: { tone: 'ok' | 'err'; title: string; body: string }) {
  const [bg, fg, icon]: [string, string, IconName] = tone === 'ok' ? [c.ok100, c.ok700, 'check'] : [c.err100, c.err700, 'alert'];
  return (
    <View style={[s.banner, { backgroundColor: bg }]} accessibilityRole="alert">
      <Icon name={icon} color={fg} />
      <View style={{ flex: 1 }}>
        <Txt v="bodyStrong" color={fg}>{title}</Txt>
        <Txt v="labelRegular" color={fg}>{body}</Txt>
      </View>
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={s.empty}>
      <View style={s.ill}><Icon name={icon} size={48} color={c.co500} strokeWidth={1.6} /></View>
      <Txt v="head" style={{ textAlign: 'center' }}>{title}</Txt>
      <Txt v="labelRegular" color={c.ink600} style={{ textAlign: 'center', marginTop: space.s1 }}>{body}</Txt>
    </View>
  );
}

export function InfoRow({ icon, text, tone = 'neutral' }: { icon: IconName; text: string; tone?: 'neutral' | 'co' }) {
  const [bg, fg] = tone === 'co' ? [c.co50, c.co700] : [c.ink50, c.ink700];
  return (
    <View style={[s.info, { backgroundColor: bg }]}>
      <Icon name={icon} size={16} color={fg} />
      <Txt v="labelRegular" color={fg} style={{ flex: 1 }}>{text}</Txt>
    </View>
  );
}

/** Global toast, shown above the tab bar (thumb zone). Undo toasts stay 5 s, others 2.6 s. */
export function ToastHost() {
  const toast = useStore(st => st.toast);
  const hide = useStore(st => st.hideToast);
  const undo = useStore(st => st.undoLast);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, toast.undo ? 5000 : 2600);
    return () => clearTimeout(t);
  }, [toast, hide]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[s.toastWrap, { bottom: insets.bottom + TAB_BAR_HEIGHT + space.s2 }]}>
      <View style={[s.toast, elevation.float]} accessibilityLiveRegion="polite" accessibilityRole="alert">
        <Txt v="labelRegular" color={c.white} style={{ flex: 1 }}>{toast.msg}</Txt>
        {toast.undo && (
          <Pressable accessibilityRole="button" accessibilityLabel="Hoàn tác" onPress={() => { tap(); undo(); }}
            style={({ pressed }) => [s.undo, pressed && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
            <Txt v="bodyStrong" color={c.sun400}>Hoàn tác</Txt>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  banner: { borderRadius: radius.card, padding: space.s2, flexDirection: 'row', gap: space.s2, alignItems: 'flex-start' },
  empty: { paddingVertical: space.s4, paddingHorizontal: space.s2, alignItems: 'center' },
  ill: { width: 96, height: 96, borderRadius: 48, backgroundColor: c.co50, alignItems: 'center', justifyContent: 'center', marginBottom: space.s2 },
  info: { flexDirection: 'row', alignItems: 'center', gap: space.s1, minHeight: TOUCH, borderRadius: radius.control, paddingHorizontal: space.s2, paddingVertical: space.s1, marginTop: space.s2 },
  toastWrap: { position: 'absolute', left: space.s2, right: space.s2 },
  toast: { backgroundColor: c.ink900, borderRadius: radius.control, minHeight: 56, paddingLeft: space.s2, paddingRight: space.s1, flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  undo: { minHeight: TOUCH, paddingHorizontal: space.s2, borderRadius: radius.control, justifyContent: 'center' },
});
