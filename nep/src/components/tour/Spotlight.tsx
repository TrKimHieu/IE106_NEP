import { useEffect, useId, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, View, type ViewInstance, useWindowDimensions } from 'react-native';
import { usePathname } from 'expo-router';
import Animated, { FadeIn, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Mask, Rect as SvgRect } from 'react-native-svg';

import { Mascot } from '@/components/mascot';
import { Button, Txt } from '@/components/ui';
import { useTheme } from '@/lib/theme';
import { safeTourBounds } from './safeBounds';
import { useTour } from './session';
import { STEPS } from './steps';

type Rect = { x: number; y: number; width: number; height: number };
const CUTOUT_RADIUS = 14;
const REVEAL = FadeIn.duration(160).reduceMotion(ReduceMotion.System);

function measure(view: ViewInstance | undefined) {
  return new Promise<Rect | null>((resolve) => {
    if (!view) { resolve(null); return; }
    view.measureInWindow((x, y, width, height) => resolve(width > 0 && height > 0 ? { x, y, width, height } : null));
  });
}

// These rectangles only shield background touches. The SVG supplies the visual mask.
function touchShield(width: number, height: number, holes: Rect[]) {
  const edges = [...new Set([0, height, ...holes.flatMap((r) => [r.y, r.y + r.height])])].sort((a, b) => a - b);
  return edges.slice(0, -1).flatMap((y, index) => {
    const bottom = edges[index + 1];
    const row = holes.filter((r) => r.y <= y && y < r.y + r.height).sort((a, b) => a.x - b.x);
    let x = 0;
    const pieces: Rect[] = [];
    for (const r of row) {
      if (r.x > x) pieces.push({ x, y, width: r.x - x, height: bottom - y });
      x = Math.max(x, r.x + r.width);
    }
    if (x < width) pieces.push({ x, y, width: width - x, height: bottom - y });
    return pieces;
  });
}

export function Spotlight({ surface, onSkip }: { surface: 'tabs' | '/task' | '/search' | '/pack/[id]' | 'detail' | 'calendarPicker'; onSkip?: () => void }) {
  const tour = useTour();
  const path = usePathname();
  const step = tour?.run ? STEPS[tour.run.index] : undefined;
  if (!tour?.run || !step || (step.screen === '/pack/[id]' ? !path.startsWith('/pack/') : path !== step.screen)) return null;
  const modal = step.target[0] === 'search.closeDetail' ? 'detail' : step.target[0] === 'calendar.pickDate' ? 'calendarPicker' : null;
  const tabs = !['/task', '/search', '/pack/[id]'].includes(step.screen);
  if (surface !== (modal ?? (tabs ? 'tabs' : step.screen))) return null;
  return <ActiveSpotlight index={tour.run.index} onSkip={onSkip} />;
}

function FlyingMascot({ x, y, size }: { x: number; y: number; size: number }) {
  const left = useSharedValue(x);
  const top = useSharedValue(y);
  useEffect(() => {
    left.value = withTiming(x, { duration: 340, reduceMotion: ReduceMotion.System });
    top.value = withTiming(y, { duration: 340, reduceMotion: ReduceMotion.System });
  }, [left, top, x, y]);
  const flight = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }, { translateY: top.value }] }));
  return <Animated.View pointerEvents="none" accessible={false} style={[st.mascot, flight]}><Mascot state="happy" size={size} /></Animated.View>;
}

