import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthField } from '@/components/auth/AuthField';
import { AuthAlt, AuthShell } from '@/components/auth/AuthShell';
import { Button, Press, Txt } from '@/components/ui';
import { isEmail } from '@/lib/authForm';
import { useEnterApp } from '@/lib/authSession';
import { makeStyles, useTheme } from '@/lib/theme';

/** Email and password form, opened from /welcome. Mock: any well-formed email works. */
export default function LoginScreen() {
  const enterApp = useEnterApp();
  const t = useTheme();
  const st = useSt();
  // Prefilled when coming back from the password reset.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  // Errors show only after the first submit, as on sign-up.
  const [tried, setTried] = useState(false);
  const submit = () => {
    setTried(true);
    const e = email.trim();
    if (!isEmail(e) || !password) return;
    enterApp({ email: e, name: e.split('@')[0] });
  };

  return (
    <AuthShell
      onBack={() => router.replace('/welcome')}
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
        error={tried && !isEmail(email) ? 'Email chưa đúng' : undefined}
      />
      <AuthField
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        placeholder="Nhập mật khẩu"
        error={tried && !password ? 'Nhập mật khẩu' : undefined}
        onSubmitEditing={submit}
      />
      <Press onPress={() => router.push('/forgot')} hitSlop={8} style={st.forgot} accessibilityRole="link">
        <Txt v="label" color={t.accentText}>
          Quên mật khẩu?
        </Txt>
      </Press>

      <Button label="Đăng nhập" style={st.submit} onPress={submit} />

      <AuthAlt text="Chưa có tài khoản?" action="Đăng ký" onPress={() => router.push('/register')} />

      <Button label="Dùng thử không cần tài khoản" variant="ghost" onPress={() => enterApp({ email: '', name: 'Khách' })} />
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  forgot: { alignSelf: 'flex-end', paddingVertical: 6, marginBottom: 12 },
  submit: { marginBottom: 4 },
}));
