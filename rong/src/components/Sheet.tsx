// Bottom sheet built on Modal + Animated (no extra native dependency, works in Expo Go).
import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color as c, motion, radius, space } from '@/theme';
import { useReducedMotion } from '@/lib/feedback';
import { IconButton } from './Button';
import { Txt } from './Txt';

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const [mounted, setMounted] = useState(visible);
  const [anim] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  // stay mounted while the closing animation runs; mount as soon as we become visible
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const native = Platform.OS !== 'web';
    if (visible) {
      Animated.timing(anim, { toValue: 1, duration: reduced ? 0 : motion.sheet, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    } else {
      Animated.timing(anim, { toValue: 0, duration: reduced ? 0 : motion.state, useNativeDriver: native }).start(() => setMounted(false));
    }
  }, [visible, reduced, anim]);

  if (!mounted) return null;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [640, 0] });
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: anim }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Đóng" />
        </Animated.View>
        <Animated.View style={[s.sheet, { transform: [{ translateY }] }]} accessibilityViewIsModal>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetHeader({ title, subtitle, onBack, onClose, eyebrow }: { title: string; subtitle?: string; eyebrow?: string; onBack?: () => void; onClose?: () => void }) {
  return (
    <View>
      <View style={s.grab} />
      <View style={s.head}>
        {onBack && <IconButton icon="back" label="Quay lại" onPress={onBack} />}
        <View style={{ flex: 1 }}>
          {eyebrow ? <Txt v="caption" color={c.ink600}>{eyebrow}</Txt> : null}
          <Txt v="title" accessibilityRole="header">{title}</Txt>
          {subtitle ? <Txt v="labelRegular" color={c.ink600}>{subtitle}</Txt> : null}
        </View>
        {onClose && <IconButton icon="x" label="Đóng" onPress={onClose} />}
      </View>
    </View>
  );
}

export function SheetHero({ uri, onClose }: { uri: string; onClose: () => void }) {
  return (
    <View style={s.hero}>
      <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" />
      <IconButton icon="x" label="Đóng" variant="float" onPress={onClose} style={s.heroClose} />
    </View>
  );
}

export function SheetBody({ children }: { children: ReactNode }) {
  return <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>;
}

export function SheetFooter({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.foot, { paddingBottom: insets.bottom + space.s2 }]}>{children}</View>;
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: c.white, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, maxHeight: '92%', overflow: 'hidden' },
  grab: { width: 40, height: 4, borderRadius: 2, backgroundColor: c.ink300, alignSelf: 'center', marginTop: space.s1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingHorizontal: space.s2, paddingTop: space.s1 },
  hero: { height: 176, backgroundColor: c.ink200 },
  heroClose: { position: 'absolute', right: space.s2, top: space.s2 },
  body: { padding: space.s2 },
  foot: { flexDirection: 'row', gap: space.s1, paddingHorizontal: space.s2, paddingTop: space.s1, borderTopWidth: 1, borderTopColor: c.ink100 },
});
