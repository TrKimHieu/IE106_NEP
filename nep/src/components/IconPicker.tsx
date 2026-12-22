import { Input } from '@/components/Input';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { F, R, makeStyles, onAccent, taskInk, useTheme } from '@/lib/theme';

import { ICON_GROUPS, Icon, type IconName } from './Icon';
import { Press, Selection, Sheet, Txt } from './ui';

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

export function IconPicker({
  visible,
  value,
  color,
  onPick,
  onClose,
}: {
  visible: boolean;
  value: IconName;
  color: string;
  onPick: (n: IconName) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const st = useSt();
  const [q, setQ] = useState('');
  const nq = normalize(q.trim());
  const groups = ICON_GROUPS.map((g) => ({
    ...g,
    icons: nq ? g.icons.filter((i) => normalize(i.kw).includes(nq) || i.name.includes(nq)) : g.icons,
  })).filter((g) => g.icons.length);
  const ink = taskInk(color, t);

  return (
    <Sheet visible={visible} onClose={onClose} style={{ height: '85%' }}>
      <Txt v="h1" style={{ marginBottom: 12 }}>
        Chọn biểu tượng
      </Txt>
      <View style={st.search}>
        <Icon name="search" size={18} color={t.sub} />
        <Input
          value={q}
          onChangeText={setQ}
          placeholder="Tìm biểu tượng"
          placeholderTextColor={t.sub}
          focusFill="bare" style={st.input}
          autoCorrect={false}
          accessibilityLabel="Tìm biểu tượng"
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30 }}>
        {groups.map((g) => (
          <View key={g.title}>
            <Txt v="label" color={t.sub} style={{ marginTop: 20, marginBottom: 10 }}>
              {g.title}
            </Txt>
            <View style={st.grid}>
              {g.icons.map((i) => {
                const sel = i.name === value;
                return (
                  <Press
                    key={i.name}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={i.kw.split(' ')[0]}
                    onPress={() => {
                      onPick(i.name);
                      onClose();
                    }}
                    style={st.cell}>
                    {sel && <Selection color={color} radius={R.control} />}
                    <Icon name={i.name} size={26} color={sel ? onAccent(color) : ink} />
                  </Press>
                );
              })}
            </View>
          </View>
        ))}
        {!groups.length && (
          <Txt v="sub" style={{ textAlign: 'center', marginTop: 40 }}>
            Không có biểu tượng phù hợp.
          </Txt>
        )}
      </ScrollView>
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.surface,


    borderRadius: R.control,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 16, color: t.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 56, height: 56, borderRadius: R.control, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
}));
