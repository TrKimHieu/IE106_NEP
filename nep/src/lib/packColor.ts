import type { PackTopic } from '../content/packs';
import { PALETTE } from './palette';

/** One colour per topic so a pack's tasks are recognisable on the timeline. */
export const TOPIC_COLOR: Record<PackTopic, string> = {
  'Ngoại ngữ': PALETTE[3],
  'Đọc sách': PALETTE[6],
  'Khóa học': PALETTE[4],
  'Sức khỏe': PALETTE[2],
};
