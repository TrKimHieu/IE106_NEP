import { useRef } from 'react';
import { View, type ViewInstance } from 'react-native';

import { useFeedback } from '@/components/Feedback';
import { ShareCard } from '@/components/ShareCard';
import { Button, Sheet, Txt } from '@/components/ui';
import { shareCard } from '@/lib/share';
import { uid } from '@/store/seed';
import { useStore } from '@/store';
import type { Post } from '@/store/types';

/** Preview of a share card with "share out" and "post to Bảng tin". */
export function ShareSheet({ card, text, onClose }: { card: NonNullable<Post['card']> | null; text: string; onClose: () => void }) {
  const { settings, dispatch } = useStore();
  const { toast } = useFeedback();
  const ref = useRef<ViewInstance>(null);
  const author = settings.session?.name || settings.name;
  const fallback = `${card?.title}\n${card?.lines.join('\n')}\n— chia sẻ từ Nếp`;
  return (
    <Sheet visible={!!card} onClose={onClose} scroll>
      <Txt v="h1" style={{ marginBottom: 12 }}>Chia sẻ</Txt>
      {card && <ShareCard ref={ref} card={card} author={author} />}
      <View style={{ gap: 10, marginTop: 16 }}>
        <Button label="Chia sẻ ra ngoài" onPress={() => shareCard(ref, fallback)} />
        <Button label="Đăng lên Bảng tin" variant="surface" onPress={() => {
          if (!card) return;
          dispatch({ type: 'post', post: { id: uid(), author, at: 'Vừa xong', text, card } });
          toast({ message: 'Đã đăng lên Bảng tin', icon: 'checkCircle' });
          onClose();
        }} />
      </View>
    </Sheet>
  );
}
