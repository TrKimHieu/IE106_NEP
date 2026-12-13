import { router } from 'expo-router';
import type { MascotState } from '@/components/mascot';
import { MascotSay } from '@/components/mascot/MascotSay';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { TimeWheel } from '@/components/TimeWheel';
import { Button, Press, Txt } from '@/components/ui';
import { askReminderPermission } from '@/lib/reminders';
import { useStore } from '@/store';
import { layoutAnim } from '@/lib/motion';
import { useViewport, CONTENT_MAX_WIDTH } from '@/lib/responsive';
import { R, makeStyles, useTheme } from '@/lib/theme';

// The mascot asks each question; the title and note stay for scanning.
const STEPS: { title: string; note: string; mood: MascotState; say: string }[] = [
  { title: 'Giờ thức dậy', note: 'Mốc đầu ngày trên lịch trình.', mood: 'happy', say: 'Chào bạn! Bạn hay thức dậy lúc mấy giờ?' },
  { title: 'Giờ đi ngủ', note: 'Mốc cuối ngày trên lịch trình.', mood: 'sleeping', say: 'Còn đi ngủ thì sao? Mình sẽ không xếp việc sau giờ này.' },
  { title: 'Nhắc nhở', note: 'Thông báo khi tác vụ sắp bắt đầu.', mood: 'alerting', say: 'Cho mình nhắc bạn khi việc sắp bắt đầu nhé?' },
];

/** First-run setup: the two daily anchors and reminders. Everything here is editable later in Hồ sơ. */
export default function Onboarding() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const vp = useViewport();
  // Landscape phones have ~half the height, so the wheel loses two rows and the
  // copy tightens up rather than overflowing the footer.
  const compact = vp.short;
  const [step, setStep] = useState(0);
  // Animate step changes only: an entering animation started during the screen transition can leave the step invisible.
  const [moved, setMoved] = useState(false);
  const go = (next: number) => { setMoved(true); setStep(next); };
  const [wake, setWake] = useState(settings.wake);
  const [sleep, setSleep] = useState(settings.sleep);

  const finish = async (notifications: boolean) => {
    dispatch({ type: 'settings', patch: { onboarded: true, wake, sleep, notifications: notifications && (await askReminderPermission()) } });
    router.replace({ pathname: '/guide', params: { from: 'onboarding' } });
  };

  return (
    <View
      style={[
        st.root,
        {
          paddingTop: insets.top + (compact ? 4 : 8),
          paddingBottom: Math.max(insets.bottom, compact ? 8 : 16),
        },
        vp.extraPad(20),
      ]}>
      <View style={[st.topBar, st.column, compact && st.topBarCompact]}>
        {step === 0 ? (
          <View style={{ width: compact ? 40 : 48 }} />
        ) : (
          <Press onPress={() => go(step - 1)} style={[st.back, compact && st.backCompact]} accessibilityRole="button" accessibilityLabel="Quay lại">
            <Icon name="chevronLeft" size={compact ? 20 : 22} color={t.text} />
          </Press>
        )}
        <View style={st.progress} accessibilityLabel={`Bước ${step + 1} trên ${STEPS.length}`}>
          <Txt v="label">{step + 1}/{STEPS.length}</Txt>
          {STEPS.map((s, i) => (
            <View key={s.title} style={[st.seg, { backgroundColor: i <= step ? t.accentStrong : t.faint }]} />
          ))}
        </View>
        <Press onPress={() => finish(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Bỏ qua thiết lập">
          <Txt v="label" color={t.sub}>
            Bỏ qua
          </Txt>
        </Press>
      </View>

      <Animated.View key={step} entering={moved ? layoutAnim(FadeInRight.duration(240)) : undefined} style={[st.body, st.column, compact && st.bodyCompact]}>
        <Txt v={compact ? 'h1' : 'display'} accessibilityRole="header">
          {STEPS[step].title}
        </Txt>
        <Txt v="sub" style={{ marginTop: compact ? 4 : 8 }}>
          {STEPS[step].note}
        </Txt>
        {step < 2 && <MascotSay state={STEPS[step].mood} size={compact ? 40 : 52} style={{ marginTop: compact ? 8 : 20 }}>{STEPS[step].say}</MascotSay>}
        <View style={{ flex: 1, justifyContent: 'center', alignItems: step === 2 ? 'center' : 'stretch' }}>
          {step === 0 && <TimeWheel value={wake} onChange={setWake} color={t.accent} rows={compact ? 3 : 5} />}
          {step === 1 && <TimeWheel value={sleep} onChange={setSleep} color={t.accent} rows={compact ? 3 : 5} />}
          {step === 2 && (
            <MascotSay state={STEPS[2].mood} size={compact ? 72 : 128} stack>{STEPS[2].say}</MascotSay>
          )}
        </View>
      </Animated.View>

      <View style={[st.footer, st.column, compact && st.footerCompact]}>
        {step < STEPS.length - 1 ? (
          <Button label="Tiếp tục" onPress={() => go(step + 1)} style={compact ? st.btnCompact : undefined} />
        ) : (
          <View style={{ gap: 8 }}>
            <Button label="Bật nhắc nhở" icon="bell" onPress={() => finish(true)} style={compact ? st.btnCompact : undefined} />
            <Button label="Không bật" variant="ghost" onPress={() => finish(false)} style={compact ? st.btnCompact : undefined} />
          </View>
        )}
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  // One-time flow still respects the wide-screen reading column.
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48, gap: 16 },
  topBarCompact: { height: 40 },
  back: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  backCompact: { width: 40, height: 40 },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2 },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 28 },
  bodyCompact: { paddingTop: 8 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  footerCompact: { paddingTop: 6 },
  btnCompact: { height: 48 },
}));
