import { memo, useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View, type ViewStyle } from 'react-native';

import { F, R, makeStyles, onAccent, taskInk, useTheme } from '@/lib/theme';

import { ICON_GROUPS, Icon, type IconName } from './Icon';
import { Press, Selection, Sheet, Txt } from './ui';

function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

const IconCell = memo(function IconCell({
  name,
  kw,
  selected,
  color,
  ink,
  cellStyle,
  onSelect,
}: {
  name: IconName;
  kw: string;
  selected: boolean;
  color: string;
  ink: string;
  cellStyle: ViewStyle;
  onSelect: (n: IconName) => void;
}) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={kw.split(' ')[0]}
      onPress={() => onSelect(name)}
      style={cellStyle}>
      {selected && <Selection color={color} radius={R.control} />}
      <Icon name={name} size={26} color={selected ? onAccent(color) : ink} />
    </Press>
  );
});

function IconGrid({
  query,
  value,
  color,
  ink,
  onSelect,
}: {
  query: string;
  value: IconName;
  color: string;
  ink: string;
  onSelect: (n: IconName) => void;
}) {
  const t = useTheme();
  const st = useSt();
  // Defer mounting the 42 SymbolViews by one frame so the sheet slides up cleanly first.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const groups = useMemo(() => {
    const nq = normalize(query.trim());
    return ICON_GROUPS.map((g) => ({
      ...g,
      icons: nq ? g.icons.filter((i) => normalize(i.kw).includes(nq) || i.name.includes(nq)) : g.icons,
    })).filter((g) => g.icons.length);
  }, [query]);

  if (!ready) return null;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30 }}>
      {groups.map((g) => (
        <View key={g.title}>
          <Txt v="label" color={t.sub} style={{ marginTop: 20, marginBottom: 10 }}>
            {g.title}
          </Txt>
          <View style={st.grid}>
            {g.icons.map((i) => (
              <IconCell
                key={i.name}
                name={i.name}
                kw={i.kw}
                selected={i.name === value}
                color={color}
                ink={ink}
                cellStyle={st.cell}
                onSelect={onSelect}
              />
            ))}
          </View>
        </View>
      ))}
      {!groups.length && (
        <Txt v="sub" style={{ textAlign: 'center', marginTop: 40 }}>
          Không có icon phù hợp.
        </Txt>
      )}
    </ScrollView>
  );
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
  const ink = taskInk(color, t);
  const close = () => {
    setQ('');
    onClose();
  };
  const select = (n: IconName) => {
    setQ('');
    onPick(n);
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={close} style={{ height: '85%' }}>
      <Txt v="h1" style={{ marginBottom: 12 }}>
        Chọn icon
      </Txt>
      <View style={st.search}>
        <Icon name="search" size={18} color={t.sub} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Tìm icon"
          placeholderTextColor={t.sub}
          style={st.input}
          autoCorrect={false}
          accessibilityLabel="Tìm icon"
        />
      </View>
      <IconGrid query={q} value={value} color={color} ink={ink} onSelect={select} />
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: t.surface,
    borderWidth: 1,
    borderColor: t.line,
    borderRadius: R.control,
    paddingHorizontal: 14,
    height: 50,
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 16, color: t.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: 56, height: 56, borderRadius: R.control, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' },
}));
