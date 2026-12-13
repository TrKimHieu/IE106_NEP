import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { MASCOT_BG, Mascot, type MascotState } from '@/components/mascot';
import { NepLogo } from '@/components/mascot/NepLogo';
import { useTheme } from '@/lib/theme';

/*
 * Scratch screen for reviewing the logo and the mascot by eye: /mascot-preview
 * Nothing in the app links here. Tap a state to restart the mascot in that emotion.
 */

const STATES: { state: MascotState; label: string }[] = [
  { state: 'idle', label: 'Đứng yên' },
  { state: 'sleeping', label: 'Ngủ' },
  { state: 'bored', label: 'Chán' },
  { state: 'working', label: 'Làm việc' },
  { state: 'thinking', label: 'Suy nghĩ' },
  { state: 'progress', label: 'Tiến độ' },
  { state: 'uploading', label: 'Tải lên' },
  { state: 'listening', label: 'Lắng nghe' },
  { state: 'happy', label: 'Vui' },
  { state: 'excited', label: 'Hào hứng' },
  { state: 'celebrate', label: 'Ăn mừng' },
  { state: 'proud', label: 'Tự hào' },
  { state: 'confused', label: 'Bối rối' },
  { state: 'alerting', label: 'Cảnh báo' },
  { state: 'sad', label: 'Buồn' },
];

export default function MascotPreview() {
  const t = useTheme();
  const [state, setState] = useState<MascotState>('happy');

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 28, alignItems: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: t.text }}>Logo</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
        <NepLogo size={160} />
        <NepLogo size={96} />
        <NepLogo size={56} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
        <NepLogo size={96} withName={false} />
        <NepLogo size={48} withName={false} />
        <NepLogo size={32} withName={false} />
        <NepLogo size={24} withName={false} />
      </View>

      <Text style={{ fontSize: 22, fontWeight: '700', color: t.text, marginTop: 16 }}>Mascot</Text>
      <View
        style={{
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: MASCOT_BG,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Mascot key={state} state={state} size={200} />
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {STATES.map(s => {
          const on = s.state === state;
          return (
            <Pressable
              key={s.state}
              onPress={() => setState(s.state)}
              style={{
                paddingHorizontal: 14,
                height: 40,
                borderRadius: 14,
                justifyContent: 'center',
                backgroundColor: on ? t.accent : t.chip,


              }}>
              <Text style={{ fontSize: 15, color: on ? t.onAccent : t.text }}>{s.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 8 }}>
        {(['happy', 'thinking', 'sad'] as MascotState[]).map(s => (
          <View
            key={s}
            style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: MASCOT_BG, alignItems: 'center', justifyContent: 'center' }}>
            <Mascot state={s} size={52} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
