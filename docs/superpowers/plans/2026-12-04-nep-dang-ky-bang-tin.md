# Nếp — Đăng ký, Quên mật khẩu, chia sẻ/thêm gói, Bảng tin — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add mock sign-up and password reset screens, plus a Bảng tin with likes, comments, image or pack attachments, and adding a pack from a post.

**Architecture:**
- Pure helpers in `src/lib` carry the logic and its tests: form checks and the post-merge logic.
- The reducer gets two new actions. Screens are thin.
- Sample posts stay in code. The user's likes and comments on them live in `settings.postState`.

**Tech Stack:** Expo SDK 58, expo-router, React Native, reducer store (`nep:v1`), expo-image-picker (already installed), `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-04-nep-dang-ky-bang-tin-design.md`

## Global Constraints
- **Mock only:** any email signs in. Sign-up only sets `session`. Password reset changes nothing.
- **Icons:** vector `<Icon>` only. No emoji or symbols as icons (user rule).
- **Reuse:** the existing UI kit (`Txt`, `Press`, `Button`, `Sheet`, `makeStyles`, `useTheme`). Light and dark mode must both work.
- **Old data:** posts without the new fields must render and must not crash.
- **Dependencies:** none new. Must run on Expo Go.
- **Commits:** no co-author lines.

## Review Focus
- **Old saved post without `likes`/`comments`/`image`/`packId`:** renders with 0 likes and no comments. → Task 2 test `old post renders defaults`.
- **Liking a sample post twice:** returns to the original count and is not liked. → Task 2 test `like toggles on sample post`.
- **Empty or whitespace comment:** ignored, nothing is added. → Task 2 test `blank comment ignored`.
- **Post whose `packId` is not in `PACKS`:** no pack card, no crash. → Task 2 test `unknown pack id dropped`.
- **Email with spaces around it:** trimmed and accepted by sign-up and reset. → Task 1 test `email trimmed`.

---

### Task 1: Form checks

**Files:**
- Create: `nep/src/lib/authForm.ts`
- Test: `nep/src/lib/authForm.test.ts`

**Interfaces:**
- Produces:
  - `isEmail(s: string): boolean`
  - `PASSWORD_MIN = 6`
  - `signupErrors(f: { name: string; email: string; password: string; confirm: string }): Partial<Record<'name'|'email'|'password'|'confirm', string>>`
  - `resetErrors(f: { password: string; confirm: string }): Partial<Record<'password'|'confirm', string>>`
  - `isCode(s: string): boolean`, which accepts exactly 6 digits
  - `DEMO_CODE = '123456'`

- [ ] **Step 1: Write the failing tests.**
  - Valid form: `signupErrors({name:'An',email:'a@b.co',password:'123456',confirm:'123456'})` returns `{}`.
  - Each field reports its own message:
    - name `'Nhập tên của bạn'`
    - email `'Email chưa đúng'`
    - password `'Mật khẩu từ 6 ký tự'`
    - confirm `'Mật khẩu nhập lại chưa khớp'`
  - `email trimmed`: `isEmail('  a@b.co ')` returns true.
  - `isCode('123456')` returns true. `isCode('12345')` and `isCode('12a456')` return false.
  - `resetErrors` uses the same password and confirm messages.
- [ ] **Step 2:** Run `npx tsx --test src/lib/authForm.test.ts`. Expected: FAIL, the module cannot be found.
- [ ] **Step 3:** Implement. Reuse the regex `/^\S+@\S+\.\S+$/` already in `login.tsx`, and make `login.tsx` import `isEmail` from here.
- [ ] **Step 4:** Run the tests again. Expected: PASS.
- [ ] **Step 5:** Commit: `Nếp: kiểm tra form đăng ký và đặt lại mật khẩu`.

### Task 2: Post data and reducer

**Files:**
- Modify: `nep/src/store/types.ts` (`Post`, `Settings`)
- Modify: `nep/src/store/index.tsx` (actions)
- Modify: `nep/src/content/posts.ts` (seed counts)
- Create: `nep/src/lib/feed.ts`
- Test: `nep/src/lib/feed.test.ts`

