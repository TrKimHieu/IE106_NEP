import { Input } from '@/components/Input';
import { SAMPLE_POSTS } from '@/content/posts';
import type { Post } from '@/store/types';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Platform, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { LinearTransition, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Avatar } from '@/components/Avatar';
import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { PostComposer } from '@/components/PostComposer';
import { ShareCard } from '@/components/ShareCard';
import { Button, Press, Sheet, Txt } from '@/components/ui';
import { feedPosts, type FeedPost } from '@/lib/feed';
import { TOPIC_COLOR } from '@/lib/packColor';
import { EASE_OUT, haptic, layoutAnim, TIMING } from '@/lib/motion';
import { F, R, PALETTE, makeStyles, mix, readable, useTheme } from '@/lib/theme';
import { useStore } from '@/store';
import { uid } from '@/store/seed';

/** The user's own posts first, then the sample community; like, comment, share, add a pack. */
export function Feed() {
  const { settings } = useStore();
  const st = useSt();
  const t = useTheme();
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  return (
    <View style={{ gap: 12 }}>
      <Press onPress={() => setComposing(true)} style={st.compose} accessibilityRole="button" accessibilityLabel="Đăng bài mới">
        <Avatar size={36} />
        <Txt v="label" style={st.grow}>Đăng bài mới</Txt>
        <Icon name="photo" size={20} color={t.sub} />
      </Press>
      {feedPosts(settings).map((p) => <PostCard key={p.id} p={p} onEdit={setEditing} />)}
      <PostComposer visible={composing} onClose={() => setComposing(false)} />
      {editing && <PostComposer key={editing.id} visible editing={editing} onClose={() => setEditing(null)} />}
    </View>
  );
}

const authorColors = new Map(SAMPLE_POSTS.map((post, i) => [post.author, PALETTE[i % PALETTE.length]]));
const stamp = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const timeLabel = (createdAt?: number, fallback?: string) => createdAt && Number.isFinite(createdAt) ? stamp.format(createdAt) : fallback;
const rowMotion = layoutAnim(LinearTransition.duration(TIMING.base.duration).reduceMotion(ReduceMotion.System));

function Reveal({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  useEffect(() => { progress.set(withTiming(1, { ...TIMING.fast, reduceMotion: ReduceMotion.System })); }, [progress]);
  const style = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: (1 - progress.value) * -6 }] }));
  return <Animated.View style={[{ gap: 8 }, style]}>{children}</Animated.View>;
}

