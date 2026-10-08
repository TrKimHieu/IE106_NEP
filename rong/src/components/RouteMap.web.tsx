// react-native-maps has no web build; the web preview shows the route as a numbered list instead.
import { StyleSheet, View } from 'react-native';
import { PLACES, type Stop } from '@/data/seed';
import { hm } from '@/lib/format';
import { color as c, radius, space } from '@/theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

export function RouteMap({ stops }: { stops: Stop[] }) {
  return (
    <View style={s.wrap}>
      <View style={{ flexDirection: 'row', gap: space.s1, alignItems: 'center' }}>
        <Icon name="map" color={c.ink600} />
        <Txt v="labelRegular" color={c.ink600} style={{ flex: 1 }}>Bản đồ chỉ hiển thị trên điện thoại (Expo Go).</Txt>
      </View>
      {stops.map((x, i) => (
        <View key={x.p} style={s.row}>
          <View style={s.pin}><Txt v="label" color={c.white}>{i + 1}</Txt></View>
          <Txt v="body">{hm(x.s)} · {PLACES[x.p].name}</Txt>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, minHeight: 320, borderRadius: radius.card, backgroundColor: c.white, padding: space.s2, gap: space.s2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  pin: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.co500, alignItems: 'center', justifyContent: 'center' },
});
