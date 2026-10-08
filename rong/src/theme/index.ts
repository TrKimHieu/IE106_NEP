// Design tokens. Screens use only these values — never raw colours, sizes or font names.
// Rules (spec §6.1): ≤3 colours per screen (60 Mực / 30 Cobalt / 10 Nắng), text contrast ≥ 4.5:1,
// one font, body 16 / caption ≥ 12, 8pt spacing, touch targets ≥ 48.
import type { TextStyle, ViewStyle } from 'react-native';

export const color = {
  // 60% · Mực (neutral)
  white: '#FFFFFF',
  ink50: '#F5F6FC', ink100: '#ECEEF8', ink200: '#DCE0F0', ink300: '#C3C8E0',
  ink400: '#9AA0BF', // disabled only
  ink600: '#565D7E', ink700: '#3E4463', ink900: '#1B1F3B',
  // 30% · Cobalt (secondary: header, tab bar, selection, data)
  co50: '#EEF1FF', co100: '#DDE3FF', co500: '#3D5AFE', co600: '#2E46E0', co700: '#2437B3',
  // 10% · Nắng (accent: the one CTA, "needs attention" tags)
  sun100: '#FFF3CC', sun400: '#FFC93C', sun500: '#F2B415', sun800: '#7A5600',
  // system states only, always with icon + text
  ok100: '#D9F5E6', ok700: '#0B6E43',
  err100: '#FFE1E6', err500: '#E5384F', err700: '#A21C30',
  scrim: 'rgba(27,31,59,0.48)',
} as const;

export const font = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

export const type = {
  display: { fontFamily: font.extrabold, fontSize: 28, lineHeight: 40 },
  title: { fontFamily: font.extrabold, fontSize: 20, lineHeight: 28 },
  head: { fontFamily: font.extrabold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: font.extrabold, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: font.bold, fontSize: 14, lineHeight: 20 },
  labelRegular: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16 },
  captionStrong: { fontFamily: font.extrabold, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;
export type TypeVariant = keyof typeof type;

export const space = { s1: 8, s2: 16, s3: 24, s4: 32 } as const;
export const radius = { sm: 8, control: 12, card: 16, sheet: 24 } as const;
export const TOUCH = 48;
export const TAB_BAR_HEIGHT = 72;

// Only two elevation levels. boxShadow works on iOS, Android (New Architecture) and web.
export const elevation = {
  card: { boxShadow: '0px 8px 16px rgba(27, 31, 59, 0.06)' },
  float: { boxShadow: '0px 16px 40px rgba(27, 31, 59, 0.16)' },
} satisfies Record<string, ViewStyle>;

export const motion = { press: 80, state: 200, sheet: 300 } as const;

/** Every text/background pair the UI uses. Covered by the contrast test. */
export const TEXT_PAIRS: [fg: string, bg: string, use: string][] = [
  [color.ink900, color.white, 'chữ chính'],
  [color.ink600, color.white, 'chữ phụ'],
  [color.ink600, color.ink50, 'chữ phụ trên nền app'],
  [color.white, color.co500, 'chữ trên đầu trang'],
  [color.co50, color.co500, 'chữ phụ trên đầu trang, thanh tab'],
  [color.white, color.co600, 'chữ trên ô chọn ngày'],
  [color.co700, color.white, 'mục đang chọn'],
  [color.co700, color.co50, 'nút phụ, nhãn'],
  [color.ink900, color.sun400, 'nút CTA'],
  [color.ink700, color.ink100, 'nút nhẹ'],
  [color.sun800, color.sun100, 'nhãn cần chú ý'],
  [color.ok700, color.ok100, 'banner thành công'],
  [color.err700, color.err100, 'banner lỗi'],
  [color.err700, color.white, 'chữ báo lỗi dưới ô nhập'],
  [color.white, color.ink900, 'thông báo nổi'],
  [color.sun400, color.ink900, 'nút Hoàn tác trong thông báo nổi'],
];
