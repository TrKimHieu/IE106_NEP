import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { img, type PlaceCat } from '@/data/seed';
import { color as c, elevation, radius, space } from '@/theme';
import { tap } from '@/lib/feedback';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

export const CAT: Record<PlaceCat, { label: string; icon: IconName }> = {
  food: { label: 'Ăn uống', icon: 'food' },
  water: { label: 'Sông hồ', icon: 'water' },
  nature: { label: 'Thiên nhiên', icon: 'leaf' },
  checkin: { label: 'Check-in', icon: 'camera' },
};

/** Itinerary row: time column + tappable stop card. */
export function StopCard({ time, duration, title, meta, cat, photo, tag, flash, onPress }: {
  time: string; duration: string; title: string; meta: string; cat: PlaceCat; photo: string; tag?: ReactNode; flash?: boolean; onPress: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={s.time}>
        <Txt v="label" style={{ fontFamily: 'Nunito_800ExtraBold' }}>{time}</Txt>
        <Txt v="caption" color={c.ink600}>{duration}</Txt>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${time}, ${title}, ${meta}`} accessibilityHint="Mở chi tiết điểm dừng"
        onPress={() => { tap(); onPress(); }}
        style={({ pressed }) => [s.stop, elevation.card, flash && { backgroundColor: c.sun100 }, pressed && { backgroundColor: c.ink100, transform: [{ scale: 0.98 }] }]}>
        <Image source={img(photo, 160)} style={s.photo} contentFit="cover" />
        <View style={{ flex: 1 }}>
          <Txt v="bodyStrong" numberOfLines={1}>{title}</Txt>
          <View style={s.meta}><Icon name={CAT[cat].icon} size={16} color={c.ink600} /><Txt v="caption" color={c.ink600} numberOfLines={1}>{meta}</Txt></View>
        </View>
        {tag}
      </Pressable>
    </View>
  );
}

/** Dashed connector between two stops: travel time, lateness, free time. */
export function Connector({ children }: { children: ReactNode }) {
  return (
    <View style={s.conn}>
      <View style={s.dash} />
      {children}
    </View>
  );
}

export function PlaceCard({ title, cat, rate, price, photo, fav, scheduled, onPress, onFav }: {
  title: string; cat: PlaceCat; rate: string; price: string; photo: string; fav: boolean; scheduled?: string; onPress: () => void; onFav: () => void;
}) {
  // the save button is a sibling laid over the photo, not nested inside the card's touch target
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint="Mở chi tiết địa điểm"
        onPress={() => { tap(); onPress(); }}
        style={({ pressed }) => [s.place, elevation.card, pressed && { transform: [{ scale: 0.98 }] }]}>
        <View style={s.placeImg}>
          <Image source={img(photo, 700)} style={StyleSheet.absoluteFill} contentFit="cover" />
          {scheduled ? <View style={s.badge}><Icon name="cal" size={16} color={c.co700} /><Txt v="captionStrong" color={c.co700}>{scheduled}</Txt></View> : null}
        </View>
        <View style={{ padding: space.s2 }}>
          <Txt v="head">{title}</Txt>
          <View style={[s.meta, { marginTop: space.s1 }]}>
            <Icon name={CAT[cat].icon} size={16} color={c.ink600} />
            <Txt v="caption" color={c.ink600}>{CAT[cat].label} · {rate} ★ · {price}</Txt>
          </View>
        </View>
      </Pressable>
      <IconButton icon={fav ? 'heartFilled' : 'heart'} label={fav ? `Bỏ ${title} khỏi Muốn đi` : `Lưu ${title} vào Muốn đi`}
        variant={fav ? 'on' : 'float'} selected={fav} onPress={onFav} style={s.fav} />
    </View>
  );
}

export function TripCard({ title, subtitle, photo, badge, right, onPress }: { title: string; subtitle: string; photo: string; badge: ReactNode; right?: ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.trip, elevation.card, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={s.tripImg}>
        <Image source={img(photo, 800)} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={{ position: 'absolute', left: space.s2, top: space.s2 }}>{badge}</View>
      </View>
      <View style={s.tripBody}>
        <View style={{ flex: 1 }}>
          <Txt v="head">{title}</Txt>
          <Txt v="caption" color={c.ink600}>{subtitle}</Txt>
        </View>
        {right}
      </View>
    </Pressable>
  );
}

/** White list row (min 72 high). Pass onPress to make the whole row tappable. */
export function ListRow({ left, title, subtitle, right, onPress, flash, label, strike, lines = 1 }: {
  left?: ReactNode; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; flash?: boolean; label?: string; strike?: boolean; lines?: number;
}) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1 }}>
        <Txt v="bodyStrong" numberOfLines={lines} color={strike ? c.ink600 : c.ink900} style={strike && { textDecorationLine: 'line-through' }}>{title}</Txt>
        {subtitle ? <Txt v="caption" color={c.ink600} numberOfLines={1}>{subtitle}</Txt> : null}
      </View>
      {right}
    </>
  );
  if (!onPress) return <View style={[s.row, elevation.card, flash && { backgroundColor: c.sun100 }]}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.row, elevation.card, flash && { backgroundColor: c.sun100 }, pressed && { backgroundColor: c.ink100 }]}>
      {body}
    </Pressable>
  );
}

export function IconTile({ icon }: { icon: IconName }) {
  return <View style={s.tile}><Icon name={icon} color={c.ink700} /></View>;
}

const s = StyleSheet.create({
  time: { width: 56, paddingTop: space.s1 },
  stop: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s2, padding: space.s1, borderRadius: radius.card, backgroundColor: c.white },
  photo: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: c.ink200 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  conn: { minHeight: 32, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.s1, paddingLeft: 136, paddingVertical: space.s1 },
  dash: { position: 'absolute', left: 91, top: 0, bottom: 0, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: c.ink300 },
  place: { backgroundColor: c.white, borderRadius: radius.card, overflow: 'hidden' },
  placeImg: { height: 160, backgroundColor: c.ink200 },
  badge: { position: 'absolute', left: space.s2, top: space.s2, flexDirection: 'row', alignItems: 'center', gap: space.s1, backgroundColor: c.co50, borderRadius: radius.sm, paddingHorizontal: space.s1, minHeight: 24 },
  fav: { position: 'absolute', right: space.s1, top: space.s1, borderWidth: 0 },
  trip: { backgroundColor: c.white, borderRadius: radius.card, overflow: 'hidden' },
  tripImg: { height: 144, backgroundColor: c.ink200 },
  tripBody: { padding: space.s2, flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingHorizontal: space.s2, paddingVertical: space.s1, borderRadius: radius.card, backgroundColor: c.white },
  tile: { width: 48, height: 48, borderRadius: radius.control, backgroundColor: c.ink100, alignItems: 'center', justifyContent: 'center' },
});
