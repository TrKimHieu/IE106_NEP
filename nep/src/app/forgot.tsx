import { EASE_OUT, TIMING, layoutAnim } from '@/lib/motion';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useState } from 'react';

import { AuthField } from '@/components/auth/AuthField';
import { AuthShell } from '@/components/auth/AuthShell';
import { useFeedback } from '@/components/Feedback';
import { Button } from '@/components/ui';
import { PASSWORD_MIN, SAMPLE_CODE, emailError, isCode, resetErrors } from '@/lib/authForm';
import { makeStyles } from '@/lib/theme';

type Step = 'email' | 'code' | 'reset';
const ORDER: Step[] = ['email', 'code', 'reset'];

const TITLE: Record<Step, string> = {
  email: 'Quên mật khẩu',
  code: 'Nhập mã xác nhận',
  reset: 'Mật khẩu mới',
};

const SUB: Record<Step, string> = {
  email: 'Nhập email để thử quy trình đặt lại mật khẩu.',
  code: `Bản dùng thử không gửi email. Nhập mã mẫu ${SAMPLE_CODE} để tiếp tục.`,
  reset: 'Thử đặt mật khẩu mới. Mật khẩu này không được lưu.',
};

/** Mock password reset in three steps; nothing is sent or changed. */
export default function ForgotScreen() {
  const st = useSt();
  const { toast } = useFeedback();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState({ password: '', confirm: '' });
  const [tried, setTried] = useState(false);
  const pwErrors = tried ? resetErrors(pw) : {};

  // Animate step changes only: an entering animation started during the screen transition can leave the form invisible.
  const [moved, setMoved] = useState(false);
  const go = (next: Step) => { setMoved(true); setTried(false); setStep(next); };
  const back = () => (step === 'email' ? router.replace('/login') : go(ORDER[ORDER.indexOf(step) - 1]));
  const sendEmail = () => (emailError(email) ? setTried(true) : go('code'));
  const checkCode = () => (isCode(code) ? go('reset') : setTried(true));
  const finish = () => {
    setTried(true);
    if (Object.keys(resetErrors(pw)).length) return;
    toast({ message: 'Đã hoàn tất thử đổi mật khẩu', icon: 'checkCircle' });
    router.replace({ pathname: '/login', params: { email: email.trim() } });
  };

  return (
    <AuthShell onBack={back} eyebrow={`Bước ${ORDER.indexOf(step) + 1}/${ORDER.length}`} title={TITLE[step]} sub={SUB[step]}>
      <Animated.View key={step} entering={moved ? layoutAnim(FadeInRight.duration(TIMING.base.duration).easing(EASE_OUT)) : undefined}>
      {step === 'email' && (
        <>
          <AuthField label="Email" value={email} onChangeText={setEmail} placeholder="ban@vidu.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
            error={tried ? emailError(email) : undefined} onSubmitEditing={sendEmail} />
          <Button label="Nhận mã xác nhận" style={st.submit} onPress={sendEmail} />
        </>
      )}

      {step === 'code' && (
        <>
          <AuthField
            label="Mã 6 số"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            placeholder="6 chữ số"
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            error={tried && !isCode(code) ? code ? `Mã cần đủ 6 chữ số, còn thiếu ${6 - code.length}` : 'Bạn chưa nhập mã xác nhận' : undefined}
            onSubmitEditing={checkCode}
          />
          <Button label="Tiếp tục" style={st.submit} onPress={checkCode} />
        </>
      )}

      {step === 'reset' && (
        <>
          <AuthField
            label="Mật khẩu mới"
            value={pw.password}
            onChangeText={(v) => setPw((p) => ({ ...p, password: v }))}
            placeholder="Tạo mật khẩu mới"
            hint={`Cần ít nhất ${PASSWORD_MIN} ký tự`}
            secureTextEntry
            autoComplete="new-password"
            error={pwErrors.password}
          />
          <AuthField
            label="Nhập lại mật khẩu"
            value={pw.confirm}
            onChangeText={(v) => setPw((p) => ({ ...p, confirm: v }))}
            placeholder="Gõ lại mật khẩu ở trên"
            secureTextEntry
            autoComplete="new-password"
            error={pwErrors.confirm}
            onSubmitEditing={finish}
          />
          <Button label="Hoàn tất" style={st.submit} onPress={finish} />
        </>
      )}
      </Animated.View>
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  submit: { marginTop: 8, marginBottom: 8 },
}));
