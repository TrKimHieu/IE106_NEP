let tuck: (() => void) | null = null;

/** The Nếp AI bubble listens here while it is on screen. */
export function onTuckBubble(fn: () => void) {
  tuck = fn;
  return () => { if (tuck === fn) tuck = null; };
}

/** `onScroll` of the tab screens' lists: the bubble steps aside while content moves under it. */
export function tuckBubble() {
  tuck?.();
}
