import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon, type IconName } from '@/components/Icon';
import { Button, Press, Sheet, Txt } from '@/components/ui';
import { R, makeStyles, useTheme } from '@/lib/theme';

const APPLE =
  'M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z';
const FACEBOOK =
  'M15.8 12.6h-2.3V22a10 10 0 0 1-2.5 0v-9.4H8.9V10h2.1V8.2c0-2.2 1.3-3.4 3.3-3.4.9 0 1.6.07 1.9.1v2.3h-1.3c-1.05 0-1.25.5-1.25 1.2V10h2.7l-.35 2.6z';

type Provider = 'apple' | 'google' | 'facebook';
type ProviderInfo = { label: string; email: string; name: string; /** Button fill; none = light button. */ fill?: string };

/** Each provider stands for a made-up account: the trial build only needs the look of the flow. */
const PROVIDERS: Record<Provider, ProviderInfo> = {
  apple: { label: 'Apple', email: 'an.nguyen@icloud.com', name: 'An Nguyễn' },
  google: { label: 'Google', email: 'an.nguyen@gmail.com', name: 'An Nguyễn' },
  facebook: { label: 'Facebook', email: 'an.nguyen@facebook.com', name: 'An Nguyễn', fill: '#0A45A1' },
};
const ORDER: Provider[] = ['apple', 'google', 'facebook'];

/**
 * Quick sign-in: three small buttons in one row, below the email form, then a sheet that says which account data
 * Nếp takes before the user goes in. No network call, no real account.
 */
export function SocialLogin({ onSignedIn }: { onSignedIn: (session: { email: string; name: string }) => void }) {
  const t = useTheme();
  const st = useSt();
  const [picked, setPicked] = useState<Provider | null>(null);
  const p = picked ? PROVIDERS[picked] : null;

  const accept = () => {
    if (!p) return;
    setPicked(null);
    onSignedIn({ email: p.email, name: p.name });
  };

  return (
    <>
      <View style={st.list}>
        {ORDER.map((id) => {
          const { label } = PROVIDERS[id];
          // Apple's button is black on light screens and white on dark ones, so it never melts into the background.
          const fill = id === 'apple' ? (t.dark ? '#FFFFFF' : '#15171C') : PROVIDERS[id].fill;
          const ink = id === 'apple' && t.dark ? '#15171C' : fill ? '#FFFFFF' : t.text;
          return (
            <Press
              key={id}
              onPress={() => setPicked(id)}
              accessibilityRole="button"
              accessibilityLabel={`Đăng nhập bằng ${label}`}
              style={[st.btn, fill ? { backgroundColor: fill } : { backgroundColor: t.surface }]}>
              <Brand id={id} size={18} mono={fill ? ink : undefined} />
              <Txt v="label" style={{ color: ink, fontSize: 14 }} numberOfLines={1}>
                {label}
              </Txt>
            </Press>
          );
        })}
      </View>

      <Sheet visible={!!p} onClose={() => setPicked(null)}>
        {p && picked && (
          <View>
            <View style={st.head}>
              <View style={st.disc}>
                <Brand id={picked} size={26} />
              </View>
              <View style={st.headText}>
                <Txt v="h2">Tiếp tục với {p.label}?</Txt>
                <Txt v="sub">Nếp sẽ nhận thông tin cơ bản của tài khoản này.</Txt>
              </View>
            </View>

            <View style={st.perm}>
              <InfoRow icon="mail" label="Email" value={p.email} />
              <InfoRow icon="profile" label="Tên" value={p.name} />
              <InfoRow icon="photo" label="Ảnh đại diện" value="Từ tài khoản" />
            </View>

            <Txt v="caption" style={st.note}>
              Bản dùng thử: không có dữ liệu nào được gửi đi hay lưu lại.
            </Txt>

            <Button label={`Tiếp tục với ${p.label}`} onPress={accept} style={st.accept} />
            <Button label="Hủy" variant="ghost" onPress={() => setPicked(null)} style={st.cancel} />
          </View>
        )}
      </Sheet>
    </>
  );
}

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const t = useTheme();
  const st = useSt();
  return (
    <View style={st.infoRow}>
      <Icon name={icon} size={18} color={t.sub} />
      <Txt v="sub" style={st.infoLabel}>
        {label}
      </Txt>
      <Txt v="label" style={st.infoValue} numberOfLines={1}>
        {value}
      </Txt>
    </View>
  );
}

/**
 * Brand marks drawn here: the icon set has app symbols only, not other companies' logos.
 * `mono` gives the single-colour mark for a coloured button.
 */
function Brand({ id, size, mono }: { id: Provider; size: number; mono?: string }) {
  const t = useTheme();
  if (id === 'google') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path fill="#4285F4" d="M23.06 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h6.19a5.3 5.3 0 0 1-2.3 3.48v2.89h3.72c2.18-2 3.45-4.96 3.45-8.38z" />
        <Path fill="#34A853" d="M12 23.5c3.11 0 5.72-1.03 7.62-2.79l-3.72-2.89c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.03-6.45-4.75H1.7v2.98A11.5 11.5 0 0 0 12 23.5z" />
        <Path fill="#FBBC05" d="M5.55 14.17a6.9 6.9 0 0 1 0-4.34V6.85H1.7a11.5 11.5 0 0 0 0 10.3l3.85-2.98z" />
        <Path fill="#EA4335" d="M12 4.75c1.69 0 3.21.58 4.4 1.72l3.3-3.3C17.72 1.23 15.11.13 12 .13A11.5 11.5 0 0 0 1.7 6.85l3.85 2.98C6.46 7.11 9 4.75 12 4.75z" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {id === 'facebook' && !mono && <Circle cx="12" cy="12" r="11" fill="#1877F2" />}
      <Path fill={id === 'facebook' ? mono ?? '#FFFFFF' : mono ?? t.text} d={id === 'facebook' ? FACEBOOK : APPLE} />
    </Svg>
  );
}

const useSt = makeStyles((t) => ({
  list: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: R.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  disc: { width: 52, height: 52, borderRadius: R.full, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' },
  headText: { flex: 1, gap: 2 },
  perm: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14, paddingVertical: 4 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  infoLabel: { width: 88 },
  infoValue: { flex: 1, textAlign: 'right' },
  note: { marginTop: 10 },
  accept: { marginTop: 18 },
  cancel: { marginTop: 6, marginBottom: 4 },
}));
