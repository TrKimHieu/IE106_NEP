import { Input } from '@/components/Input';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Press, Sheet, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { F, PALETTE, R, isHex, makeStyles, onAccent, useTheme } from '@/lib/theme';

export function AppearanceSheet({ color, onApply, onClose }: { color: string; onApply: (color: string) => void; onClose: () => void }) {
  const t = useTheme();
  const st = useSt();
  const [hex, setHex] = useState(color.slice(1));
  const valid = isHex(hex);
  return (
    <Sheet visible onClose={onClose} scroll>
      <Txt v="h2">Màu của việc</Txt>
      <View style={st.swatches}>
        {PALETTE.map((c) => (
          <Press key={c} onPress={() => setHex(c.slice(1))} style={st.swatchTouch} accessibilityRole="radio"
            accessibilityLabel={`Màu ${c}`} accessibilityState={{ selected: c.toLowerCase() === `#${hex}`.toLowerCase() }}>
            <View style={[st.swatch, { backgroundColor: c }]}>
              {c.toLowerCase() === `#${hex}`.toLowerCase() && <Icon name="check" size={16} color={onAccent(c)} />}
            </View>
          </Press>
        ))}
      </View>
      <Txt v="label">Mã màu</Txt>
      <Input value={hex} onChangeText={(v) => setHex(v.replace('#', '').slice(0, 6))}
        accessibilityLabel="Mã màu sáu ký tự" autoCapitalize="characters" autoCorrect={false} maxLength={6} style={st.input} />
      {!valid && <Txt v="sub" color={t.danger}>Nhập mã màu gồm 6 ký tự từ 0–9, A–F.</Txt>}
      <Button label="Áp dụng" color={valid ? `#${hex}` : color} disabled={!valid} onPress={() => onApply(`#${hex}`)} style={{ marginTop: 16 }} />
      <Button label="Hủy" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginVertical: 16 },
  swatchTouch: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 34, height: 34, borderRadius: R.full, alignItems: 'center', justifyContent: 'center' },
  input: { marginTop: 8, padding: 14, borderRadius: R.control, backgroundColor: t.chip, color: t.text, fontFamily: F.mono, fontSize: 20 },
}));