function PostCard({ p, onEdit }: { p: FeedPost; onEdit: (post: Post) => void }) {
  const { tasks, settings, dispatch } = useStore();
  const st = useSt();
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Window position of the kebab while its popup is open.
  const [menu, setMenu] = useState<{ top: number; right: number } | null>(null);
  const kebab = useRef<ComponentRef<typeof View>>(null);
  const window = useWindowDimensions();
  const openMenu = () => kebab.current?.measureInWindow((x, y, width, height) =>
    setMenu({ top: Math.min(y + height, window.height - 130), right: Math.max(12, window.width - x - width) }));
  const [draft, setDraft] = useState('');
  const reducedMotion = useReducedMotion();
  const { toast } = useFeedback();
  const displayAuthor = p.own ? settings.name : p.author;
  const pack = p.pack;
  const following = !!pack && tasks.some((x) => x.packId === pack.id);
  const comment = draft.trim();
  const send = () => {
    if (!comment) return;
    dispatch({ type: 'commentPost', id: p.id, comment: { id: uid(), author: settings.name, text: comment, createdAt: Date.now() } });
    haptic.tick();
    setDraft('');
  };
  const remove = () => {
    const index = (settings.posts ?? []).findIndex((post) => post.id === p.id);
    const post = settings.posts?.[index];
    if (!post) return;
    const interactions = settings.postState?.[p.id];
    setDeleting(false);
    dispatch({ type: 'deletePost', id: p.id });
    toast({ message: 'Đã xóa bài viết', icon: 'trash', color: t.danger,
      action: { label: 'Hoàn tác', run: () => dispatch({ type: 'restorePost', post, index, interactions }) } });
  };
  const share = async () => {
    const message = [`${displayAuthor} trên Nếp`, p.text, p.card?.title, ...(p.card?.lines ?? []), pack?.title].filter(Boolean).join('\n');
    try {
      if (Platform.OS !== 'web') await Share.share({ message });
      else if (navigator.share) await navigator.share({ text: message });
      else {
        await navigator.clipboard.writeText(message);
        toast({ message: 'Đã sao chép nội dung bài', icon: 'copy' });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      toast({ message: 'Không thể chia sẻ bài viết', icon: 'share' });
    }
  };
  const openPack = () => {
    if (pack) router.push({ pathname: '/pack/[id]', params: { id: pack.id } });
  };
  // Double-tap the post body to like, as in photo apps. Only likes, never unlikes: a second double-tap keeps the heart.
  const pop = useSharedValue(0);
  const heart = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ scale: 0.6 + pop.value * 0.6 }] }));
  const likeByTap = () => {
    if (!p.liked) dispatch({ type: 'likePost', id: p.id });
    haptic.tick();
    if (!reducedMotion) pop.set(withSequence(withSpring(1, { damping: 12 }), withTiming(0, { duration: 300 })));
  };
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => { 'worklet'; scheduleOnRN(likeByTap); },
  });
  return (
    <Animated.View layout={rowMotion} style={st.post}>
      <View style={st.head}>
        <Avatar size={36} name={p.own ? undefined : p.author} color={p.own ? undefined : authorColors.get(p.author)} />
        <View style={st.grow}>
          <Txt v="label">{displayAuthor}</Txt>
          <Txt v="caption">{timeLabel(p.createdAt, p.at)}</Txt>
        </View>
        {p.own && <View ref={kebab} collapsable={false}>
          <Press style={st.more} onPress={openMenu} accessibilityRole="button" accessibilityLabel="Tùy chọn bài viết" accessibilityState={{ expanded: !!menu }}>
            <Icon name="more" size={22} color={t.sub} />
          </Press>
        </View>}
      </View>
      <GestureDetector gesture={doubleTap}>
        <View style={st.body}>
          {!!p.text && <Txt>{p.text}</Txt>}
          {p.image && <Image source={{ uri: p.image }} style={st.photo} contentFit="cover" alt="Ảnh trong bài" />}
          {p.card && <ShareCard card={p.card} footer={pack && (
            <Press style={st.packFooter} onPress={openPack} accessibilityRole="button" accessibilityLabel={`Xem gói ${pack.title}`}>
              <Icon name="leaf" size={18} color={t.onAccent} />
              <Txt v="label" color={t.onAccent}>{following ? 'Xem gói đang theo' : 'Xem gói này'}</Txt>
            </Press>
          )} />}
          <Animated.View pointerEvents="none" style={[st.bigHeart, heart]}>
            <Icon name="heart" size={84} color={t.danger} />
          </Animated.View>
        </View>
      </GestureDetector>
      {pack && !p.card && (
        <Press
          style={[st.pack, { backgroundColor: mix(TOPIC_COLOR[pack.topic], t.surface, t.dark ? 0.22 : 0.16) }]}
          onPress={openPack}
          accessibilityRole="button"
          accessibilityLabel={`Xem gói ${pack.title}. ${pack.days} ngày, ${pack.items.length} việc${following ? '. Đang theo' : ''}`}>
          <Icon name="leaf" size={22} color={t.text} />
          <View style={st.grow}>
            <Txt v="label">{pack.title}</Txt>
            <Txt v="sub" color={t.text}>{pack.days} ngày · {pack.items.length} việc{following ? ' · Đang theo' : ''}</Txt>
          </View>
          <Icon name="chevronRight" size={18} color={t.text} />
        </Press>
      )}
      <View style={st.actions}>
        <Press onPress={() => { haptic.tick(); dispatch({ type: 'likePost', id: p.id }); }} style={st.action} accessibilityRole="button" accessibilityState={{ selected: p.liked }} accessibilityLabel={`${p.liked ? 'Bỏ thích' : 'Thích'}, ${p.likeCount} lượt`}>
          <Icon name={p.liked ? 'heart' : 'heartOutline'} size={20} color={p.liked ? t.danger : t.sub} />
          <Txt v="sub" color={p.liked ? readable(t.danger, t.surface) : t.sub}>{p.likeCount}</Txt>
        </Press>
        <Press onPress={() => setOpen((o) => !o)} style={st.action} accessibilityRole="button" aria-expanded={open} accessibilityLabel={`Bình luận, ${p.allComments.length}`}>
          <Icon name="comment" size={20} color={t.sub} />
          <Txt v="sub" color={t.sub}>{p.allComments.length}</Txt>
        </Press>
        <Press onPress={share} style={st.action} accessibilityRole="button" accessibilityLabel="Chia sẻ">
          <Icon name="share" size={20} color={t.sub} />
        </Press>
      </View>
      {open && (
        <Reveal>
          {p.allComments.map((c) => (
            <View key={c.id} style={st.comment}>
              <View style={st.commentHead}>
                <Txt v="label">{c.author}</Txt>
                {!!timeLabel(c.createdAt, c.at) && <Txt v="caption">{timeLabel(c.createdAt, c.at)}</Txt>}
              </View>
              <Txt v="sub">{c.text}</Txt>
            </View>
          ))}
          <View style={st.inputRow}>
            <Input
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              placeholder="Viết bình luận…"
              placeholderTextColor={readable(t.sub, t.chip)}
              returnKeyType="send"
              style={st.input}
              accessibilityLabel="Viết bình luận"
            />
            <Press onPress={send} disabled={!comment} style={[st.sendBtn, { backgroundColor: comment ? t.accent : t.chip }]} accessibilityRole="button" aria-disabled={!comment} accessibilityLabel="Gửi bình luận">
              <Icon name="send" size={18} color={comment ? t.onAccent : t.sub} />
            </Press>
          </View>
        </Reveal>
      )}
      {menu && <Modal transparent statusBarTranslucent navigationBarTranslucent visible animationType="none" onRequestClose={() => setMenu(null)}>
        <Press style={StyleSheet.absoluteFill} onPress={() => setMenu(null)} accessibilityRole="button" accessibilityLabel="Đóng menu bài viết" />
        <Animated.View entering={layoutAnim(ZoomIn.duration(TIMING.fast.duration).easing(EASE_OUT))} style={[st.popup, menu]} accessibilityViewIsModal>
          <Press style={st.menuItem} accessibilityRole="button" onPress={() => { setMenu(null); onEdit(p); }}>
            <Icon name="pencil" size={20} color={t.text} /><Txt v="label">Sửa bài</Txt>
          </Press>
          <Press style={[st.menuItem, st.menuLine]} accessibilityRole="button" onPress={() => { setMenu(null); setDeleting(true); }}>
            <Icon name="trash" size={20} color={t.danger} /><Txt v="label" color={t.danger}>Xóa bài</Txt>
          </Press>
        </Animated.View>
      </Modal>}
      {p.own && deleting && <Sheet visible onClose={() => setDeleting(false)}>
        <Txt v="h2" accessibilityRole="header">Xóa bài viết?</Txt>
        <Txt v="sub" style={st.deleteSummary} numberOfLines={2}>{p.text || pack?.title || p.card?.title || 'Bài có ảnh đính kèm'}</Txt>
        <View style={st.menu}>
          <Button label="Giữ bài" variant="ghost" style={st.grow} onPress={() => setDeleting(false)} />
          <Button label="Xóa bài" variant="danger" style={st.grow} onPress={remove} />
        </View>
      </Sheet>}
    </Animated.View>
  );
}

