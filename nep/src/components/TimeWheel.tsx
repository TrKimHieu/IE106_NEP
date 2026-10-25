import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, Text, View } from 'react-native';

import { F, R, makeStyles, onAccent } from '@/lib/theme';
import { fmtTime } from '@/lib/time';

const ITEM = 44;
const VISIBLE = 5;
const STEP = 5;
const COUNT = (24 * 60) / STEP;
const HALF = Math.floor(VISIBLE / 2);
const clamp = (i: number) => Math.max(0, Math.min(COUNT - 1, i));

/**
 * Snapping time picker (5-minute steps), driven by a JS pan gesture instead of
 * a native ScrollView: Android rounds scroll snapping to whole pixels, which
 * made rows drift away from the highlight. Positions here are pure dp.
 * The highlighted pill shows `label(value)`, e.g. "09:00 - 10:30".
 */
export function TimeWheel({
  value,
  onChange,
  color,
  label = fmtTime,
}: {
  value: number;
  onChange: (min: number) => void;
  color: string;
  label?: (min: number) => string;
}) {
  const st = useSt();
  const [index, setIndex] = useState(clamp(Math.round(value / STEP)));
  const [pos] = useState(() => new Animated.Value(index)); // fractional row index
  const current = useRef(index);
  const start = useRef(0);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Follow the animated position so the label and fades update while dragging.
  useEffect(() => {
    const id = pos.addListener(({ value: v }) => {
      const i = clamp(Math.round(v));
      if (i !== current.current) {
        current.current = i;
        setIndex(i);
        onChangeRef.current(i * STEP);
      }
    });
    return () => pos.removeListener(id);
  }, [pos]);

  // External value changes (e.g. the parent resets the time).
  useEffect(() => {
    const i = clamp(Math.round(value / STEP));
    if (i !== current.current) {
      current.current = i;
      setIndex(i);
      pos.setValue(i);
    }
  }, [value, pos]);

  // The refs below are only read inside gesture callbacks, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => {
    const settle = (target: number) =>
      Animated.timing(pos, { toValue: clamp(target), duration: 220, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: false }).start();
    return {
      settle,
      responder: PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          pos.stopAnimation((v) => {
            start.current = v;
          });
        },
        onPanResponderMove: (_, g) => {
          pos.setValue(Math.max(-0.4, Math.min(COUNT - 0.6, start.current - g.dy / ITEM)));
        },
        onPanResponderRelease: (_, g) => {
          // vy is px/ms; project ~250 ms of momentum, then snap to a row.
          settle(Math.round(start.current - (g.dy + g.vy * 250) / ITEM));
        },
        onPanResponderTerminate: () => settle(current.current),
      }),
    };
  });

  const rows = [];
  for (let i = Math.max(0, index - HALF - 2); i <= Math.min(COUNT - 1, index + HALF + 2); i++) {
    const d = Math.abs(i - index);
    rows.push(
      <Pressable
        key={i}
        onPress={() => pan.settle(i)}
        accessibilityLabel={fmtTime(i * STEP)}
        style={[st.item, { top: i * ITEM }]}>
        <Text style={[st.text, { opacity: d === 0 ? 0 : d === 1 ? 0.55 : 0.25 }]}>{fmtTime(i * STEP)}</Text>
      </Pressable>,
    );
  }

  return (
    <View
      style={st.root}
      {...pan.responder.panHandlers}
      accessibilityRole="adjustable"
      accessibilityValue={{ text: label(index * STEP) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => pan.settle(current.current + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
      <Animated.View style={[st.track, { transform: [{ translateY: Animated.multiply(pos, -ITEM) }] }]}>{rows}</Animated.View>
      <View pointerEvents="none" style={[st.pill, { backgroundColor: color }]}>
        <Text style={[st.pillText, { color: onAccent(color) }]}>{label(index * STEP)}</Text>
      </View>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { height: ITEM * VISIBLE, overflow: 'hidden' },
  track: { position: 'absolute', left: 0, right: 0, top: HALF * ITEM },
  item: { position: 'absolute', left: 0, right: 0, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: F.mono, fontSize: 21, color: t.sub, fontVariant: ['tabular-nums'] },
  pill: {
    position: 'absolute',
    top: HALF * ITEM - 6,
    left: '18%',
    right: '18%',
    height: ITEM + 12,
    borderRadius: R.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontFamily: F.monoBold, fontSize: 22, fontVariant: ['tabular-nums'] },
}));
