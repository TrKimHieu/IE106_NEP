import { router } from 'expo-router';

import { AuthAlt, AuthShell } from '@/components/auth/AuthShell';
import { SocialLogin } from '@/components/auth/SocialLogin';
import { MascotSay } from '@/components/mascot/MascotSay';
import { Press, Txt } from '@/components/ui';
import { useEnterApp } from '@/lib/authSession';
import { makeStyles, useTheme } from '@/lib/theme';

/**
 * First screen of the app: three quick sign-in buttons, then the way in with email.
 * The email form lives on /login and opens from here.
 */
export default function WelcomeScreen() {
  const enterApp = useEnterApp();
  const t = useTheme();
  const st = useSt();

  return (
    <AuthShell
      hero={
        <MascotSay state="happy" size={88} stack>
          Chào bạn! Mình là Nếp.
        </MascotSay>
      }
      title="Bắt đầu nếp sống"
      sub="Đăng nhập để Nếp nhớ việc và nhịp của bạn."
      fill={false}
      terms="Bản demo. Dữ liệu chỉ lưu trên thiết bị này.">
      <SocialLogin onSignedIn={enterApp} />

      <Press onPress={() => router.push('/login')} style={st.email} accessibilityRole="button">
        <Txt v="label" color={t.accentText}>
          Đăng nhập bằng email
        </Txt>
      </Press>

      <AuthAlt text="Chưa có tài khoản?" action="Đăng ký" onPress={() => router.push('/register')} />
    </AuthShell>
  );
}

const useSt = makeStyles(() => ({
  email: { alignSelf: 'center', paddingVertical: 14 },
}));