const useSt = makeStyles((t) => ({
  body: { gap: 10 },
  bigHeart: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  compose: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderRadius: R.card, padding: 14 },
  grow: { flex: 1, minWidth: 0 },
  post: { backgroundColor: t.surface, borderRadius: R.card, padding: 14, gap: 10 },
  more: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  menu: { flexDirection: 'row', gap: 8, backgroundColor: t.chip, borderRadius: R.control },
  popup: { position: 'absolute', minWidth: 164, backgroundColor: t.raised, borderRadius: R.control, paddingHorizontal: 14, elevation: 6, boxShadow: '0 5px 20px #0003' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  menuLine: { borderTopWidth: 1, borderTopColor: t.line },
  deleteSummary: { marginTop: 8, marginBottom: 14 },
  packFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4, minHeight: 48 },
  commentHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: R.control },
  pack: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.control },
  actions: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 8 },
  action: { flex: 1, minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: R.control },
  comment: { backgroundColor: t.chip, borderRadius: R.control, paddingHorizontal: 12, paddingVertical: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 48, backgroundColor: t.chip, borderRadius: R.control, paddingHorizontal: 12, paddingVertical: 8, fontFamily: F.regular, fontSize: 16, color: t.text },
  sendBtn: { width: 48, height: 48, borderRadius: R.control, alignItems: 'center', justifyContent: 'center' },
}));
