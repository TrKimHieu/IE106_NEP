import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthField } from '@/components/AuthField';
import { Button, Press, Txt } from '@/components/ui';
import { signupErrors } from '@/lib/authForm';
import { makeStyles, useTheme } from '@/lib/theme';
import { useStore } from '@/store';

/** Mock sign-up: checks the form, then just opens a session (no account is stored). */
export default function RegisterScreen() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  // Errors show only after the first submit, then update as the user types.
  const [tried, setTried] = useState(false);
  const errors = tried ? signupErrors(form) : {};
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    setTried(true);
    if (Object.keys(signupErrors(form)).length) return;
    dispatch({ type: 'login', session: { email: form.email.trim(), name: form.name.trim() } });
    router.replace(settings.onboarded ? '/' : '/onboarding');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.root}>
      <ScrollView contentContainerStyle={[st.scroll, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Txt v="display" accessibilityRole="header">Tạo tài khoản</Txt>
        <Txt v="sub" style={{ marginBottom: 20 }}>Bắt đầu xây nếp sống của bạn.</Txt>
        <AuthField label="Tên" value={form.name} onChangeText={set('name')} placeholder="Tên hiển thị" autoComplete="name" error={errors.name} />
        <AuthField label="Email" value={form.email} onChangeText={set('email')} placeholder="ban@vidu.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" error={errors.email} />
        <AuthField label="Mật khẩu" value={form.password} onChangeText={set('password')} placeholder="Từ 6 ký tự" secureTextEntry autoComplete="new-password" error={errors.password} />
        <AuthField label="Nhập lại mật khẩu" value={form.confirm} onChangeText={set('confirm')} placeholder="••••••" secureTextEntry autoComplete="new-password" error={errors.confirm} onSubmitEditing={submit} />
        <Button label="Tạo tài khoản" style={{ marginTop: 8 }} onPress={submit} />
        <Press onPress={() => router.replace('/login')} style={st.link} accessibilityRole="link">
          <Txt v="sub">Đã có tài khoản? <Txt v="label" color={t.accentText}>Đăng nhập</Txt></Txt>
        </Press>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { paddingHorizontal: 24 },
  link: { alignSelf: 'center', paddingVertical: 14 },
}));
