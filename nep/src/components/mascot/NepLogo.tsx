import Svg, { ClipPath, Defs, G, Path, Rect, Text, TextPath } from 'react-native-svg';

import { F } from '@/lib/theme';

import { GRAIN_SHAPES } from './index';

/** Brand colours, fixed in both themes. Kept in step with assets/logo/nep-*.svg. */
const TILE = '#1B5E3F';
const NAME = '#E6F2DA';
const { GRAIN_PATH, HUSK_PATH, GRAIN, HUSK, INK } = GRAIN_SHAPES;

/**
 * NẾP logo in the LEARN layout: a rounded tile, the Hạt Nếp mascot rising from the
 * bottom-right corner, and "NẾP" running along its curve. `withName={false}` for small sizes.
 * Static on purpose: a logo should not blink.
 */
export function NepLogo({ size = 96, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Nếp" accessibilityRole="image">
      <Defs>
        <ClipPath id="nep-tile">
          <Rect x={32} y={32} width={960} height={960} rx={210} />
        </ClipPath>
        <Path id="nep-arc" d="M 150 760 A 600 600 0 0 1 560 190" />
      </Defs>
      <Rect x={32} y={32} width={960} height={960} rx={210} fill={TILE} />
      <G clipPath="url(#nep-tile)">
        <G transform="translate(360 300) scale(7.5)">
          <Path d={GRAIN_PATH} fill={GRAIN} />
          <Rect x={36} y={30} width={10} height={22} rx={5} fill={INK} transform="rotate(8 41 41)" />
          <Rect x={58} y={32} width={10} height={22} rx={5} fill={INK} transform="rotate(-4 63 43)" />
          <Path d={HUSK_PATH} fill={HUSK} />
        </G>
      </G>
      {withName && (
        <Text fontFamily={F.black} fontSize={190} letterSpacing={24} fill={NAME} textAnchor="middle">
          <TextPath href="#nep-arc" startOffset="50%">
            NẾP
          </TextPath>
        </Text>
      )}
    </Svg>
  );
}
