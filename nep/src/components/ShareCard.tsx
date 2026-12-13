import { forwardRef, type ReactNode } from 'react';
import { View, type ViewInstance } from 'react-native';

import { Txt } from '@/components/ui';
import { R, makeStyles, useTheme } from '@/lib/theme';
import type { Post } from '@/store/types';

/** The image people share: accent background, app name, a title and a few lines. */
export const ShareCard = forwardRef<ViewInstance, { card: NonNullable<Post['card']>; author?: string; footer?: ReactNode }>(function ShareCard({ card, author, footer }, ref) {
  const st = useSt();
  const t = useTheme();
  return (
    <View ref={ref} collapsable={false} style={[st.card, { backgroundColor: t.accent }]}>
      <Txt v="caption" color={t.onAccent}>Nếp · xây nếp sống</Txt>
      <Txt v="h2" color={t.onAccent}>{card.title}</Txt>
      {card.lines.map((l) => <Txt key={l} v="label" color={t.onAccent}>{l}</Txt>)}
      {footer}
      {author && <Txt v="caption" color={t.onAccent} style={{ marginTop: 4 }}>— {author}</Txt>}
    </View>
  );
});

const useSt = makeStyles(() => ({
  card: { borderRadius: R.card, padding: 18, gap: 4 },
}));
