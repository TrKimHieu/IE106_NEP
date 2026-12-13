import { router } from 'expo-router';

import { AuthAlt, AuthShell } from '@/components/auth/AuthShell';
import { SocialLogin } from '@/components/auth/SocialLogin';
import { MascotSay } from '@/components/mascot/MascotSay';
import { Button } from '@/components/ui';
import { useEnterApp } from '@/lib/authSession';
import { makeStyles } from '@/lib/theme';

/**
 * First screen of the app: three quick sign-in buttons, then the way in with email.
 * The email form lives on /login and opens from here.
 */
export default function WelcomeScreen() {
  const enterApp = useEnterApp();
  const st = useSt();

  return (
    <AuthShell
      hero={
        <MascotSay state="happy" size={88} stack>
          Chào bạn! Mình là Nếp.
        </MascotSay>
      }>
      <SocialLogin onSignedIn={enterApp} />

      <Button label="Đăng nhập bằng email" style={st.email} onPress={() => router.push('/login')} />

      <AuthAlt text="Chưa có tài khoản?" action="Đăng ký" onPress={() => router.push('/register')} />
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  email: { marginTop: 10, marginBottom: 8 },
}));
