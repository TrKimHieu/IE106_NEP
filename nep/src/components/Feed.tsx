import { View } from 'react-native';

import { ShareCard } from '@/components/ShareCard';
import { Txt } from '@/components/ui';
import { SAMPLE_POSTS } from '@/content/posts';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { useStore } from '@/store';

/** The user's own posts first, then the sample community. */
export function Feed() {
  const { settings } = useStore();
  const st = useSt();
  const t = useTheme();
  const posts = [...(settings.posts ?? []), ...SAMPLE_POSTS];
  return (
    <View style={{ gap: 12 }}>
      {posts.map((p) => (
        <View key={p.id} style={st.post}>
          <View style={st.head}>
            <View style={st.avatar}><Txt v="label" color={t.onAccent}>{p.author[0]}</Txt></View>
            <View style={{ flex: 1 }}>
              <Txt v="label">{p.author}</Txt>
              <Txt v="caption">{p.at}</Txt>
            </View>
          </View>
          <Txt>{p.text}</Txt>
          {p.card && <ShareCard card={p.card} />}
        </View>
      ))}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  post: { backgroundColor: t.surface, borderRadius: R.card, padding: 14, gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
}));
