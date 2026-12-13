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
  const valid = isEmail(email) && password.length > 0;

  return (
    <AuthShell
      onBack={() => router.replace('/welcome')}
      title="Đăng nhập"
      sub="Nhập email và mật khẩu của bạn."
      terms="Bản demo: dữ liệu chỉ lưu trên máy này.">
      <AuthField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        placeholder="ban@vidu.com"
      />
      <AuthField
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        placeholder="••••••"
      />
      <Press onPress={() => router.push('/forgot')} hitSlop={8} style={st.forgot} accessibilityRole="link">
        <Txt v="label" color={t.accentText}>
          Quên mật khẩu?
        </Txt>
      </Press>

      <Button
        label="Đăng nhập"
        disabled={!valid}
        style={st.submit}
        onPress={() => {
          const e = email.trim();
          enterApp({ email: e, name: e.split('@')[0] });
        }}
      />

      <AuthAlt text="Chưa có tài khoản?" action="Đăng ký" onPress={() => router.push('/register')} />

      <Button label="Dùng thử không cần tài khoản" variant="ghost" onPress={() => enterApp({ email: '', name: 'Khách' })} />
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  forgot: { alignSelf: 'flex-end', paddingVertical: 6, marginBottom: 12 },
  submit: { marginBottom: 4 },
}));
