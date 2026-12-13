import { memo, useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { F, R, makeStyles, onAccent, textFill } from '@/lib/theme';
import { fmtTime } from '@/lib/time';

const ITEM = 44;
const STEP = 5;
const COUNT = (24 * 60) / STEP;
const clamp = (i: number) => Math.max(0, Math.min(COUNT - 1, i));
// Row labels never change, so format the 288 of them once instead of on every scroll frame.
const LABELS = Array.from({ length: COUNT }, (_, i) => fmtTime(i * STEP));

/** One row. Memoised so scrolling re-renders only the three rows whose shade changes. */
const Row = memo(function Row({ i, half, label, dim, onTap }: { i: number; half: number; label: string; dim: number; onTap: (i: number) => void }) {
  const st = useSt();
  return (
    <Pressable onPress={() => onTap(i)} accessibilityLabel={label} style={[st.item, { top: (half + i) * ITEM }]}>
      <Text style={[st.text, dim === 0 && { opacity: 0 }]}>{label}</Text>
    </Pressable>
  );
});

/**
 * Snapping time picker (5-minute steps) on a native ScrollView.
 *
 * The scroll view owns the gesture, so a vertical drag never turns into a page
 * scroll and no ancestor needs to be frozen while the wheel is held; snapping,
 * momentum and deceleration stay on the UI thread instead of being driven by a
 * JS Animation frame by frame. `onChange` fires when the wheel comes to rest,
 * not on every row: reporting each row re-rendered the whole task form mid-drag
 * and made the wheel stutter.
 *
 * The highlighted pill shows `label(value)`, e.g. "09:00 - 10:30".
 * `rows` is the number of visible rows (odd, 3-5). Short screens pass 3 so the
 * wheel still fits above the keyboard and inside a landscape sheet.
 */
export function TimeWheel({
  value,
  onChange,
  color,
  label = fmtTime,
  rows = 5,
}: {
  value: number;
  onChange: (min: number) => void;
  color: string;
  label?: (min: number) => string;
  rows?: number;
}) {
  const st = useSt();
  const visible = Math.max(3, Math.min(5, rows % 2 === 0 ? rows + 1 : rows));
  const half = Math.floor(visible / 2);
  // Follows the system setting; only the snap-to-row animation honours it. The
  // drag itself must keep working with reduced motion on.
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(() => clamp(Math.round(value / STEP)));
  const indexRef = useRef(index);
  // Last value handed to the parent, so its echo doesn't drag the wheel back.
  const sentRef = useRef<number | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const mounted = useRef(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const goTo = useCallback(
    (i: number, animated: boolean) => {
      const to = clamp(i);
      indexRef.current = to;
      setIndex(to);
      scroll.current?.scrollTo({ y: to * ITEM, animated: animated && !reduce });
    },
    [reduce],
  );

  // The parent can move the value (e.g. "Đặt về giờ hiện tại"); follow it without echoing back.
  useEffect(() => {
    if (value === sentRef.current) return;
    const i = clamp(Math.round(value / STEP));
    if (i !== indexRef.current) {
      sentRef.current = value;
      goTo(i, false);
    }
  }, [value, goTo]);

  const commit = useCallback((i: number) => {
    const min = clamp(i) * STEP;
    sentRef.current = min;
    onChangeRef.current(min);
  }, []);

  // A slow release can end without momentum, and momentum-end is not guaranteed
  // on both platforms; a trailing commit makes the parent always settle on the
  // row the wheel actually stopped at.
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (idle.current) clearTimeout(idle.current);
    },
    [],
  );

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const i = clamp(Math.round(e.nativeEvent.contentOffset.y / ITEM));
      if (i !== indexRef.current) {
        indexRef.current = i;
        setIndex(i);
      }
      if (idle.current) clearTimeout(idle.current);
      idle.current = setTimeout(() => commit(indexRef.current), 140);
    },
    [commit],
  );

  // iOS: `contentOffset` places the wheel before the first frame. Android ignores
  // that prop, so the first layout scrolls to the same offset by hand.
  const [initialOffset] = useState(() => ({ x: 0, y: clamp(Math.round(value / STEP)) * ITEM }));
  const onContentSizeChange = () => {
    if (mounted.current) return;
    mounted.current = true;
    scroll.current?.scrollTo({ y: indexRef.current * ITEM, animated: false });
  };

  const onTap = useCallback(
    (i: number) => {
      goTo(i, true);
      commit(i);
    },
    [goTo, commit],
  );

  const nudge = (delta: number) => {
    const to = clamp(indexRef.current + delta);
    goTo(to, true);
    commit(to);
  };

  // Only the rows around the highlight exist; the content box keeps the full
  // height so snapping and momentum stay native.
  const from = Math.max(0, index - half - 10);
  const to = Math.min(COUNT - 1, index + half + 10);
  const rowEls: ReactElement[] = [];
  for (let i = from; i <= to; i++) {
    rowEls.push(<Row key={i} i={i} half={half} label={LABELS[i]} dim={Math.min(2, Math.abs(i - index))} onTap={onTap} />);
  }

  return (
    <View
      style={[st.root, { height: ITEM * visible }]}
      accessible
      accessibilityLabel="Chọn giờ"
      accessibilityRole="adjustable"
      accessibilityValue={{ text: label(index * STEP) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
      <ScrollView
        ref={scroll}
        style={st.scroller}
        contentContainerStyle={{ height: COUNT * ITEM + 2 * half * ITEM }}
        contentOffset={initialOffset}
        onContentSizeChange={onContentSizeChange}
        onScroll={onScroll}
        onScrollEndDrag={() => commit(indexRef.current)}
        onMomentumScrollEnd={() => commit(indexRef.current)}
        scrollEventThrottle={16}
        snapToInterval={ITEM}
        decelerationRate="fast"
        nestedScrollEnabled
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {rowEls}
      </ScrollView>
      <View pointerEvents="none" style={[st.pill, { top: half * ITEM - 6, backgroundColor: textFill(color) }]}>
        <Text style={[st.pillText, { color: onAccent(textFill(color)) }]}>{label(index * STEP)}</Text>
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { overflow: 'hidden' },
  scroller: { flex: 1 },
  item: { position: 'absolute', left: 0, right: 0, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: F.mono, fontSize: 21, color: t.sub, fontVariant: ['tabular-nums'] },
  pill: {
    position: 'absolute',
    left: '18%',
    right: '18%',
    height: ITEM + 12,
    borderRadius: R.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: F.monoBold, fontSize: 22, fontVariant: ['tabular-nums'] },
}));
