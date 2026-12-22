import { router } from 'expo-router';
import { useState } from 'react';

import { AuthField } from '@/components/auth/AuthField';
import { AuthAlt, AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui';
import { PASSWORD_MIN, signupErrors } from '@/lib/authForm';
import { useEnterApp } from '@/lib/authSession';
import { makeStyles } from '@/lib/theme';

/** Mock sign-up: checks the form, then just opens a session (no account is stored). */
export default function RegisterScreen() {
  const enterApp = useEnterApp('register');
  const st = useSt();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  // Errors show only after the first submit, then update as the user types.
  const [tried, setTried] = useState(false);
  const errors = tried ? signupErrors(form) : {};
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    setTried(true);
    if (Object.keys(signupErrors(form)).length) return;
    enterApp({ email: form.email.trim(), name: form.name.trim() });
  };

  return (
    <AuthShell
      onBack={() => router.replace('/login')}
      title="Tạo tài khoản"
      sub="Bắt đầu xây nếp sống của bạn.">
      <AuthField label="Tên" value={form.name} onChangeText={set('name')} placeholder="Tên hiển thị" autoComplete="name" error={errors.name} />
      <AuthField
        label="Email"
        value={form.email}
        onChangeText={set('email')}
        placeholder="ban@vidu.com"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        error={errors.email}
      />
      <AuthField
        label="Mật khẩu"
        value={form.password}
        onChangeText={set('password')}
        placeholder="Tạo mật khẩu"
        hint={`Cần ít nhất ${PASSWORD_MIN} ký tự`}
        secureTextEntry
        autoComplete="new-password"
        error={errors.password}
      />
      <AuthField
        label="Nhập lại mật khẩu"
        value={form.confirm}
        onChangeText={set('confirm')}
        placeholder="Gõ lại mật khẩu ở trên"
        secureTextEntry
        autoComplete="new-password"
        error={errors.confirm}
        onSubmitEditing={submit}
      />

      <Button label="Tạo tài khoản" style={st.submit} onPress={submit} />

      <AuthAlt text="Đã có tài khoản?" action="Đăng nhập" onPress={() => router.replace('/login')} />
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  submit: { marginTop: 8 },
}));
