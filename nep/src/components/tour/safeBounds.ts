type Frame = { x: number; y: number; width: number; height: number };
type Insets = { top: number; right: number; bottom: number; left: number };

export function safeTourBounds(base: Frame, frame: Frame, insets: Insets, width: number, height: number, scale: number, viewportTop = 0) {
  const gutter = 16;
  const top = Math.max(frame.y + insets.top, viewportTop);
  const right = frame.width > 0 ? (frame.x + frame.width - insets.right - base.x) / scale : width - insets.right;
  const bottom = frame.height > 0 ? (frame.y + frame.height - insets.bottom - base.y) / scale : height - insets.bottom;
  return {
    left: Math.ceil(Math.max(0, (frame.x + insets.left - base.x) / scale)) + gutter,
    top: Math.ceil(Math.max(0, (top - base.y) / scale)) + gutter,
    right: Math.floor(Math.min(width, right)) - gutter,
    bottom: Math.floor(Math.min(height, bottom)) - gutter,
  };
}