**Interfaces:**
- Consumes: `PACKS` from `src/content/packs.ts`.
- Produces:
  - `Comment = { id: string; author: string; text: string }`
  - New `Post` fields: `image?: string`, `packId?: string`, `likes?: number`, `comments?: Comment[]`
  - `Settings.postState?: Record<string, { liked?: boolean; comments?: Comment[] }>`
  - Action `{ type: 'likePost'; id: string }`, which flips `postState[id].liked`
  - Action `{ type: 'commentPost'; id: string; comment: Comment }`, which appends to `postState[id].comments` and ignores text that is blank after trim
  - `feedPosts(settings: Settings): FeedPost[]`, which returns the user's posts first, then `SAMPLE_POSTS`
  - `FeedPost = Post & { liked: boolean; likeCount: number; allComments: Comment[]; pack: Pack | null }`, where `likeCount = (likes ?? 0) + (liked ? 1 : 0)`, `allComments` is `[...(post.comments ?? []), ...(postState comments)]`, and `pack` is looked up from `packId`, `null` if unknown

- [ ] **Step 1: Write the failing tests.** Use `reducer` from the store and `feedPosts`:
  - `like toggles on sample post`: after 2 `likePost` on `'s1'`, `likeCount` equals the seed value and `liked` is false. After 1, it is seed+1 and `liked` is true.
  - `blank comment ignored`: `commentPost` with text `'   '` leaves `allComments` unchanged.
  - A real comment is appended last.
  - `old post renders defaults`: a post `{id,author,at,text}` gives `likeCount === 0`, `allComments` equal to `[]`, and `pack === null`.
  - `unknown pack id dropped`: `packId: 'nope'` gives `pack === null`.
  - Valid `packId: PACKS[0].id` gives that pack.
