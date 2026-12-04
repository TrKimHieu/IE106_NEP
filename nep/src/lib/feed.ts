import { PACKS, type Pack } from '../content/packs';
import { SAMPLE_POSTS } from '../content/posts';
import type { Comment, Post, Settings } from '../store/types';

export type FeedPost = Post & { liked: boolean; likeCount: number; allComments: Comment[]; pack: Pack | null };

/** The user's posts first, then the samples, each merged with the user's likes and comments. */
export function feedPosts(settings: Settings): FeedPost[] {
  const state = settings.postState ?? {};
  return [...(settings.posts ?? []), ...SAMPLE_POSTS].map((p) => {
    const mine = state[p.id] ?? {};
    const liked = !!mine.liked;
    return {
      ...p,
      liked,
      likeCount: (p.likes ?? 0) + (liked ? 1 : 0),
      allComments: [...(p.comments ?? []), ...(mine.comments ?? [])],
      pack: PACKS.find((k) => k.id === p.packId) ?? null,
    };
  });
}
