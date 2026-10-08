// Onboarding: one page, the three things Rong does, then your name.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { TextField } from '@/components/Controls';
import { Icon, type IconName } from '@/components/Icon';
import { Dock } from '@/components/Layout';
import { Txt } from '@/components/Txt';
import { img } from '@/data/seed';
import { useStore } from '@/store';
import { color as c, radius, space } from '@/theme';

const POINTS: [IconName, string, string][] = [
  ['spark', 'Lịch trình thông minh', 'Biết đường đi bao lâu, cảnh báo ngày quá kín và tự xếp lại.'],
  ['users', 'Cả nhóm cùng lên kế hoạch', 'Rủ bạn bằng một đường link, cùng lưu chỗ muốn đi và bình chọn.'],
  ['wallet', 'Tiền nong minh bạch', 'Ghi chi tiêu, tự tính ai nợ ai với ít lần chuyển tiền nhất.'],
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const name = useStore(s => s.profile.name);
  const finish = useStore(s => s.finishOnboarding);
  const [value, setValue] = useState(name);
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.ink50 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: space.s3 }} keyboardShouldPersistTaps="handled">
        <View style={[s.hero, { paddingTop: insets.top }]}>
          <Image source={img('1699425413886-a6490b7bd009', 900)} style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={s.shade} />
          <View style={{ padding: space.s2 }}>
            <Txt v="display" color={c.white}>Rong</Txt>
            <Txt v="body" color={c.white}>Rủ nhau đi chơi, không còn rối.</Txt>
          </View>
        </View>
        <View style={{ padding: space.s2, gap: space.s2 }}>
          {POINTS.map(([icon, title, body]) => (
            <View key={title} style={s.point}>
              <View style={s.ic}><Icon name={icon} color={c.co600} /></View>
              <View style={{ flex: 1 }}>
                <Txt v="bodyStrong">{title}</Txt>
                <Txt v="labelRegular" color={c.ink600}>{body}</Txt>
              </View>
            </View>
          ))}
          <View style={{ marginTop: space.s1 }}>
            <TextField label="Bạn tên gì?" value={value} onChangeText={setValue} placeholder="VD: Minh Anh" />
          </View>
        </View>
      </ScrollView>
      <Dock bottomInset>
        <Button variant="cta" label="Bắt đầu" disabled={!value.trim()} onPress={() => { finish(value); router.replace('/'); }} />
      </Dock>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  hero: { height: 280, justifyContent: 'flex-end', borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, overflow: 'hidden', backgroundColor: c.co500 },
  shade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(27,31,59,0.45)' },
  point: { flexDirection: 'row', gap: space.s2, alignItems: 'flex-start', backgroundColor: c.white, borderRadius: radius.card, padding: space.s2 },
  ic: { width: 48, height: 48, borderRadius: radius.control, backgroundColor: c.co50, alignItems: 'center', justifyContent: 'center' },
});
