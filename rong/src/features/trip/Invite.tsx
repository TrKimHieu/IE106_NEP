// Invite friends: QR + link, shared through the OS share sheet. No account needed to join.
import * as Linking from 'expo-linking';
import { Share, View } from 'react-native';
import { Button } from '@/components/Button';
import { InfoRow } from '@/components/Feedback';
import { QR } from '@/components/More';
import { Txt } from '@/components/Txt';
import { color as c, space } from '@/theme';

export const inviteLink = (code: string) => Linking.createURL(`/join/${code}`);

export function InviteCard({ code, tripName, onTryLink }: { code: string; tripName: string; onTryLink?: () => void }) {
  const link = inviteLink(code);
  return (
    <View style={{ gap: space.s2 }}>
      <QR value={link} />
      <View style={{ alignItems: 'center' }}>
        <Txt v="caption" color={c.ink600}>Mã chuyến đi</Txt>
        <Txt v="display" style={{ letterSpacing: 4 }} selectable>{code}</Txt>
      </View>
      <InfoRow icon="link" text="Bạn bè quét mã hoặc bấm link là vào được, không cần đăng ký." />
      <Button variant="secondary" icon="share" label="Chia sẻ link mời"
        onPress={() => Share.share({ message: `Vào chuyến "${tripName}" trên Rong cùng mình nhé: ${link}` })} />
      {onTryLink && <Button variant="ghost" icon="user" label="Thử mở link như một người bạn" onPress={onTryLink} />}
    </View>
  );
}
