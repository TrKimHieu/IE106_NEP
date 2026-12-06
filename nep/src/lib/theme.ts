import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { useStore } from '@/store';

/*
 * "Ink + highlighter" design system.
 * A cool neutral page, ink-dark text, and one highlighter accent (lime by
 * default) used as a FILL: selection, the now-line, primary buttons.
 * Accent used as TEXT goes through `accentText`, derived to pass 4.5:1.
 *
 * Shape lock: cards 22 · controls (buttons, inputs, chips) 14 · pills/circles full.
 */

export type Palette = {
  dark: boolean;
  bg: string;
  surface: string;
  raised: string;
  text: string;
  sub: string;
  faint: string;
  line: string;
  chip: string;
  danger: string;
  bar: string;
  barIcon: string;
  scrim: string;
};

// Softer than pure ink/white: text ~11:1, secondary ~5:1, hairlines barely there.
const LIGHT: Palette = {
  dark: false,
  bg: '#F1F2EE',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  text: '#2B2F35',
  sub: '#6A7078', // 4.9:1 on bg
  faint: '#CDD0D4', // decorative only, never text
  line: '#E8E9E5',
  chip: '#EEEFEB',
  danger: '#C2564C',
  bar: '#FFFFFF',
  barIcon: '#6A7078',
  scrim: 'rgba(30,32,36,0.32)',
};

const DARK: Palette = {
  dark: true,
  bg: '#141518',
  surface: '#1C1E22',
  raised: '#24272C',
  text: '#E4E5E1',
  sub: '#9DA2A9', // 6.6:1 on bg
  faint: '#3B3F45',
  line: '#2A2D32',
  chip: '#272A2F',
  danger: '#EE8277',
  bar: '#1C1E22',
  barIcon: '#9DA2A9',
  scrim: 'rgba(0,0,0,0.55)',
};

export { ACCENTS, DEFAULT_ACCENT, PALETTE } from './palette';

export const F = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semibold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
  black: 'BeVietnamPro_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const R = { card: 22, control: 14, full: 999 } as const;

// ---------- color math ----------

function rgb(hex: string): [number, number, number] {
  const v = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Mix a hex color with white. amount 0 = original, 1 = white. */
export function tint(hex: string, amount: number): string {
  return '#' + rgb(hex).map((c) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0')).join('');
}

/** Mix a hex color with black. amount 0 = original, 1 = black. */
export function shade(hex: string, amount: number): string {
  return '#' + rgb(hex).map((c) => Math.round(c * (1 - amount)).toString(16).padStart(2, '0')).join('');
}

/** Blend `hex` over `base` at `alpha` (tinted surfaces that work in both modes). */
export function mix(hex: string, base: string, alpha: number): string {
  const a = rgb(hex);
  const b = rgb(base);
  return '#' + a.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}

/** Readable foreground for a filled color: ink on light fills, white on dark ones. */
export function onAccent(hex: string): string {
  return contrast(hex, LIGHT.text) >= contrast(hex, '#FFFFFF') ? LIGHT.text : '#FFFFFF';
}

/** Darken (light bg) or lighten (dark bg) a color until it reads as text on `bg` (>= 4.5:1). */
export function readable(hex: string, bg: string): string {
  let c = hex;
  const darkBg = luminance(bg) < 0.2;
  for (let i = 0; i < 24 && contrast(c, bg) < 4.5; i++) c = darkBg ? tint(c, 0.12) : shade(c, 0.1);
  return c;
}

/** Chart marks need >= 3:1 against the card (dataviz validator). */
export function markColor(hex: string, bg: string): string {
  let c = hex;
  const darkBg = luminance(bg) < 0.2;
  for (let i = 0; i < 24 && contrast(c, bg) < 3; i++) c = darkBg ? tint(c, 0.1) : shade(c, 0.1);
  return c;
}

export function isHex(s: string): boolean {
  return /^#?[0-9a-fA-F]{6}$/.test(s.trim());
}

// ---------- theme hook ----------

export type Theme = Palette & {
  accent: string;
  onAccent: string;
  /** Accent as text/icon on the page background. */
  accentText: string;
  /** A soft accent wash for highlighted rows and pills. */
  accentSoft: string;
  /** Accent for thin marks (lines, rings): darkened/lightened to >= 3:1 on the surface. */
  accentStrong: string;
};

export function useTheme(): Theme {
  const { settings } = useStore();
  const system = useColorScheme();
  const mode = settings.theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : settings.theme;
  const accent = settings.accent;
  return useMemo(() => {
    const p = mode === 'dark' ? DARK : LIGHT;
    return {
      ...p,
      accent,
      onAccent: onAccent(accent),
      accentText: readable(accent, p.bg),
      accentSoft: mix(accent, p.surface, p.dark ? 0.2 : 0.45),
      accentStrong: markColor(accent, p.surface),
    };
  }, [mode, accent]);
}

/** Theme-aware styles built once per theme: `const useSt = makeStyles((t) => ({...}))`. */
type StyleMap = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<S extends StyleMap>(
  // Same trick as StyleSheet.create: the intersection keeps literals like 'row' literal.
  factory: (t: Theme) => S & StyleMap,
) {
  return function useStyles(): Readonly<S> {
    const t = useTheme();
    return useMemo(() => StyleSheet.create(factory(t)), [t]);
  };
}

/** A task's color as text/icon on the current background (task colors are user data). */
export function taskInk(color: string, t: Theme): string {
  return readable(color, t.surface);
}

/** Tinted background, border, and accessible secondary text color for a task block. */
export function taskSurface(color: string, t: Theme, done = false) {
  const bg = mix(color, t.surface, done ? (t.dark ? 0.11 : 0.08) : t.dark ? 0.24 : 0.18);
  const border = mix(color, t.surface, done ? (t.dark ? 0.24 : 0.18) : t.dark ? 0.44 : 0.36);
  return { bg, border, meta: readable(t.sub, bg) };
}
