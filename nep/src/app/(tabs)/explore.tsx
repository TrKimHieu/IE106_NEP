import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { Icon } from '@/components/Icon';
import { Press, Selection, Txt } from '@/components/ui';
import { PACKS, TOPICS } from '@/content/packs';
import { TOPIC_COLOR } from '@/lib/packColor';
import { packLevel, packProgress } from '@/lib/packs';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { useKeyboardHeight } from '@/lib/keyboard';
import { R, makeStyles, mix, taskInk, useTheme } from '@/lib/theme';
import { todayKey } from '@/lib/time';
import { useStore } from '@/store';

type Tab = 'packs' | 'feed';

export default function ExploreScreen() {
  const { tasks } = useStore();
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  const { width } = useWindowDimensions();
  const kb = useKeyboardHeight();
  const t = useTheme();
  const st = useSt();
  const [tab, setTab] = useState<Tab>('packs');
  const today = todayKey();
  const joined = PACKS.filter((p) => tasks.some((x) => x.packId === p.id));

  return (
    <View style={[st.root, { paddingTop: insets.top }, vp.extraPad(20)]}>
      {/* Comment fields live in this scroll: iOS insets it for the keyboard; Android (edge-to-edge) gets the same room as bottom padding. */}
      <ScrollView
        contentContainerStyle={[st.scroll, { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' }, Platform.OS === 'android' && kb > 0 && { paddingBottom: kb + 40 }]}
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {/* No page title: the tab bar already names this screen. */}
        <Txt v="sub" accessibilityRole="header">Chọn một gói nếp, Nếp tự xếp vào lịch của bạn.</Txt>

        <View style={st.seg}>
          {([['packs', 'Gói nếp'], ['feed', 'Bảng tin']] as const).map(([k, label]) => {
            const sel = k === tab;
            return (
              <Press key={k} onPress={() => setTab(k)} style={st.segBtn} accessibilityRole="tab" accessibilityState={{ selected: sel }}>
                {sel && <Selection color={t.accent} radius={R.full} />}
                <Text style={[st.segText, { color: sel ? t.onAccent : t.text }]}>{label}</Text>
              </Press>
            );
          })}
        </View>

        {tab === 'feed' ? <Feed /> : (
          <>
            {joined.length > 0 && (
              <>
                <Txt v="h2">Đang theo</Txt>
                {joined.map((p) => {
                  const pr = packProgress(tasks, p.id, today);
                  const c = TOPIC_COLOR[p.topic];
                  return (
                    <Press key={p.id} style={st.joined} onPress={() => router.push({ pathname: '/pack/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={`${p.title}, ngày ${pr.day} trên ${pr.total}`}>
                      <View style={st.joinedHead}>
                        <Txt v="title" style={{ flex: 1 }} numberOfLines={1}>{p.title}</Txt>
                        <Icon name="flame" size={18} color={t.danger} />
                        <Txt v="mono">{pr.streak}</Txt>
                      </View>
                      <View style={st.bar}><View style={[st.barFill, { width: `${Math.round((pr.day / Math.max(pr.total, 1)) * 100)}%`, backgroundColor: c }]} /></View>
                      <Txt v="caption">Cấp {packLevel(tasks, p, today) + 1} · Ngày {pr.day}/{pr.total} · hoàn thành {pr.pct}%</Txt>
                    </Press>
                  );
                })}
              </>
            )}

            {TOPICS.map((topic) => (
              <View key={topic} style={{ gap: 10 }}>
                <Txt v="h2">{topic}</Txt>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
                  {PACKS.filter((p) => p.topic === topic).map((p, _, all) => {
                    const c = TOPIC_COLOR[p.topic];
                    return (
                      // A lone pack spans the row instead of leaving half of it empty.
                      <Press key={p.id} style={[st.card, all.length === 1 && { width: width - 40 }, { backgroundColor: mix(c, t.surface, t.dark ? 0.2 : 0.14) }]} onPress={() => router.push({ pathname: '/pack/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.title}>
                        <Icon name={p.items[0].icon} size={26} color={taskInk(c, t)} />
                        <Txt v="title" numberOfLines={2} style={{ marginTop: 'auto' }}>{p.title}</Txt>
                        <Txt v="caption">{p.days} ngày · {p.items.length} việc</Txt>
                      </Press>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { padding: 20, paddingBottom: 140, gap: 16 },
  seg: { flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: t.surface, borderRadius: R.full, padding: 4 },
  segBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: R.full },
  segText: { fontSize: 14, fontWeight: '600' },
  joined: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, gap: 8 },
  joinedHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: { height: 8, borderRadius: 4, backgroundColor: t.bg, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  card: { width: 170, height: 128, borderRadius: R.card, padding: 14, gap: 4 },
}));
