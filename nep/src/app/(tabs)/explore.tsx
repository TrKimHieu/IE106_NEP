import { useTour } from '@/components/tour/session';
import { PRACTICE_PACK, STEPS } from '@/components/tour/steps';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Feed } from '@/components/Feed';
import { Icon } from '@/components/Icon';
import { Press, Selection, Txt } from '@/components/ui';
import { PACKS, TOPICS } from '@/content/packs';
import { TIMING } from '@/lib/motion';
import { TOPIC_COLOR } from '@/lib/packColor';
import { packLevel, packProgress } from '@/lib/packs';
import { CONTENT_MAX_WIDTH, useViewport } from '@/lib/responsive';
import { F, R, makeStyles, markColor, mix, taskInk, useTheme } from '@/lib/theme';
import { todayKey } from '@/lib/time';
import { useStore } from '@/store';

const TABS = [['packs', 'Gói nếp'], ['feed', 'Bảng tin']] as const;
type Tab = typeof TABS[number][0];

const GUTTER = 20;
const CARD_GAP = 12;
const MIN_CARD_WIDTH = 148;
const openPack = (id: string) => router.push({ pathname: '/pack/[id]', params: { id } });

export default function ExploreScreen() {
  const { tasks } = useStore();
  const insets = useSafeAreaInsets();
  const vp = useViewport(true);
  const { fontScale } = useWindowDimensions();
  const t = useTheme();
  const st = useSt();
  const [selectedTab, setTab] = useState<Tab>('packs');
  const tour = useTour();
  const tourTarget = tour?.run && STEPS[tour.run.index].target[0];
  const tab = tourTarget === 'explore.pack' ? 'packs' : selectedTab;
  const [segmentWidth, setSegmentWidth] = useState(0);
  const segment = useSharedValue(0);
  useEffect(() => {
    segment.set(withTiming(tab === 'feed' ? 1 : 0, { ...TIMING.fast, reduceMotion: ReduceMotion.System }));
  }, [segment, tab]);
  const marker = useAnimatedStyle(() => ({ transform: [{ translateX: segment.value * ((segmentWidth - 8) / 2) }] }));
  const [feedVisited, setFeedVisited] = useState(false);
  const safePad = vp.extraPad(GUTTER);
  const width = Math.min(CONTENT_MAX_WIDTH, vp.width - safePad.paddingLeft - safePad.paddingRight) - 2 * GUTTER;
  const columns = Math.max(1, Math.min(3, Math.floor((width + CARD_GAP) / (MIN_CARD_WIDTH * Math.max(1, fontScale) + CARD_GAP))));
  const today = todayKey();
  const joined = PACKS.filter((p) => tasks.some((x) => x.packId === p.id));

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    Keyboard.dismiss();
    if (next === 'feed') setFeedVisited(true);
    setTab(next);
  };

  return (
    <View style={[st.root, { paddingTop: insets.top }, safePad]}>
      <View style={[st.column, st.switcher]}>
        <View style={st.seg} accessibilityRole="tablist" accessibilityLabel="Nội dung Khám phá"
          onLayout={(event) => setSegmentWidth(event.nativeEvent.layout.width)}>
          {segmentWidth > 8 && <Animated.View pointerEvents="none" style={[st.marker, { width: (segmentWidth - 8) / 2 }, marker]}>
            <Selection color={t.accent} radius={R.control} />
          </Animated.View>}
          {TABS.map(([key, label]) => {
            const selected = key === tab;
            return (
              <Press key={key} tourTarget={key === 'feed' ? 'explore.feed' : undefined} onPress={() => changeTab(key)} style={st.segBtn} accessibilityRole="tab" aria-selected={selected}>
                {selected && segmentWidth <= 8 && <Selection color={t.accent} radius={R.control} />}
                <Txt v="label" color={selected ? t.onAccent : t.text} style={st.segText}>{label}</Txt>
              </Press>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={[st.scroller, tab !== 'packs' && st.hidden]}
        contentContainerStyle={[st.column, st.scroll]}>
        {joined.length > 0 && (
          <View style={st.section}>
            <Txt v="h2" accessibilityRole="header">Đang theo</Txt>
            {joined.map((p) => {
              const pr = packProgress(tasks, p.id, today);
              const level = packLevel(tasks, p, today) + 1;
              const schedule = `Cấp ${level} · Ngày ${pr.day}/${pr.total}`;
              const progress = `Hoàn thành ${pr.pct}%`;
              return (
                <Press key={p.id} tourTarget={p.id === PRACTICE_PACK ? 'explore.pack' : undefined} style={st.joined} onPress={() => openPack(p.id)} accessibilityRole="button"
                  accessibilityLabel={`${p.title}. ${schedule}. ${progress}. Chuỗi ${pr.streak} ngày.`}>
                  <Txt v="title">{p.title}</Txt>
                  <View style={st.meta}>
                    <Txt v="sub">{schedule}</Txt>
                    {pr.streak > 0 && <View style={st.streak}>
                      <Icon name="flame" size={16} color={t.danger} />
                      <Txt v="sub" style={st.wrapText}>{pr.streak} ngày liên tiếp</Txt>
                    </View>}
                  </View>
                  <View style={st.bar}><View style={[st.barFill, { width: `${pr.pct}%`, backgroundColor: markColor(TOPIC_COLOR[p.topic], t.bg) }]} /></View>
                  <Txt v="sub">{progress}</Txt>
                </Press>
              );
            })}
          </View>
        )}

        {TOPICS.map((topic) => {
          const packs = PACKS.filter((p) => p.topic === topic);
          if (!packs.length) return null;
          const count = Math.min(columns, packs.length);
          const cardWidth = Math.floor((width - CARD_GAP * (count - 1)) / count);
          const color = TOPIC_COLOR[topic];
          return (
            <View key={topic} style={st.section}>
              <Txt v="h2" accessibilityRole="header">{topic}</Txt>
              <View style={st.grid}>
                {packs.map((p) => (
                  <Press key={p.id} tourTarget={p.id === PRACTICE_PACK ? 'explore.pack' : undefined}
                    style={[st.card, { width: count === 1 ? '100%' : cardWidth, backgroundColor: mix(color, t.surface, t.dark ? 0.2 : 0.14) }]}
                    onPress={() => openPack(p.id)} accessibilityRole="button" accessibilityLabel={p.title}
                    accessibilityHint={`${p.days} ngày, ${p.items.length} việc. Mở chi tiết gói.`}>
                    <Icon name={p.items[0].icon} size={24} color={taskInk(color, t)} />
                    <Txt v="title" style={st.cardTitle}>{p.title}</Txt>
                    <Txt v="sub" color={t.text}>{p.days} ngày · {p.items.length} việc</Txt>
                  </Press>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>
      {feedVisited && (
        <ScrollView
          style={[st.scroller, tab !== 'feed' && st.hidden]}
          contentContainerStyle={[st.column, st.scroll]}
          automaticallyAdjustKeyboardInsets
          scrollsChildToFocus
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <Feed />
        </ScrollView>
      )}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER },
  switcher: { paddingTop: 8, paddingBottom: 8 },
  scroller: { flex: 1 },
  hidden: { display: 'none' },
  scroll: { paddingTop: 8, paddingBottom: 140, gap: 20 },
  seg: { flexDirection: 'row', backgroundColor: t.surface, borderRadius: R.card, padding: 4 },
  marker: { ...StyleSheet.absoluteFill, left: 4, right: undefined, top: 4, bottom: 4 },
  segBtn: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 8, borderRadius: R.control },
  segText: { textAlign: 'center', fontFamily: F.semibold },
  section: { gap: CARD_GAP },
  joined: { backgroundColor: t.surface, borderRadius: R.card, padding: 16, gap: 8 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 4 },
  wrapText: { flexShrink: 1 },
  bar: { height: 8, borderRadius: R.full, backgroundColor: t.bg, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: R.full },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },
  cardTitle: { flexGrow: 1 },
  card: { borderRadius: R.card, padding: 16, gap: 8 },
}));
