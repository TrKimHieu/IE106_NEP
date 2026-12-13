import { Animated, PanResponder } from 'react-native';

export type BubbleSide = 'left' | 'right';

export function createBubbleDrag(
  pos: Animated.ValueXY, minX: number, maxX: number, minY: number, maxY: number, onPress: () => void,
  onDock: (side: BubbleSide, y: number) => void,
) {
  let pointerStart = { x: 0, y: 0 };
  let suppressPressUntil = 0;
  const pan = PanResponder.create({
    onStartShouldSetPanResponderCapture: ({ nativeEvent }) => {
      pointerStart = { x: nativeEvent.pageX, y: nativeEvent.pageY };
      suppressPressUntil = 0;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) >= 6 || Math.abs(g.dy) >= 6,
    // Keep the gesture from parents (the timeline's day swipe) once it starts here.
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: ({ nativeEvent }) => {
      suppressPressUntil = Infinity;
      pos.stopAnimation();
      pos.extractOffset();
      pos.setValue({ x: nativeEvent.pageX - pointerStart.x, y: nativeEvent.pageY - pointerStart.y });
    },
    onPanResponderMove: ({ nativeEvent }) => {
      pos.setValue({ x: nativeEvent.pageX - pointerStart.x, y: nativeEvent.pageY - pointerStart.y });
    },
    onPanResponderRelease: () => {
      // A browser click can follow the drag's pointer-up.
      suppressPressUntil = Date.now() + 150;
      pos.flattenOffset();
      settleBubble(pos, minX, maxX, minY, maxY, undefined, onDock);
    },
    // Interrupted (call, system gesture): settle back on screen instead of staying mid-drag.
    onPanResponderTerminate: () => {
      suppressPressUntil = Date.now() + 150;
      pos.flattenOffset();
      settleBubble(pos, minX, maxX, minY, maxY, undefined, onDock);
    },
  });
  return {
    handlers: pan.panHandlers,
    canPress: () => Date.now() >= suppressPressUntil,
    press: () => { if (Date.now() >= suppressPressUntil) onPress(); },
  };
}

/** Dock horizontally and preserve the drop height within the safe area. */
export function settleBubble(
  pos: Animated.ValueXY, minX: number, maxX: number, minY: number, maxY: number,
  preferredSide?: BubbleSide, onDock?: (side: BubbleSide, y: number) => void,
) {
  pos.stopAnimation(({ x, y }) => {
    const side = preferredSide ?? (x <= (minX + maxX) / 2 ? 'left' : 'right');
    const target = { x: side === 'left' ? minX : maxX, y: Math.min(maxY, Math.max(minY, y)) };
    onDock?.(side, target.y);
    if (x !== target.x || y !== target.y) {
      Animated.spring(pos, { toValue: target, useNativeDriver: false, friction: 7 }).start();
    }
  });
}
