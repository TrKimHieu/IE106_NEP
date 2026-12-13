import { PACKS, type Pack } from '../content/packs';
import { SAMPLE_POSTS } from '../content/posts';
import type { Comment, Post, Settings } from '../store/types';

export type FeedPost = Post & { own: boolean; liked: boolean; likeCount: number; allComments: Comment[]; pack: Pack | null };

/** The user's posts first, then the samples, each merged with the user's likes and comments. */
export function feedPosts(settings: Settings): FeedPost[] {
  const state = settings.postState ?? {};
  const ownPosts = settings.posts ?? [];
  return [...ownPosts, ...SAMPLE_POSTS].map((p, index) => {
    const own = index < ownPosts.length;
    const mine = state[p.id] ?? {};
    const liked = !!mine.liked;
    return {
      ...p,
      own,
      liked,
      likeCount: (p.likes ?? 0) + (liked ? 1 : 0),
      allComments: [...(p.comments ?? []), ...(mine.comments ?? [])],
      pack: PACKS.find((k) => k.id === p.packId) ?? null,
    };
  });
}
