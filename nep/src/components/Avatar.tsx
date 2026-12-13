import { Image, Text, View } from 'react-native';

import { useStore } from '@/store';
import { F, onAccent, textFill, useTheme } from '@/lib/theme';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  // First + last initial; Vietnamese names put the given name last ("Trần Kim Hiếu" -> "TH").
  return parts.length === 1 ? parts[0][0].toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Profile photo, or initials on the accent when no photo is set. */
export function Avatar({ size, name, color }: { size: number; name?: string; color?: string }) {
  const { settings } = useStore();
  const t = useTheme();
  const round = { width: size, height: size, borderRadius: size / 2 };
  const fill = color ? textFill(color) : t.accent;
  if (name === undefined && settings.avatar) {
    return <Image source={{ uri: settings.avatar }} style={round} accessibilityLabel="Ảnh đại diện" />;
  }
  return (
    <View style={[round, { backgroundColor: fill, alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel="Ảnh đại diện mặc định">
      <Text style={{ color: onAccent(fill), fontSize: size * 0.36, fontFamily: F.black }}>{initials(name ?? settings.name)}</Text>
    </View>
  );
}
