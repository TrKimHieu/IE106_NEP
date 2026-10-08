// Hồ sơ & cài đặt, plus demo tools (simulated clock, view as another member) used for testing and grading.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Avatar, OptionRow, TextField } from '@/components/Controls';
import { InfoRow } from '@/components/Feedback';
import { AppHeader } from '@/components/Layout';
import { SectionTitle, SwitchRow } from '@/components/More';
import { Txt } from '@/components/Txt';
import { AVATARS, avatar } from '@/data/seed';
import type { Sim } from '@/data/types';
import { ROLE_LABEL } from '@/features/trip/derive';
import { tap } from '@/lib/feedback';
import { hm } from '@/lib/format';
import { sendTestReminder, syncReminders } from '@/lib/notify';
import { useStore } from '@/store';
import { color as c, radius, space } from '@/theme';

export default function Profile() {
  const profile = useStore(s => s.profile);
  const settings = useStore(s => s.settings);
  const trip = useStore(s => s.trips[s.current]);
  const trips = useStore(s => s.trips);
  const { setProfile, setRemind, setSim, actAs, reset, showToast } = useStore(s => s);
  const [name, setName] = useState(profile.name);
  const [face, setFace] = useState(profile.avatar);
  const dirty = name.trim() !== profile.name || face !== profile.avatar;

  const sims: [string, Sim][] = trip ? [
    ['Theo đồng hồ của máy', null],
    [`Đang đi · Ngày 1, ${hm(560)}`, { tripId: trip.id, day: 1, minute: 560 }],
    [`Đang đi · Ngày 1, ${hm(665)} (đang trễ)`, { tripId: trip.id, day: 1, minute: 665 }],
    [`Đang đi · Ngày ${Math.min(2, trip.days)}, ${hm(900)}`, { tripId: trip.id, day: Math.min(2, trip.days), minute: 900 }],
    ['Sau chuyến đi', { tripId: trip.id, after: true }],
  ] : [];
  const same = (a: Sim, b: Sim) => JSON.stringify(a) === JSON.stringify(b);

  return (
    <View style={{ flex: 1 }}>
      <AppHeader title="Hồ sơ & cài đặt" back />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s1, paddingBottom: space.s4 }} keyboardShouldPersistTaps="handled">
        <SectionTitle title="Hồ sơ" />
        <View style={s.card}>
          <TextField label="Tên hiển thị" value={name} onChangeText={setName} />
          <Txt v="label" style={{ marginTop: space.s2, marginBottom: space.s1 }}>Ảnh đại diện</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 }}>
            {AVATARS.slice(0, 8).map(a => (
              <Pressable key={a} accessibilityRole="radio" accessibilityLabel={`Ảnh đại diện ${a}`} accessibilityState={{ selected: face === a }}
                onPress={() => { tap(); setFace(a); }} style={[s.face, face === a && s.faceOn]}>
                <Avatar uri={avatar(a)} size={48} />
              </Pressable>
            ))}
          </View>
          <Button variant="secondary" label="Lưu hồ sơ" disabled={!dirty || !name.trim()} style={{ marginTop: space.s2 }}
            onPress={() => { setProfile(name.trim(), face); showToast('Đã lưu hồ sơ'); }} />
        </View>

        <SectionTitle title="Cài đặt" />
        <SwitchRow label="Nhắc trước giờ xuất phát" hint="Gửi thông báo 30 phút trước mỗi điểm dừng" value={settings.remind}
          onChange={async v => {
            setRemind(v);
            if (!v) return;
            const r = await syncReminders(Object.values(trips), true, true);
            if (r === 'denied') showToast('Chưa được cấp quyền thông báo. Hãy bật trong cài đặt của máy.');
            if (r === 'unsupported') showToast('Trình duyệt không hỗ trợ, hãy thử trên điện thoại.');
          }} />
        <Button variant="secondary" icon="bell" label="Gửi thử thông báo" onPress={async () => {
          const r = await sendTestReminder();
          showToast(r === 'ok' ? 'Thông báo thử sẽ hiện sau 5 giây' : r === 'denied' ? 'Chưa được cấp quyền thông báo' : 'Trình duyệt không hỗ trợ, hãy thử trên điện thoại.');
        }} />
        <InfoRow icon="settings" text="Hiệu ứng chuyển động tự giảm khi bạn bật Giảm chuyển động trong cài đặt của máy." />

        {trip && (
          <>
            <SectionTitle title="Công cụ demo" />
            <InfoRow icon="clock" tone="co" text={`Giả lập thời gian cho chuyến "${trip.name}" để xem màn Hôm nay và Tổng kết.`} />
            {sims.map(([label, sim]) => (
              <OptionRow key={label} title={label} selected={same(settings.sim, sim)} onPress={() => { setSim(sim); showToast('Đã đổi thời gian giả lập'); }} />
            ))}
            <InfoRow icon="users" tone="co" text="Xem app dưới góc nhìn của một thành viên khác." />
            {trip.members.map(m => (
              <OptionRow key={m.id} title={m.name} subtitle={ROLE_LABEL[m.role]} selected={trip.me === m.id} left={<Avatar uri={avatar(m.avatar)} />}
                onPress={() => actAs(m.id)} />
            ))}
          </>
        )}

        <SectionTitle title="Dữ liệu" />
        <Button variant="danger" icon="refresh" label="Đặt lại dữ liệu mẫu" onPress={() => { reset(); router.replace('/'); showToast('Đã đặt lại dữ liệu mẫu'); }} />
        <Txt v="caption" color={c.ink600} style={{ textAlign: 'center', marginTop: space.s2 }}>Rong · đồ án IE106 · dữ liệu lưu trong máy</Txt>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: radius.card, padding: space.s2 },
  face: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  faceOn: { borderColor: c.co500 },
});
