// Route map for one day. Neutral grey base tiles keep the screen to three colours (spec §6.1).
import { useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, UrlTile } from 'react-native-maps';
import { PLACES, type Stop } from '@/data/seed';
import { hm } from '@/lib/format';
import { color as c, radius } from '@/theme';
import { Txt } from './Txt';

const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';

export function RouteMap({ stops }: { stops: Stop[] }) {
  const ref = useRef<MapView>(null);
  const coords = stops.map(x => ({ latitude: PLACES[x.p].ll[0], longitude: PLACES[x.p].ll[1] }));
  return (
    <View style={s.wrap}>
      <MapView
        ref={ref}
        style={StyleSheet.absoluteFill}
        mapType={Platform.OS === 'android' ? 'none' : 'mutedStandard'}
        toolbarEnabled={false}
        showsPointsOfInterests={false}
        onMapReady={() => ref.current?.fitToCoordinates(coords, { edgePadding: { top: 48, right: 48, bottom: 48, left: 48 }, animated: false })}
        accessibilityLabel="Bản đồ tuyến đường trong ngày"
      >
        <UrlTile urlTemplate={TILES} maximumZ={16} shouldReplaceMapContent tileSize={256} />
        <Polyline coordinates={coords} strokeColor={c.co500} strokeWidth={4} />
        {stops.map((x, i) => (
          <Marker key={x.p} coordinate={coords[i]} title={PLACES[x.p].name} description={hm(x.s)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={s.pin}><Txt v="label" color={c.white} style={{ fontFamily: 'Nunito_800ExtraBold' }}>{i + 1}</Txt></View>
          </Marker>
        ))}
      </MapView>
      <View style={s.credit} pointerEvents="none"><Txt v="caption" color={c.ink600}>Bản đồ © Esri</Txt></View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, minHeight: 320, borderRadius: radius.card, overflow: 'hidden', backgroundColor: c.ink100 },
  pin: { width: 32, height: 32, borderRadius: 16, backgroundColor: c.co500, borderWidth: 3, borderColor: c.white, alignItems: 'center', justifyContent: 'center' },
  credit: { position: 'absolute', right: 8, bottom: 8, backgroundColor: c.white, borderRadius: radius.sm, paddingHorizontal: 8 },
});
