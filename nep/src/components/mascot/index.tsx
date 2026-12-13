import { GRAIN, HUSK_LEAVES, INK } from './blob/art';
import { BlobFace } from './blob/BlobFace';

/**
 * Hạt Nếp: the app's own mascot, a warm-white rice grain held by two young-rice leaves.
 *
 * The face comes from Blob Studio (25 expressions × 40 states), authored against this
 * grain's silhouette and rendered natively by BlobFace. The A2 leaves are ours and sit in
 * front, welded to the grain so they turn with the head. The artwork and the motion both live
 * beside this file (blob/art.ts, blob/motion.ts), so the logo and the animate preview draw
 * from them too.
 */
export type MascotState =
  | 'sleeping'
  | 'idle'
  | 'bored'
  | 'working'
  | 'thinking'
  | 'progress'
  | 'uploading'
  | 'celebrate'
  | 'proud'
  | 'happy'
  | 'alerting'
  | 'sad'
  | 'confused'
  | 'listening'
  | 'excited';

export function Mascot({ state, size = 96 }: { state: MascotState; size?: number }) {
  return <BlobFace state={state} size={size} ink={INK} grain={GRAIN} husk={HUSK_LEAVES} />;
}

/** Disc behind the mascot: near-black, so the warm-white grain stands out on any accent. */
export const MASCOT_BG = '#181A20';
