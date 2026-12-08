import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { R, makeStyles, useTheme } from '@/lib/theme';

import { Txt } from '../ui';
import { Mascot, type MascotState } from './index';

/**
 * The mascot saying one thing: the same piece for the guide tour, popups and reminders
 * (and a widget later). `stack` puts the bubble under a big mascot; the default sits them side by side.
 */
export function MascotSay({
  state = 'happy',
  size = 56,
  stack = false,
  children,
  style,
}: {
  state?: MascotState;
  size?: number;
  stack?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const st = useSt();
  return (
    <View style={[stack ? st.stack : st.row, style]}>
      <View style={[st.disc, { width: size, height: size, borderRadius: size / 2, backgroundColor: t.accent }]}>
        <Mascot state={state} size={size} />
      </View>
      <View style={[st.bubble, stack ? st.bubbleStack : st.bubbleRow]}>
        {typeof children === 'string' ? <Txt v="body">{children}</Txt> : children}
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  stack: { alignItems: 'center', gap: 14 },
  disc: { alignItems: 'center', justifyContent: 'center' },
  bubble: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: t.line },
  // Flat corner on the side facing the mascot reads as a speech tail without extra shapes.
  bubbleRow: { flex: 1, borderBottomLeftRadius: 6 },
  bubbleStack: { alignSelf: 'stretch' },
}));
