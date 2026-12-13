/**
 * The mascot's artwork: the stage it is drawn on, its fixed colours and its two husk leaves.
 *
 * This is the A2 design (see docs/superpowers/specs/2026-12-12-nep-logo-mascot-design.md):
 * a warm-white rice grain `#F7F8F4`, ink `#15171C`, and two young-rice leaves that cross and
 * close the base of the grain. The mask paths below are copied verbatim from the design
 * (`design/mascot-blob/render-logo.html`), so the app and
 * the design draw the same silhouette.
 *
 * Kept free of React and react-native-svg so every consumer — BlobFace, NepLogo and the
 * animate-preview generator in design/mascot-blob — reads one set of paths. Change a leaf
 * here and the app and the logo move together.
 */

/** The drawing box: grain `x 25..207, y 10..236`, leaves down to `y 240`. */
export const VIEW_BOX = '-10 -6 248.54 262';

// Fixed colours: the mascot reads as a rice grain in every theme and accent.
export const GRAIN = '#F7F8F4';
export const INK = '#15171C';

/** Leaf behind, on the left. */
export const HUSK_LEFT = '#9EC158';
/** Leaf in front, on the right — the lighter, fresher rice green. */
export const HUSK_RIGHT = '#CBE584';

export type HuskLeaf = { d: string; fill: string };

/**
 * The two leaves. They cross on the grain's own axis (`x = 114.27, y = 201`) and overlap by
 * 39 units down to the round base at `y = 240`, so no dark gap shows under the grain.
 */
export const HUSK_LEAVES: HuskLeaf[] = [
  {
    d: 'M 10 155 C 8 148, 14 145, 23 147 C 58 155, 92 180, 136 218 L 136 239 C 129 240, 122 240, 114.27 240 C 66 240, 24 213, 10 155 Z',
    fill: HUSK_LEFT,
  },
  {
    d: 'M 218.54 155 C 220.54 148, 214.54 145, 205.54 147 C 170.54 155, 136.54 180, 114.27 201 C 103 212, 96 226, 95 238.6 C 101 239.6, 107.5 240, 114.27 240 C 162.54 240, 204.54 213, 218.54 155 Z',
    fill: HUSK_RIGHT,
  },
];

