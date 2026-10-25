// Color constants with no imports, so the store can use them without a require cycle.

/** App accents offered in Customization: soft pastels, used as fills behind ink. */
export const ACCENTS = ['#D3E89A', '#F8C9A0', '#B9D3F5', '#F5C2D1', '#AEE0CB', '#D3C6F2'] as const;
export const DEFAULT_ACCENT = ACCENTS[0];

/** Task identity colors (9), muted so a full day does not shout. */
export const PALETTE = [
  '#E8897F', // tomato
  '#E9AE5B', // amber
  '#6DB892', // green
  '#5DB8C2', // teal
  '#7A9FE6', // blue
  '#8E8BE0', // indigo
  '#B48AD8', // violet
  '#E28AAE', // rose
  '#8B939E', // slate
] as const;

/** Earlier, more saturated versions (same order), migrated to PALETTE on load. */
export const LEGACY_PALETTES: readonly (readonly string[])[] = [
  ['#FF6F61', '#F6A609', '#3FB37F', '#1FB5C4', '#4C8DFF', '#6E6BFF', '#B567E8', '#F25C9A', '#69727F'],
];
