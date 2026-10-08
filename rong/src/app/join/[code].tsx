// Tham gia qua link: preview the trip, type a name, pick a face — no account, no password.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Avatar, TextField } from '@/components/Controls';
import { EmptyState, InfoRow } from '@/components/Feedback';
import { AppHeader, Dock, Faces } from '@/components/Layout';
import { Txt } from '@/components/Txt';
import { AVATARS, avatar, destination, img } from '@/data/seed';
import { leaderOf } from '@/features/trip/derive';
import { lengthLabel, rangeLabel } from '@/lib/dates';
import { success, tap } from '@/lib/feedback';
import { useStore } from '@/store';
import { color as c, elevation, radius, space } from '@/theme';

export default function Join() {
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const trip = useStore(s => Object.values(s.trips).find(t => t.code === String(code).toUpperCase()));
  const join = useStore(s => s.joinTrip);
  const [name, setName] = useState('');
  const [face, setFace] = useState(AVATARS[6]);

  if (!trip) {
    return (
      <View style={{ flex: 1 }}>
        <AppHeader title="Tham gia chuyến đi" back onBack={() => router.replace('/')} />
        <EmptyState icon="link" title="Link không còn hiệu lực" body="Hãy nhờ trưởng đoàn gửi lại link mời mới." />
        <Dock bottomInset><Button variant="cta" label="Về trang chủ" onPress={() => router.replace('/')} /></Dock>
      </View>
    );
  }
  const used = new Set(trip.members.map(m => m.avatar));
  const go = () => { if (join(trip.code, name.trim(), face)) { success(); router.replace('/trip'); } };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.ink50 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AppHeader title="Bạn được mời" caption={`từ ${leaderOf(trip)?.name ?? 'nhóm'}`} back onBack={() => router.replace('/')} />
      <ScrollView contentContainerStyle={{ padding: space.s2, gap: space.s2 }} keyboardShouldPersistTaps="handled">
        <View style={[s.card, elevation.card]}>
          <Image source={img(trip.cover, 800)} style={s.cover} contentFit="cover" />
          <View style={{ padding: space.s2, flexDirection: 'row', alignItems: 'center', gap: space.s2 }}>
            <View style={{ flex: 1 }}>
              <Txt v="head">{trip.name}</Txt>
              <Txt v="caption" color={c.ink600}>{destination(trip.dest).name} · {rangeLabel(trip)} · {lengthLabel(trip.days)}</Txt>
            </View>
            <Faces members={trip.members} />
          </View>
        </View>
        <InfoRow icon="user" text="Không cần đăng ký. Chỉ cần tên để cả nhóm biết bạn là ai." />
        <TextField label="Bạn tên gì?" value={name} onChangeText={setName} placeholder="VD: Hà" />
        <View>
          <Txt v="label" style={{ marginBottom: space.s1 }}>Chọn ảnh đại diện</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s1 }}>
            {AVATARS.filter(a => !used.has(a)).slice(0, 8).map(a => (
              <Pressable key={a} accessibilityRole="radio" accessibilityLabel={`Ảnh đại diện ${a}`} accessibilityState={{ selected: face === a }}
                onPress={() => { tap(); setFace(a); }} style={[s.face, face === a && s.faceOn]}>
                <Avatar uri={avatar(a)} size={48} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
      <Dock bottomInset><Button variant="cta" label="Vào chuyến" disabled={!name.trim()} onPress={go} /></Dock>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: radius.card, overflow: 'hidden' },
  cover: { height: 144, backgroundColor: c.ink200 },
  face: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  faceOn: { borderColor: c.co500 },
});
