export type ConfirmRequest = { title: string; msg: string; onOk: () => void; okLabel: string };

let show: ((request: ConfirmRequest) => void) | null = null;

/** The one <ConfirmDialog /> at the root registers itself here. */
export function onConfirmRequest(fn: (request: ConfirmRequest) => void) {
  show = fn;
  return () => { if (show === fn) show = null; };
}

/** Ask before a destructive action, in the app's own dialog on every platform. */
export function confirm(title: string, msg: string, onOk: () => void, okLabel = 'Đồng ý') {
  show?.({ title, msg, onOk, okLabel });
}
