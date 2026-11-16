import Svg, { Path } from 'react-native-svg';

import { Icon, type IconName } from '@/components/Icon';

// A shared 24px grid and 1.5px stroke keeps the quick-add controls quiet and uniform.
const paths: Partial<Record<IconName | 'chevronDown' | 'square', string>> = {
  at: 'M16 8v6a2 2 0 0 0 4 0v-2a8 8 0 1 0-3 6.25 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  work: 'M8 6V4h8v2 M4 7h16v13H4z M4 11l8 4 8-4 M10 13v3h4v-3',
  book: 'M12 5v15 M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1',
  coffee: 'M4 8h12v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M16 9h2a3 3 0 0 1 0 6h-2 M4 22h14 M7 2v2 M12 2v2',
  run: 'M15 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3 M7 10l4-3 4 4 4 1 M12 8l-3 6 5 3v5 M9 14l-3 5H2',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8',
  home: 'M3 10l9-7 9 7 M5 9v12h14V9 M9 21v-8h6v8',
  cart: 'M2 3h3l3 13h11l3-9H6 M10 20h.01 M18 20h.01',
  phone: 'M8 3H4c-2 9 8 19 17 17v-4l-5-2-2 2a14 14 0 0 1-6-6l2-2z',
  music: 'M9 18V5l12-2v13 M9 8l12-2 M9 18a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3 M21 16a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  checklist: 'M9 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9 M2 4l3 3 5-5 M8 12h9 M8 16h9',
  calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  repeat: 'M17 2l4 4-4 4 M3 11V9a3 3 0 0 1 3-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 0 1-3 3H3',
  chevronDown: 'M6 9l6 6 6-6',
  square: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2',
  check: 'M5 12l4 4L19 6',
  plus: 'M12 5v14 M5 12h14',
  close: 'M6 6l12 12 M6 18L18 6',
};

export function QuickAddIcon({ name, size = 18, color = '#1E1E1E' }: {
  name: IconName | 'chevronDown' | 'square'; size?: number; color?: string;
}) {
  const d = paths[name];
  // Existing tasks may use any icon from the app's full library; preserve their identity.
  if (!d) return <Icon name={name as IconName} size={size} color={color} />;
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
    <Path d={d} stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}
