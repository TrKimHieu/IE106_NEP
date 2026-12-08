import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect, Text, TextPath } from 'react-native-svg';

import { F } from '@/lib/theme';

/** Brand colours, fixed in both themes (same rule as LEARN's mark). Kept in step with assets/logo/nep-*.svg. */
const LEAF = '#E6F2DA';
const INK = '#1B5E3F';

/**
 * NẾP logo in the LEARN style: a rounded leaf tile, the mascot rising from the bottom-right corner,
 * and "NẾP" running along the mascot's curve. `withName={false}` drops the word for small sizes.
 * Static on purpose: a logo should not blink.
 */
export function NepLogo({ size = 96, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Nếp" accessibilityRole="image">
      <Defs>
        <ClipPath id="nep-tile">
          <Rect x={32} y={32} width={960} height={960} rx={210} />
        </ClipPath>
        <Path id="nep-arc" d="M 130 520 A 560 560 0 0 1 650 140" />
      </Defs>
      <Rect x={32} y={32} width={960} height={960} rx={210} fill={LEAF} />
      <G clipPath="url(#nep-tile)">
        <Circle cx={660} cy={700} r={500} fill={INK} />
        <Ellipse cx={455} cy={585} rx={58} ry={118} transform="rotate(-28 455 585)" fill={LEAF} />
        <Ellipse cx={705} cy={420} rx={58} ry={118} transform="rotate(-38 705 420)" fill={LEAF} />
      </G>
      {withName && (
        <Text fontFamily={F.black} fontSize={150} letterSpacing={24} fill={INK} textAnchor="middle">
          <TextPath href="#nep-arc" startOffset="50%">
            NẾP
          </TextPath>
        </Text>
      )}
    </Svg>
  );
}