function ActiveSpotlight({ index, onSkip }: { index: number; onSkip?: () => void }) {
  const tour = useTour()!;
  const t = useTheme();
  const step = STEPS[index];
  const maskId = `tour-cutouts-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const root = useRef<ViewInstance>(null);
  const window = useWindowDimensions();
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const [keyboardY, setKeyboardY] = useState(() => Keyboard.metrics?.()?.screenY ?? Infinity);
  const [geometry, setGeometry] = useState({
    index: -1, width: 0, height: 0, holes: [] as Rect[],
    left: 0, top: 0, right: 0, bottom: 0,
  });
  const [cardHeight, setCardHeight] = useState(150);
  const [waitingIndex, setWaitingIndex] = useState(-1);
  const [retry, setRetry] = useState(0);
  const getTarget = tour.getTarget;

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (event) => setKeyboardY(event.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardY(Infinity));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    let live = true;
    let measuring = false;
    const refresh = async () => {
      if (measuring) return;
      measuring = true;
      const base = await measure(root.current ?? undefined);
      if (!base || !live) { measuring = false; return; }
      const element = Platform.OS === 'web' ? root.current as unknown as HTMLElement : null;
      const scale = element?.clientWidth ? base.width / element.clientWidth : 1;
      const viewport = Platform.OS === 'web' ? globalThis.visualViewport : undefined;
      const screenBottom = viewport ? viewport.offsetTop + viewport.height : Infinity;
      const height = Math.max(0, Math.floor(Math.min(base.height, keyboardY - base.y, screenBottom - base.y) / scale));
      const width = Math.floor(base.width / scale);
      const rects = await Promise.all(step.target.map((id) => measure(getTarget(id))));
      measuring = false;
      if (!live) return;
      const holes = rects.flatMap((r) => {
        if (!r) return [];
        const x = Math.max(0, Math.round((r.x - base.x) / scale) - 5);
        const y = Math.max(0, Math.round((r.y - base.y) / scale) - 5);
        const right = Math.min(width, Math.round((r.x - base.x + r.width) / scale) + 5);
        const bottom = Math.min(height, Math.round((r.y - base.y + r.height) / scale) + 5);
        return right - x > 12 && bottom - y > 12 ? [{ x, y, width: right - x, height: bottom - y }] : [];
      });
      const next = {
        index, width, height, holes,
        ...safeTourBounds(base, frame, insets, width, height, scale, viewport?.offsetTop),
      };
      setGeometry((old) => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    void refresh();
    const timer = setInterval(refresh, 100);
    const timeout = setTimeout(() => setWaitingIndex(index), 850);
    return () => { live = false; clearInterval(timer); clearTimeout(timeout); };
  }, [getTarget, index, step, keyboardY, window.width, window.height, retry, frame, insets]);

  const { width, height, left, top: safeY, right, bottom: safeEnd } = geometry;
  const pending = geometry.index !== index;
  const holes = geometry.index === index ? geometry.holes : [];
  const edges = [...geometry.holes].sort((a, b) => a.y - b.y);
  const safeWidth = Math.max(0, right - left);
  const safeHeight = Math.max(0, safeEnd - safeY);
  const sideCandidates = edges.length ? [
    { left, width: Math.min(...edges.map((r) => r.x)) - left - 8 },
    { left: Math.max(...edges.map((r) => r.x + r.width)) + 8, width: right - Math.max(...edges.map((r) => r.x + r.width)) - 8 },
  ] : [];
  const gaps: { top: number; size: number }[] = [];
  let bottom = safeY;
  for (const r of edges) {
    if (r.y > bottom) gaps.push({ top: bottom, size: Math.min(safeEnd, r.y - 8) - bottom });
    bottom = Math.max(bottom, r.y + r.height + 8);
  }
  gaps.push({ top: bottom, size: Math.max(0, safeEnd - bottom) });
  const side = sideCandidates.sort((a, b) => b.width - a.width)[0];
  const vertical = gaps.sort((a, b) => b.size - a.size)[0];
  const useSide = vertical.size < 150 && side?.width >= 270;
  const best = useSide ? { top: safeY, size: safeHeight } : vertical;
  const mascotSize = best.size < 116 ? 36 : 55;
  const cardWidth = Math.min(310, Math.max(0, (useSide ? side.width : safeWidth) - mascotSize - 10));
  const maxHeight = Math.min(safeHeight, Math.max(72, best.size));
  const bubbleHeight = Math.min(maxHeight, cardHeight);
  const top = Math.max(safeY, Math.min(best.top + Math.min(8, Math.max(0, best.size - bubbleHeight)), safeEnd - bubbleHeight));
  const groupWidth = cardWidth + mascotSize + 10;
  const groupLeft = useSide ? side.left : left + (safeWidth - groupWidth) / 2;
  const focalX = edges[0] ? edges[0].x + edges[0].width / 2 : 0;
  const mascotRight = focalX > width / 2;
  const bubbleLeft = groupLeft + (mascotRight ? 0 : mascotSize + 10);
  const mascotLeft = mascotRight ? bubbleLeft + cardWidth + 10 : groupLeft;
  const mascotOffset = edges[0]?.y >= top + bubbleHeight ? Math.max(6, bubbleHeight - mascotSize - 6) : 6;
  const missing = waitingIndex === index && (step.target[0] === 'search.input' ? holes.length === 0 : holes.length < step.target.length);
  const interactive = step.target[0] === 'search.input' ? holes.length > 0 : holes.length === step.target.length;

  return (
    <View ref={root} collapsable={false} pointerEvents="box-none" style={st.root}>
      {width > 0 && height > 0 && <Svg pointerEvents="none" accessible={false} width={width} height={height} style={st.mask}>
        <Defs>
          <Mask id={maskId} x={0} y={0} width={width} height={height} maskUnits="userSpaceOnUse">
            <SvgRect width={width} height={height} fill="white" />
            {geometry.holes.map((region, i) => {
              const radius = Math.min(CUTOUT_RADIUS, region.width / 2, region.height / 2);
              return <SvgRect key={i} {...region} rx={radius} ry={radius} fill="black" />;
            })}
          </Mask>
        </Defs>
        <SvgRect width={width} height={height} fill="rgba(6,12,21,0.74)" mask={`url(#${maskId})`} />
      </Svg>}
      {interactive && touchShield(width, height, holes).map((r, i) => (
        <View key={i} accessible={false} onStartShouldSetResponder={() => true}
          style={[st.shield, { left: r.x, top: r.y, width: r.width, height: r.height }]} />
      ))}
      {safeHeight > 0 && <FlyingMascot x={mascotLeft} y={Math.min(top + mascotOffset, safeEnd - mascotSize)} size={mascotSize} />}
      {safeHeight > 0 && !pending && <Animated.View key={index} entering={REVEAL} pointerEvents="auto" onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)}
        style={[st.bubble, { width: cardWidth, left: bubbleLeft, top, maxHeight, backgroundColor: t.surface }]}>
        <View pointerEvents="none" style={[st.tail, mascotRight ? { right: -5 } : { left: -5 }, { top: mascotOffset + mascotSize / 2 - 6, backgroundColor: t.surface }]} />
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} keyboardShouldPersistTaps="handled">
          <Txt v="label" accessibilityLiveRegion="polite" accessibilityLabel={`${step.title}. ${step.text}`}>{step.title}</Txt>
          <Txt v="sub">{missing ? 'Vùng hướng dẫn chưa hiển thị. Bạn có thể cuộn để tìm hoặc thử lại.' : step.text}</Txt>
        </ScrollView>
        <View style={st.actions}>
          <Button variant="ghost" tourControl label="Bỏ qua" onPress={() => { onSkip?.(); tour.finish(); }} />
          {missing
            ? <Button variant="surface" tourControl label="Thử lại" onPress={() => { setWaitingIndex(-1); setRetry((n) => n + 1); }} />
            : 'read' in step && holes.length > 0 && <Button tourControl label={index === STEPS.length - 1 ? 'Hoàn tất' : 'Tiếp'} onPress={() => tour.next(index)} />}
        </View>
      </Animated.View>}
    </View>
  );
}

const st = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 50, elevation: 50 },
  mask: { position: 'absolute', top: 0, left: 0 },
  shield: { position: 'absolute' },
  mascot: { position: 'absolute' },
  bubble: { position: 'absolute', borderRadius: 18, padding: 10 },
  tail: { position: 'absolute', width: 13, height: 13, transform: [{ rotate: '45deg' }] },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, flexShrink: 0 },
});
