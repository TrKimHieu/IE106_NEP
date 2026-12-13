import { router } from 'expo-router';
import { useState } from 'react';

import { AuthField } from '@/components/auth/AuthField';
import { AuthShell } from '@/components/auth/AuthShell';
import { useFeedback } from '@/components/Feedback';
import { Button, Txt } from '@/components/ui';
import { DEMO_CODE, isCode, isEmail, resetErrors } from '@/lib/authForm';
import { makeStyles, useTheme } from '@/lib/theme';

type Step = 'email' | 'code' | 'reset';
const ORDER: Step[] = ['email', 'code', 'reset'];

const TITLE: Record<Step, string> = {
  email: 'Quên mật khẩu',
  code: 'Nhập mã xác nhận',
  reset: 'Mật khẩu mới',
};

/** Mock password reset in three steps; nothing is sent or changed. */
export default function ForgotScreen() {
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
    toast({ message: 'Đã hoàn tất thử đổi mật khẩu', icon: 'checkCircle' });
    router.replace({ pathname: '/login', params: { email: email.trim() } });
  };

  return (
    <AuthShell onBack={back} eyebrow={`Bước ${ORDER.indexOf(step) + 1}/${ORDER.length}`} title={TITLE[step]}>
      {step === 'email' && (
        <>
          <Txt v="sub" style={st.lead}>
            Nhập email để thử quy trình đặt lại mật khẩu.
          </Txt>
          <AuthField label="Email" value={email} onChangeText={setEmail} placeholder="ban@vidu.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Button label="Xem mã demo" disabled={!isEmail(email)} style={st.submit} onPress={() => setStep('code')} />
        </>
      )}

      {step === 'code' && (
        <>
          <Txt v="sub" style={st.lead}>
            Dùng mã demo bên dưới để tiếp tục.
          </Txt>
          <AuthField
            label="Mã 6 số"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            placeholder="••••••"
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
          />
          <Txt v="caption" color={t.sub} style={st.hint}>
            Mã demo: {DEMO_CODE}
          </Txt>
          <Button label="Tiếp tục" disabled={!isCode(code)} style={st.submit} onPress={() => setStep('reset')} />
        </>
      )}

      {step === 'reset' && (
        <>
          <Txt v="sub" style={st.lead}>
            Thử đặt mật khẩu mới. Mật khẩu này không được lưu.
          </Txt>
          <AuthField
            label="Mật khẩu mới"
            value={pw.password}
            onChangeText={(v) => setPw((p) => ({ ...p, password: v }))}
            placeholder="Từ 6 ký tự"
            secureTextEntry
            autoComplete="new-password"
            error={pwErrors.password}
          />
          <AuthField
            label="Nhập lại mật khẩu"
            value={pw.confirm}
            onChangeText={(v) => setPw((p) => ({ ...p, confirm: v }))}
            placeholder="••••••"
            secureTextEntry
            autoComplete="new-password"
            error={pwErrors.confirm}
            onSubmitEditing={finish}
          />
          <Button label="Hoàn tất" style={st.submit} onPress={finish} />
        </>
      )}
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  lead: { marginTop: 2, marginBottom: 20 },
  hint: { marginBottom: 12 },
  submit: { marginTop: 8, marginBottom: 8 },
}));
