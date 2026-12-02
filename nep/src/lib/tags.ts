import type { Task } from '../store/types';

/** Tasks per tag (a repeating task counts once), in the order of `tags`. */
export function tagCounts(tasks: Task[], tags: string[]): { tag: string; count: number }[] {
  return tags.map((tag) => ({ tag, count: tasks.filter((t) => t.tag === tag && !t.kind).length }));
}

/** The tag nothing can delete: deleted tags fall back to it. */
export const FALLBACK_TAG = 'Cá nhân';