- [ ] **Step 2:** Run `npx tsx --test src/lib/feed.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the types, the two reducer cases and `feedPosts`. Give `s1`–`s8` seed values of `likes` between 3 and 40, and 0–2 `comments` each. At least `s4` gets `packId` for the "Lập trình căn bản" pack, and one more post gets a pack.
- [ ] **Step 4:** Run the tests and the full suite with `npx tsx --test src/**/*.test.ts`. Expected: all PASS.
- [ ] **Step 5:** Commit: `Nếp: dữ liệu thích, bình luận, ảnh, gói cho bài đăng`.

### Task 3: Bảng tin UI and the post composer

**Files:**
- Modify: `nep/src/components/Feed.tsx`
- Create: `nep/src/components/PostComposer.tsx`
- Modify: `nep/src/components/Icon.tsx` (add `heart` if missing; `comment: ['bubble.left', 'chat_bubble_outline']`; `share: ['square.and.arrow.up', 'share']`; use `photo` and `leaf` from the existing set)

**Interfaces:**
- Consumes: `feedPosts`, the `likePost`/`commentPost`/`post` actions, `PACKS`.
- Produces: `PostComposer({ visible, initialPackId, onClose }: { visible: boolean; initialPackId?: string; onClose: () => void })`, which dispatches `post` with `{ id: uid(), author: session name, at: 'Vừa xong', text, image?, packId? }`.

- [ ] **Step 1:** Write `PostComposer` as a `Sheet`:
  - multiline input with the placeholder `Bạn đang nghĩ gì…`
  - "Ảnh" button using `ImagePicker.launchImageLibraryAsync` with `{ mediaTypes: ['images'], quality: 0.5, base64: true }`, storing a `data:` URI the same way the avatar in `profile.tsx` does
  - "Gói" button that opens the list of `PACKS` to pick one
  - chips showing the attachment, with a remove ×
  - "Đăng", disabled until there is text, an image or a pack
- [ ] **Step 2:** Update `Feed`:
  - At the top, a `Bạn đang nghĩ gì…` row that opens the composer.
  - Each post shows: image (16:9, `contentFit="cover"`, `expo-image`), the existing card, and the pack card (title, `{days} ngày · {items.length} việc`) with a button that reads `Thêm gói này`, or `Đang theo` if the pack is active.
  - The button navigates with `router.push({ pathname: '/pack/[id]', params: { id } })`.
  - An action row with the heart and count (filled with accent when liked), the comment icon and count, and the share icon (`Share.share({ message: text })`).
  - Tapping the comment icon expands the comment list plus an input with a send button.
  - "Active pack" means `tasks.some(t => t.packId === id)`.
- [ ] **Step 3:** Verify: `npx tsc --noEmit` and `npx eslint src` are clean. In the web preview (390×844, light and dark), post with text and a pack, like and unlike, add a comment, then tap `Thêm gói này` and confirm it opens the pack screen.
- [ ] **Step 4:** Commit: `Nếp: Bảng tin thích, bình luận, đăng bài kèm ảnh/gói`.

### Task 4: Sharing a pack

**Files:**
- Modify: `nep/src/app/pack/[id].tsx`

**Interfaces:**
- Consumes: `PostComposer` with `initialPackId`.

- [ ] **Step 1:** In the pack hero, add a `Chia sẻ gói` button, always visible, that opens `PostComposer` with `initialPackId={pack.id}`. Keep `Chia sẻ tiến độ` for joined packs as it is.
- [ ] **Step 2:** Verify in the web preview: post from a pack, then see it in Bảng tin with the pack card. `tsc` and lint are clean.
- [ ] **Step 3:** Commit: `Nếp: chia sẻ gói lên Bảng tin`.

### Task 5: Sign-up and password reset screens

**Files:**
- Create: `nep/src/app/register.tsx`, `nep/src/app/forgot.tsx`
- Modify: `nep/src/app/login.tsx` (links and email prefill), `nep/src/app/_layout.tsx` (`Stack.Screen` for `register` and `forgot`, `animation: 'fade'`)

**Interfaces:**
- Consumes: `signupErrors`, `resetErrors`, `isEmail`, `isCode`, `DEMO_CODE`, and the `login` action.

- [ ] **Step 1: `register.tsx`.**
  - Fields: Tên, Email, Mật khẩu, Nhập lại mật khẩu.
  - Each error shows under its own field after the first submit.
  - The `Tạo tài khoản` button dispatches `login` with `{ email: email.trim(), name: name.trim() }`, then calls `router.replace(settings.onboarded ? '/' : '/onboarding')`.
  - At the bottom, the link `Đã có tài khoản? Đăng nhập`.
- [ ] **Step 2: `forgot.tsx`.** Local `step: 'email' | 'code' | 'reset'`.
  - **email:** an email input and a `Gửi mã` button.
  - **code:** the text `Đã gửi mã tới {email}`, a 6-digit input (`keyboardType="number-pad"`, `maxLength={6}`), the hint `Mã demo: 123456`, a `Gửi lại mã` link that shows the toast `Đã gửi lại mã`, and a `Tiếp tục` button enabled only when `isCode`.
  - **reset:** new password and confirm, with `resetErrors`. The `Đổi mật khẩu` button shows the toast `Đã đổi mật khẩu`, then calls `router.replace({ pathname: '/login', params: { email } })`.
  - A back arrow returns to the previous step, or to login from step 1.
- [ ] **Step 3: `login.tsx`.**
  - Read `useLocalSearchParams<{ email?: string }>()` to prefill the email.
  - Add the links `Quên mật khẩu?` (right under the password field) and `Chưa có tài khoản? Đăng ký` (above "Dùng thử").
- [ ] **Step 4:** Verify in the web preview: login → register → onboarding. Login → forgot through all 3 steps → back to login with the email filled in. The error messages show. `tsc` and lint are clean.
- [ ] **Step 5:** Commit: `Nếp: màn Đăng ký và Quên mật khẩu (giả lập)`.
