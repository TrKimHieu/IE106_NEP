import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Press, Txt } from '@/components/ui';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { isEmail } from '@/lib/authForm';
import { useStore } from '@/store';


/** Mock sign-in for the demo: any well-formed email works and the password is never stored. */
export default function LoginScreen() {
  const { settings, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  // Prefilled when coming back from the password reset.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const valid = isEmail(email) && password.length > 0;

  const enter = (session: { email: string; name: string }) => {
    dispatch({ type: 'login', session });
    router.replace(settings.onboarded ? '/' : '/onboarding');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[st.root, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}>
      <Image
        source={t.dark ? require('../../assets/images/logo-horizontal-reverse.png') : require('../../assets/images/logo-horizontal-color.png')}
        style={st.logo}
        contentFit="contain"
        accessibilityRole="header"
        accessibilityLabel="Nếp – Sống có kế hoạch"
      />
      <Txt v="sub" style={{ marginBottom: 28 }}>Xây nếp sống, mỗi ngày một chút.</Txt>

      <Txt v="label" color={t.sub}>Email</Txt>
      <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="ban@vidu.com" placeholderTextColor={t.sub} style={st.input} accessibilityLabel="Email" />
      <Txt v="label" color={t.sub}>Mật khẩu</Txt>
      <TextInput value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••" placeholderTextColor={t.sub} style={st.input} accessibilityLabel="Mật khẩu" />
      <Press onPress={() => router.push('/forgot')} hitSlop={8} style={{ alignSelf: 'flex-end' }} accessibilityRole="link">
        <Txt v="label" color={t.accentText}>Quên mật khẩu?</Txt>
      </Press>

      <Button label="Đăng nhập" disabled={!valid} style={{ marginTop: 8 }} onPress={() => { const e = email.trim(); enter({ email: e, name: e.split('@')[0] }); }} />
      <Press onPress={() => router.push('/register')} style={{ alignSelf: 'center', paddingVertical: 10 }} accessibilityRole="link">
        <Txt v="sub">Chưa có tài khoản? <Txt v="label" color={t.accentText}>Đăng ký</Txt></Txt>
      </Press>
      <Button label="Dùng thử không cần tài khoản" variant="ghost" style={{ marginTop: 8 }} onPress={() => enter({ email: '', name: 'Khách' })} />
      <Txt v="caption" style={{ marginTop: 'auto', textAlign: 'center' }}>Bản demo: dữ liệu chỉ lưu trên máy này.</Txt>
    </KeyboardAvoidingView>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg, paddingHorizontal: 24, gap: 8 },
  // Brand file is 860x256; 56 tall keeps it above the 32 px minimum from the logo guide.
  logo: { width: 188, height: 56, marginBottom: 12 },
  input: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: t.text, marginBottom: 8 },
}));
