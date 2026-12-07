import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, TextInput, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/Icon';
import { PostComposer } from '@/components/PostComposer';
import { ShareCard } from '@/components/ShareCard';
import { Press, Txt } from '@/components/ui';
import { feedPosts, type FeedPost } from '@/lib/feed';
import { TOPIC_COLOR } from '@/lib/packColor';
import { haptic } from '@/lib/motion';
import { R, makeStyles, mix, useTheme } from '@/lib/theme';
import { useStore } from '@/store';
import { uid } from '@/store/seed';

/** The user's own posts first, then the sample community; like, comment, share, add a pack. */
export function Feed() {
  const { settings } = useStore();
  const st = useSt();
  const t = useTheme();
  const [composing, setComposing] = useState(false);
  return (
    <View style={{ gap: 12 }}>
      <Press onPress={() => setComposing(true)} style={st.compose} accessibilityRole="button" accessibilityLabel="Đăng bài mới">
        <View style={st.avatar}><Txt v="label" color={t.onAccent}>{(settings.session?.name || settings.name)[0]}</Txt></View>
        <Txt color={t.sub} style={{ flex: 1 }}>Bạn đang nghĩ gì…</Txt>
        <Icon name="photo" size={20} color={t.sub} />
      </Press>
      {feedPosts(settings).map((p) => <PostCard key={p.id} p={p} />)}
      <PostComposer visible={composing} onClose={() => setComposing(false)} />
    </View>
  );
}

function PostCard({ p }: { p: FeedPost }) {
  const { tasks, settings, dispatch } = useStore();
  const st = useSt();
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const following = !!p.pack && tasks.some((x) => x.packId === p.pack!.id);
  const send = () => {
    dispatch({ type: 'commentPost', id: p.id, comment: { id: uid(), author: settings.session?.name || settings.name, text: draft } });
    setDraft('');
  };
  // Double-tap the post body to like, as in photo apps. Only likes, never unlikes: a second double-tap keeps the heart.
  const pop = useSharedValue(0);
  const heart = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ scale: 0.6 + pop.value * 0.6 }] }));
  const likeByTap = () => {
    if (!p.liked) dispatch({ type: 'likePost', id: p.id });
    haptic.tick();
    pop.set(withSequence(withSpring(1, { damping: 12 }), withTiming(0, { duration: 300 })));
  };
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => { 'worklet'; scheduleOnRN(likeByTap); },
  });
  return (
    <View style={st.post}>
      <View style={st.head}>
        <View style={st.avatar}><Txt v="label" color={t.onAccent}>{p.author[0]}</Txt></View>
        <View style={{ flex: 1 }}>
          <Txt v="label">{p.author}</Txt>
          <Txt v="caption">{p.at}</Txt>
        </View>
      </View>
      <GestureDetector gesture={doubleTap}>
        <View style={st.body}>
          {!!p.text && <Txt>{p.text}</Txt>}
          {p.image && <Image source={{ uri: p.image }} style={st.photo} contentFit="cover" accessibilityLabel="Ảnh trong bài" />}
          {p.card && <ShareCard card={p.card} />}
          <Animated.View pointerEvents="none" style={[st.bigHeart, heart]}>
            <Icon name="heart" size={84} color={t.danger} />
          </Animated.View>
        </View>
      </GestureDetector>
      {p.pack && (
        <View style={[st.pack, { backgroundColor: mix(TOPIC_COLOR[p.pack.topic], t.surface, t.dark ? 0.22 : 0.16) }]}>
          <Icon name="leaf" size={22} color={t.text} />
          <View style={{ flex: 1 }}>
            <Txt v="label" numberOfLines={1}>{p.pack.title}</Txt>
            <Txt v="caption">{p.pack.days} ngày · {p.pack.items.length} việc</Txt>
          </View>
          <Press
            onPress={() => router.push({ pathname: '/pack/[id]', params: { id: p.pack!.id } })}
            hitSlop={8}
            style={[st.addBtn, { backgroundColor: following ? 'transparent' : t.accent }]}
            accessibilityRole="button">
            <Txt v="label" color={following ? t.sub : t.onAccent}>{following ? 'Đang theo' : 'Thêm gói này'}</Txt>
          </Press>
        </View>
      )}
      <View style={st.actions}>
        <Press onPress={() => dispatch({ type: 'likePost', id: p.id })} hitSlop={8} style={st.action} accessibilityRole="button" accessibilityState={{ selected: p.liked }} accessibilityLabel={`Thích, ${p.likeCount} lượt`}>
          <Icon name={p.liked ? 'heart' : 'heartOutline'} size={20} color={p.liked ? t.danger : t.sub} />
          <Txt v="sub" color={p.liked ? t.danger : t.sub}>{p.likeCount}</Txt>
        </Press>
        <Press onPress={() => setOpen((o) => !o)} hitSlop={8} style={st.action} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Bình luận, ${p.allComments.length}`}>
          <Icon name="comment" size={20} color={t.sub} />
          <Txt v="sub" color={t.sub}>{p.allComments.length}</Txt>
        </Press>
        <Press onPress={() => Share.share({ message: `${p.author} trên Nếp: ${p.text}${p.pack ? `\nGói: ${p.pack.title}` : ''}` }).catch(() => {})} hitSlop={8} style={st.action} accessibilityRole="button" accessibilityLabel="Chia sẻ">
          <Icon name="share" size={20} color={t.sub} />
        </Press>
      </View>
      {open && (
        <View style={{ gap: 8 }}>
          {p.allComments.map((c) => (
            <View key={c.id} style={st.comment}>
              <Txt v="label">{c.author}</Txt>
              <Txt v="sub">{c.text}</Txt>
            </View>
          ))}
          <View style={st.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              placeholder="Viết bình luận…"
              placeholderTextColor={t.sub}
              returnKeyType="send"
              style={[st.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
              accessibilityLabel="Viết bình luận"
            />
            <Press onPress={send} disabled={!draft.trim()} hitSlop={8} style={[st.sendBtn, { backgroundColor: draft.trim() ? t.accent : t.chip }]} accessibilityRole="button" accessibilityLabel="Gửi bình luận">
              <Icon name="send" size={18} color={draft.trim() ? t.onAccent : t.sub} />
            </Press>
          </View>
        </View>
      )}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  body: { gap: 10 },
  bigHeart: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  compose: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderRadius: R.card, padding: 14 },
  post: { backgroundColor: t.surface, borderRadius: R.card, padding: 14, gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: R.control },
  pack: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.control },
  addBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: R.full },
  actions: { flexDirection: 'row', gap: 20, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 },
  comment: { backgroundColor: t.chip, borderRadius: R.control, paddingHorizontal: 12, paddingVertical: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, backgroundColor: t.chip, borderRadius: R.full, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: t.text },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
}));
