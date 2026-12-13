import { Input } from '@/components/Input';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, View } from 'react-native';

import { useFeedback } from './Feedback';
import { Icon } from './Icon';
import { Button, Press, Sheet, Txt } from './ui';
import { PACKS } from '@/content/packs';
import { TOPIC_COLOR } from '@/lib/packColor';
import { POST_PHOTO_OPTIONS, photoTooBig } from '@/lib/photo';
import { F, R, makeStyles, mix, readable, useTheme } from '@/lib/theme';
import { useStore } from '@/store';
import { uid } from '@/store/seed';
import type { Post } from '@/store/types';

/** Write a Bảng tin post with optional photo and habit pack. Mock: posts stay on this device. */
type Props = { visible: boolean; initialPackId?: string; editing?: Post; onClose: () => void };

export function PostComposer({ visible, ...props }: Props) {
  return visible ? <PostDraft key={props.editing?.id ?? 'new'} {...props} /> : null;
}

function PostDraft({ initialPackId, editing, onClose }: Omit<Props, 'visible'>) {
  const t = useTheme();
  const st = useSt();
  const { settings, dispatch } = useStore();
  const { toast } = useFeedback();
  const [text, setText] = useState(editing?.text ?? '');
  const [image, setImage] = useState<string | undefined>(editing?.image);
  // null = user removed the pack; undefined = fall back to the one passed in.
  const [packPick, setPackPick] = useState<string | null | undefined>();
  const [choosing, setChoosing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [picking, setPicking] = useState(false);
  const request = useRef(0);
  const saved = useRef(false);
  const packId = packPick === undefined ? (editing?.packId ?? initialPackId) : packPick ?? undefined;
  const pack = PACKS.find((p) => p.id === packId);
  const dirty = text.trim() !== (editing?.text.trim() ?? '') || image !== editing?.image || packId !== (editing?.packId ?? initialPackId);

  useEffect(() => () => { request.current += 1; }, []);

  const close = () => {
    request.current += 1;
    Keyboard.dismiss();
    onClose();
  };
  const cancel = () => {
    if (dirty) { Keyboard.dismiss(); setDiscarding(true); }
    else close();
  };
  const pickImage = async () => {
    if (picking) return;
    const active = ++request.current;
    // Some browsers never resolve the picker after the file dialog is canceled.
    if (Platform.OS !== 'web') setPicking(true);
    try {
      const res = await ImagePicker.launchImageLibraryAsync(POST_PHOTO_OPTIONS);
      if (res.canceled || active !== request.current) return;
      const a = res.assets[0];
      const uri = a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
      if (photoTooBig(uri)) toast({ message: 'Ảnh quá lớn, hãy chọn ảnh khác', icon: 'photo' });
      else setImage(uri);
    } catch {
      if (active === request.current) toast({ message: 'Không thể mở thư viện ảnh', icon: 'photo' });
    } finally {
      if (active === request.current) setPicking(false);
    }
  };
  const post = () => {
    const patch = { text: text.trim(), image, packId };
    if (saved.current || picking || (!patch.text && !image && !pack && !editing?.card)) return;
    saved.current = true;
    if (editing) {
      dispatch({ type: 'editPost', id: editing.id, patch });
      toast({ message: 'Đã lưu chỉnh sửa bài viết', icon: 'checkCircle' });
    } else {
      dispatch({ type: 'post', post: { ...patch, id: uid(), author: settings.name, at: 'Vừa xong', createdAt: Date.now() } });
      toast({ message: 'Đã đăng bài', icon: 'checkCircle' });
    }
    close();
  };

  return (
    <Sheet visible onClose={discarding ? () => setDiscarding(false) : cancel} scroll>
      {discarding ? <>
        <Txt v="h2">Bỏ thay đổi?</Txt>
        <Txt v="sub" style={{ marginVertical: 8 }}>Nội dung đang soạn sẽ bị bỏ.</Txt>
        <Button label="Tiếp tục soạn" onPress={() => setDiscarding(false)} />
        <Button label="Bỏ thay đổi" variant="danger" onPress={close} />
      </> : <>
        <Txt v="h1" style={{ marginBottom: 12 }}>{editing ? 'Sửa bài viết' : 'Đăng bài'}</Txt>
        <Input
          value={text}
          onChangeText={setText}
          placeholder="Bạn đang nghĩ gì…"
          placeholderTextColor={readable(t.sub, t.surface)}
          multiline
          style={st.input}
          accessibilityLabel="Nội dung bài đăng"
        />
        {image && (
          <View>
            <Image source={{ uri: image }} style={st.photo} contentFit="cover" alt="Ảnh đính kèm" />
            <Press onPress={() => setImage(undefined)} style={st.remove} accessibilityRole="button" accessibilityLabel="Bỏ ảnh">
              <Icon name="close" size={16} color="#FFFFFF" />
            </Press>
          </View>
        )}
        {pack && (
          <View style={[st.chip, { backgroundColor: mix(TOPIC_COLOR[pack.topic], t.surface, 0.18) }]}>
            <Icon name="leaf" size={18} color={t.text} />
            <Txt v="label" style={st.grow}>{pack.title}</Txt>
            <Press onPress={() => setPackPick(null)} style={st.removePack} accessibilityRole="button" accessibilityLabel="Bỏ gói">
              <Icon name="close" size={16} color={t.sub} />
            </Press>
          </View>
        )}
        <View style={st.tools}>
          <Button label={picking ? 'Đang chọn ảnh' : 'Ảnh'} icon="photo" variant="surface" disabled={picking} style={{ flex: 1 }} onPress={pickImage} />
          <Button label="Gói" icon="leaf" variant="surface" style={{ flex: 1 }} onPress={() => setChoosing((c) => !c)} />
        </View>
        {choosing && (
          <View style={st.list}>
            {PACKS.map((p) => (
              <Press key={p.id} onPress={() => { setPackPick(p.id); setChoosing(false); }} style={st.row} accessibilityRole="button">
                <View style={[st.dot, { backgroundColor: TOPIC_COLOR[p.topic] }]} />
                <Txt style={st.grow}>{p.title}</Txt>
                <Txt v="caption">{p.days} ngày</Txt>
              </Press>
            ))}
          </View>
        )}
        <Button label={editing ? 'Lưu chỉnh sửa' : 'Đăng'} icon={editing ? 'check' : 'send'} disabled={picking || (!text.trim() && !image && !pack && !editing?.card)} style={{ marginTop: 12 }} onPress={post} />
        <Button label="Hủy" variant="ghost" onPress={cancel} />
      </>}
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  input: { minHeight: 96, backgroundColor: t.surface, borderRadius: R.card, padding: 14, fontFamily: F.regular, fontSize: 16, color: t.text, textAlignVertical: 'top', marginBottom: 10 },
  grow: { flex: 1, minWidth: 0 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: R.control, marginBottom: 10 },
  remove: { position: 'absolute', top: 8, right: 8, width: 48, height: 48, borderRadius: R.full, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.control, marginBottom: 10 },
  removePack: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  tools: { flexDirection: 'row', gap: 10 },
  list: { marginTop: 10, backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
