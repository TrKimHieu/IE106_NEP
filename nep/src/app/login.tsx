import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthField } from '@/components/auth/AuthField';
import { AuthAlt, AuthShell } from '@/components/auth/AuthShell';
import { SocialLogin } from '@/components/auth/SocialLogin';
import { MascotSay } from '@/components/mascot/MascotSay';
import { Button, Press, SubtaskMark, Txt } from '@/components/ui';
import { emailError, passwordError } from '@/lib/authForm';
import { useEnterApp } from '@/lib/authSession';
import { makeStyles, useTheme } from '@/lib/theme';
import { useStore } from '@/store';

/** First screen of the app: email form on top, other accounts below it. Mock: any well-formed email works. */
export default function LoginScreen() {
  const enterApp = useEnterApp();
  const { settings, dispatch } = useStore();
  const t = useTheme();
  const st = useSt();
  // Prefilled when coming back from the password reset.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? settings.savedEmail ?? '');
  const [remember, setRemember] = useState(true);
  const [password, setPassword] = useState('');
  // Errors show only after the first submit, as on sign-up.
  const [tried, setTried] = useState(false);
  const submit = () => {
    setTried(true);
    const e = email.trim();
    if (emailError(e) || passwordError(password)) return;
    dispatch({ type: 'settings', patch: { savedEmail: remember ? e : undefined } });
    enterApp({ email: e, name: e.split('@')[0] });
  };

  return (
    <AuthShell
      hero={<MascotSay state="happy" size={56}>Chào bạn! Mình là Nếp.</MascotSay>}
      title="Đăng nhập"
      sub="Nhập email và mật khẩu của bạn.">
      <AuthField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        placeholder="ban@vidu.com"
        error={tried ? emailError(email) : undefined}
      />
      <AuthField
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        placeholder="Nhập mật khẩu"
        error={tried ? passwordError(password) : undefined}
        onSubmitEditing={submit}
      />
      <View style={st.options}>
        <Press onPress={() => setRemember((v) => !v)} style={st.option} accessibilityRole="checkbox" accessibilityState={{ checked: remember }}>
          <SubtaskMark done={remember} color={t.accentStrong} />
          <Txt v="label">Ghi nhớ email</Txt>
        </Press>
        <Press onPress={() => router.push('/forgot')} style={st.option} accessibilityRole="link">
          <Txt v="label" color={t.accentText}>
            Quên mật khẩu?
          </Txt>
        </Press>
      </View>

      <Button label="Đăng nhập" onPress={submit} />

      <View style={st.divider}>
        <View style={st.line} />
        <Txt v="caption">Hoặc tiếp tục với</Txt>
        <View style={st.line} />
      </View>
      <SocialLogin onSignedIn={enterApp} />

      <AuthAlt text="Chưa có tài khoản?" action="Đăng ký" onPress={() => router.push('/register')} />

      <Button label="Dùng thử không cần tài khoản" variant="ghost" onPress={() => enterApp({ email: '', name: 'Khách' })} />
    </AuthShell>
  );
}

const useSt = makeStyles((t) => ({
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 14 },
  line: { flex: 1, height: 1, backgroundColor: t.faint },
}));
