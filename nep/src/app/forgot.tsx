import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthField } from '@/components/AuthField';
import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Press, Txt } from '@/components/ui';
import { DEMO_CODE, isCode, isEmail, resetErrors } from '@/lib/authForm';
import { makeStyles, useTheme } from '@/lib/theme';

type Step = 'email' | 'code' | 'reset';
const ORDER: Step[] = ['email', 'code', 'reset'];

/** Mock password reset in three steps; nothing is sent or changed. */
export default function ForgotScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const { toast } = useFeedback();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [tried, setTried] = useState(false);
  const pwErrors = tried ? resetErrors(pw) : {};

  const back = () => (step === 'email' ? router.replace('/login') : setStep(ORDER[ORDER.indexOf(step) - 1]));
  const finish = () => {
    setTried(true);
    if (Object.keys(resetErrors(pw)).length) return;
    toast({ message: 'Đã đổi mật khẩu', icon: 'checkCircle' });
    router.replace({ pathname: '/login', params: { email: email.trim() } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.root}>
      <ScrollView contentContainerStyle={[st.scroll, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Press onPress={back} hitSlop={12} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
          <Icon name="chevronLeft" size={24} color={t.text} />
        </Press>
        <Txt v="caption" color={t.sub}>Bước {ORDER.indexOf(step) + 1}/3</Txt>
        <Txt v="display" accessibilityRole="header">{step === 'reset' ? 'Mật khẩu mới' : 'Quên mật khẩu'}</Txt>

        {step === 'email' && (
          <>
            <Txt v="sub" style={st.lead}>Nhập email bạn đã đăng ký, Nếp sẽ gửi mã xác nhận.</Txt>
            <AuthField label="Email" value={email} onChangeText={setEmail} placeholder="ban@vidu.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            <Button label="Gửi mã" disabled={!isEmail(email)} onPress={() => setStep('code')} />
          </>
        )}

        {step === 'code' && (
          <>
            <Txt v="sub" style={st.lead}>Đã gửi mã tới {email.trim()}</Txt>
            <AuthField label="Mã 6 số" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} placeholder="••••••" keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" />
            <Txt v="caption" color={t.sub} style={{ marginBottom: 12 }}>Mã demo: {DEMO_CODE}</Txt>
            <Button label="Tiếp tục" disabled={!isCode(code)} onPress={() => setStep('reset')} />
            <Press onPress={() => toast({ message: 'Đã gửi lại mã', icon: 'mail' })} style={st.link} accessibilityRole="button">
              <Txt v="label" color={t.accentText}>Gửi lại mã</Txt>
            </Press>
          </>
        )}

        {step === 'reset' && (
          <>
            <Txt v="sub" style={st.lead}>Đặt mật khẩu mới cho {email.trim()}.</Txt>
            <AuthField label="Mật khẩu mới" value={pw.password} onChangeText={(v) => setPw((p) => ({ ...p, password: v }))} placeholder="Từ 6 ký tự" secureTextEntry autoComplete="new-password" error={pwErrors.password} />
            <AuthField label="Nhập lại mật khẩu" value={pw.confirm} onChangeText={(v) => setPw((p) => ({ ...p, confirm: v }))} placeholder="••••••" secureTextEntry autoComplete="new-password" error={pwErrors.confirm} onSubmitEditing={finish} />
            <Button label="Đổi mật khẩu" style={{ marginTop: 8 }} onPress={finish} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { paddingHorizontal: 24, gap: 4 },
  back: { width: 44, height: 44, justifyContent: 'center', marginLeft: -8, marginBottom: 8 },
  lead: { marginTop: 4, marginBottom: 20 },
  link: { alignSelf: 'center', paddingVertical: 14 },
}));
