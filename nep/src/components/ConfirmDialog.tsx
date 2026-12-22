import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { FullWindowOverlay } from 'react-native-screens';

import { onConfirmRequest, type ConfirmRequest } from '@/lib/confirm';
import { layoutAnim } from '@/lib/motion';
import { R, makeStyles, useTheme } from '@/lib/theme';

import { Button, Txt } from './ui';

/**
 * Replaces the system alert, whose two buttons share one colour on Android.
 * The destructive button is filled red; "Hủy" is neutral and sits apart below it.
 */
export function ConfirmDialog() {
  const t = useTheme();
  const st = useSt();
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  useEffect(() => onConfirmRequest(setRequest), []);
  if (!request) return null;

  const cancel = () => setRequest(null);
  const body = (
    <View style={st.root} accessibilityViewIsModal>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.scrim }]} onPress={cancel} accessibilityLabel="Đóng" />
      <Animated.View entering={layoutAnim(FadeIn.duration(160))} style={st.card} role="alertdialog" aria-label={request.title}>
        <Txt v="h2" accessibilityRole="header">{request.title}</Txt>
        <Txt v="sub">{request.msg}</Txt>
        <View style={st.actions}>
          <Button label={request.okLabel} color={t.danger} onPress={() => { setRequest(null); request.onOk(); }} />
          <Button label="Hủy" variant="surface" style={{ backgroundColor: t.chip }} onPress={cancel} />
        </View>
      </Animated.View>
    </View>
  );

  // iOS cannot present a Modal over an open Sheet or a modal screen, so it gets its own window there.
  if (Platform.OS === 'ios') return <FullWindowOverlay><View style={StyleSheet.absoluteFill}>{body}</View></FullWindowOverlay>;
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={cancel}>{body}</Modal>;
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, backgroundColor: t.raised, borderRadius: R.card, padding: 20, gap: 8 },
  actions: { gap: 12, marginTop: 12 },
}));
