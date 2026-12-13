import Svg, { ClipPath, Defs, G, Path, Rect, Text, TextPath } from 'react-native-svg';

import { F } from '@/lib/theme';

import { GRAIN, HUSK_LEAVES, INK } from './blob/art';
import { GRAIN_PATH } from './blob/data';

/**
 * Brand colours, fixed in both themes. Kept in step with the A2 design in
 * docs/superpowers/specs/2026-12-12-nep-logo-mascot-design.md.
 */
const TILE = '#15171C';
const NAME = '#F7F8F4';

/**
 * The arc the wordmark rides: a circle concentric with the tile, opening over the grain's
 * left shoulder. Copied from the A2 design — change it there first.
 */
const ARC_PATH = 'M 236 552 A 476 476 0 0 1 612 222';
const WORDMARK = { size: 158, tracking: 11, offset: '50%' };

/**
 * The mascot, big and tilted, running off the bottom-right corner: it is the part of the mark
 * that reads at 32px. Every number here is the A2 design's own transform.
 */
const MASCOT = { transform: 'translate(656 714) rotate(22) scale(4.42) translate(-114.27 -136)' };
/** Mark layout (`withName={false}`): the same grain, upright and centred, no wordmark. */
const MARK = { transform: 'translate(512 524) rotate(12) scale(3.15) translate(-114.27 -130)' };

/** The logo's still face: two ink eyes, no mouth. */
const EYES = [
  { x: 76, y: 78 },
  { x: 125, y: 78 },
];

/**
 * NẾP logo: a near-black rounded tile, the wordmark following a circle concentric with it,
 * and the Hạt Nếp mascot standing under the arc, tilted off the bottom-right corner.
 * `withName={false}` drops the wordmark for square sizes, where only the mascot is drawn.
 * Static on purpose: a logo should not blink.
 */
export function NepLogo({ size = 96, withName = true }: { size?: number; withName?: boolean }) {
  const mascot = withName ? MASCOT : MARK;

  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Nếp" accessibilityRole="image">
      <Defs>
        <ClipPath id="nep-tile">
          <Rect width={1024} height={1024} rx={228} />
        </ClipPath>
        <Path id="nep-arc" d={ARC_PATH} />
      </Defs>
      <Rect width={1024} height={1024} rx={228} fill={TILE} />
      <G clipPath="url(#nep-tile)">
        {withName && (
          <Text
            fontFamily={F.black}
            fontSize={WORDMARK.size}
            letterSpacing={WORDMARK.tracking}
            fill={NAME}
            textAnchor="middle">
            <TextPath href="#nep-arc" startOffset={WORDMARK.offset}>
              NẾP
            </TextPath>
          </Text>
        )}
        <G transform={mascot.transform}>
          <Path d={GRAIN_PATH} fill={GRAIN} />
          <G transform="translate(-5 -3)">
            {EYES.map(eye => (
              <Rect key={eye.x} x={eye.x} y={eye.y} width={23} height={51} rx={11.5} fill={INK} />
            ))}
          </G>
          {HUSK_LEAVES.map(leaf => (
            <Path key={leaf.fill} d={leaf.d} fill={leaf.fill} />
          ))}
        </G>
      </G>
    </Svg>
  );
}
