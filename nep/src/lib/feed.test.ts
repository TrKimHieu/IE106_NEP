/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PACKS } from '../content/packs';
import { SAMPLE_POSTS } from '../content/posts';
import { DEFAULT_SETTINGS, seedState } from '../store/seed';
import { reducer } from '../store';
import type { Post } from '../store/types';
import { feedPosts } from './feed';

const base = () => seedState({ ...DEFAULT_SETTINGS, posts: [] });
const find = (s: ReturnType<typeof base>, id: string) => feedPosts(s.settings).find((p) => p.id === id)!;
const seedLikes = SAMPLE_POSTS.find((p) => p.id === 's1')!.likes ?? 0;

test('like toggles on sample post', () => {
  let s = reducer(base(), { type: 'likePost', id: 's1' });
  assert.deepEqual([find(s, 's1').liked, find(s, 's1').likeCount], [true, seedLikes + 1]);
  s = reducer(s, { type: 'likePost', id: 's1' });
  assert.deepEqual([find(s, 's1').liked, find(s, 's1').likeCount], [false, seedLikes]);
});

test('blank comment ignored, real comment appended last', () => {
  const before = find(base(), 's2').allComments.length;
  let s = reducer(base(), { type: 'commentPost', id: 's2', comment: { id: 'c1', author: 'Tôi', text: '   ' } });
  assert.equal(find(s, 's2').allComments.length, before);
  s = reducer(s, { type: 'commentPost', id: 's2', comment: { id: 'c2', author: 'Tôi', text: 'Hay quá' } });
  assert.equal(find(s, 's2').allComments.at(-1)!.text, 'Hay quá');
});

test('old post renders defaults', () => {
  const old: Post = { id: 'u1', author: 'Tôi', at: 'Vừa xong', text: 'cũ' };
  const p = feedPosts({ ...DEFAULT_SETTINGS, posts: [old] })[0];
  assert.deepEqual([p.id, p.likeCount, p.allComments, p.pack, p.liked], ['u1', 0, [], null, false]);
});

test('unknown pack id dropped, known pack resolved', () => {
  const posts: Post[] = [
    { id: 'a', author: 'x', at: '', text: '', packId: 'nope' },
    { id: 'b', author: 'x', at: '', text: '', packId: PACKS[0].id },
  ];
  const [a, b] = feedPosts({ ...DEFAULT_SETTINGS, posts });
  assert.equal(a.pack, null);
  assert.equal(b.pack?.id, PACKS[0].id);
});

test('own posts come before samples', () => {
  const posts: Post[] = [{ id: 'mine', author: 'x', at: '', text: 't' }];
  assert.equal(feedPosts({ ...DEFAULT_SETTINGS, posts })[0].id, 'mine');
  assert.equal(feedPosts({ ...DEFAULT_SETTINGS, posts }).length, SAMPLE_POSTS.length + 1);
});
