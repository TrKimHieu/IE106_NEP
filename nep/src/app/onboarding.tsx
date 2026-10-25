import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { TimeWheel } from '@/components/TimeWheel';
import { Button, Press, Txt } from '@/components/ui';
import { useStore } from '@/store';
import { layoutAnim } from '@/lib/motion';
import { R, makeStyles, useTheme } from '@/lib/theme';

const STEPS = [
  { title: 'Giờ thức dậy', note: 'Mốc đầu ngày trên lịch trình.' },
  { title: 'Giờ đi ngủ', note: 'Mốc cuối ngày trên lịch trình.' },
  { title: 'Nhắc nhở', note: 'Thông báo khi task sắp bắt đầu.' },
] as const;

/** First-run setup: the two daily anchors and reminders. Everything here is editable later in Hồ sơ. */
export default function Onboarding() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [step, setStep] = useState(0);
  const [wake, setWake] = useState(settings.wake);
  const [sleep, setSleep] = useState(settings.sleep);

  const finish = (notifications: boolean) => {
    dispatch({ type: 'settings', patch: { onboarded: true, wake, sleep, notifications } });
    router.replace('/');
  };

  return (
    <View style={[st.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={st.topBar}>
        {step === 0 ? (
          <View style={{ width: 48 }} />
        ) : (
          <Press onPress={() => setStep(step - 1)} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
            <Icon name="chevronLeft" size={22} color={t.text} />
          </Press>
        )}
        <View style={st.progress} accessibilityLabel={`Bước ${step + 1} trên ${STEPS.length}`}>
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

      <Animated.View key={step} entering={layoutAnim(FadeInRight.duration(240))} style={st.body}>
        <Txt v="display" accessibilityRole="header">
          {STEPS[step].title}
        </Txt>
        <Txt v="sub" style={{ marginTop: 8 }}>
          {STEPS[step].note}
        </Txt>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: step === 2 ? 'center' : 'stretch' }}>
          {step === 0 && <TimeWheel value={wake} onChange={setWake} color={t.accent} />}
          {step === 1 && <TimeWheel value={sleep} onChange={setSleep} color={t.accent} />}
          {step === 2 && (
            <View style={st.bell}>
              <Icon name="bell" size={56} color={t.onAccent} />
            </View>
          )}
        </View>
      </Animated.View>

      <View style={st.footer}>
        {step < STEPS.length - 1 ? (
          <Button label="Tiếp tục" onPress={() => setStep(step + 1)} />
        ) : (
          <View style={{ gap: 8 }}>
            <Button label="Bật nhắc nhở" icon="bell" onPress={() => finish(true)} />
            <Button label="Không bật" variant="ghost" onPress={() => finish(false)} />
          </View>
        )}
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48, gap: 16 },
  back: { width: 48, height: 48, borderRadius: R.full, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 2 },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 28 },
  bell: { width: 128, height: 128, borderRadius: R.full, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
}));
