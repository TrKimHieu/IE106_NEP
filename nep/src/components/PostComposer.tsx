import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';

import { useFeedback } from './Feedback';
import { Icon } from './Icon';
import { Button, Press, Sheet, Txt } from './ui';
import { PACKS } from '@/content/packs';
import { TOPIC_COLOR } from '@/lib/packColor';
import { POST_PHOTO_OPTIONS, photoTooBig } from '@/lib/photo';
import { R, makeStyles, mix, useTheme } from '@/lib/theme';
import { useStore } from '@/store';
import { uid } from '@/store/seed';

/** Write a Bảng tin post with optional photo and habit pack. Mock: posts stay on this device. */
export function PostComposer({ visible, initialPackId, onClose }: { visible: boolean; initialPackId?: string; onClose: () => void }) {
  const t = useTheme();
  const st = useSt();
  const { settings, dispatch } = useStore();
  const { toast } = useFeedback();
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | undefined>();
  // null = user removed the pack; undefined = fall back to the one passed in.
  const [packPick, setPackPick] = useState<string | null | undefined>();
  const [choosing, setChoosing] = useState(false);
  const packId = packPick === undefined ? initialPackId : packPick ?? undefined;
  const pack = PACKS.find((p) => p.id === packId);

  const close = () => {
    setText('');
    setImage(undefined);
    setPackPick(undefined);
    setChoosing(false);
    onClose();
  };
  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync(POST_PHOTO_OPTIONS);
    const a = res.canceled ? null : res.assets[0];
    if (!a) return;
    // Inline data: URI like the avatar, so the photo survives cache purges and works on web.
    const uri = a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
    if (photoTooBig(uri)) toast({ message: 'Ảnh quá lớn, hãy chọn ảnh khác', icon: 'photo' });
    else setImage(uri);
  };
  const post = () => {
    const author = settings.session?.name || settings.name;
    dispatch({ type: 'post', post: { id: uid(), author, at: 'Vừa xong', text: text.trim(), image, packId } });
    close();
  };

  return (
    <Sheet visible={visible} onClose={close} scroll>
      <Txt v="h1" style={{ marginBottom: 12 }}>Đăng bài</Txt>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Bạn đang nghĩ gì…"
        placeholderTextColor={t.sub}
        multiline
        style={[st.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
        accessibilityLabel="Nội dung bài đăng"
      />
      {image && (
        <View>
          <Image source={{ uri: image }} style={st.photo} contentFit="cover" accessibilityLabel="Ảnh đính kèm" />
          <Press onPress={() => setImage(undefined)} hitSlop={10} style={st.remove} accessibilityRole="button" accessibilityLabel="Bỏ ảnh">
            <Icon name="close" size={16} color="#FFFFFF" />
          </Press>
        </View>
      )}
      {pack && (
        <View style={[st.chip, { backgroundColor: mix(TOPIC_COLOR[pack.topic], t.surface, 0.18) }]}>
          <Icon name="leaf" size={18} color={t.text} />
          <Txt v="label" style={{ flex: 1 }} numberOfLines={1}>{pack.title}</Txt>
          <Press onPress={() => setPackPick(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Bỏ gói">
            <Icon name="close" size={16} color={t.sub} />
          </Press>
        </View>
      )}
      <View style={st.tools}>
        <Button label="Ảnh" icon="photo" variant="surface" style={{ flex: 1 }} onPress={pickImage} />
        <Button label="Gói" icon="leaf" variant="surface" style={{ flex: 1 }} onPress={() => setChoosing((c) => !c)} />
      </View>
      {choosing && (
        <View style={st.list}>
          {PACKS.map((p) => (
            <Press key={p.id} onPress={() => { setPackPick(p.id); setChoosing(false); }} style={st.row} accessibilityRole="button">
              <View style={[st.dot, { backgroundColor: TOPIC_COLOR[p.topic] }]} />
              <Txt style={{ flex: 1 }} numberOfLines={1}>{p.title}</Txt>
              <Txt v="caption">{p.days} ngày</Txt>
            </Press>
          ))}
        </View>
      )}
      <Button label="Đăng" icon="send" disabled={!text.trim() && !image && !pack} style={{ marginTop: 12 }} onPress={post} />
    </Sheet>
  );
}

const useSt = makeStyles((t) => ({
  input: { minHeight: 96, backgroundColor: t.surface, borderRadius: R.card, padding: 14, fontSize: 16, color: t.text, textAlignVertical: 'top', marginBottom: 10 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: R.control, marginBottom: 10 },
  remove: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.control, marginBottom: 10 },
  tools: { flexDirection: 'row', gap: 10 },
  list: { marginTop: 10, backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
