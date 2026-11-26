# Nếp "xây nếp sống" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Nếp into a habit-building app: tags, the Khám phá tab with habit packs and a feed, week/month comparisons, editing repeat series, a mock login and a usage guide, plus the quick feedback fixes.

**Architecture:**
- Pure logic goes in `src/lib/*.ts` and is tested with `tsx --test`. Screens stay thin.
- State stays in the existing reducer in `src/store/index.tsx`. New fields are optional, and `hydrate` migrates old `nep:v1` data.
- Static content (packs, sample posts) is TypeScript data in `src/content/`.

**Tech Stack:** Expo SDK 58, expo-router, React Native, AsyncStorage, TypeScript. New: `tsx` (dev, tests), `react-native-view-shot`, `expo-sharing`.

**Spec:** `docs/superpowers/specs/2026-11-26-nep-xay-nep-song-design.md`

## Global Constraints

- The demo runs in **Expo Go** (SDK 58). Install native modules only with `npx expo install`. If share-as-image fails in Expo Go, fall back to `Share.share({ message })` from react-native.
- No backend and no network calls. Links open with `expo-web-browser` only.
- All UI copy is Vietnamese. Reuse `Txt`, `Press`, `Sheet`, `CheckCircle`, `Icon`, `makeStyles`, `useTheme`, the accent colour and dark mode.
- Never drop data saved under `nep:v1`. Every new field is optional or gets filled in by `hydrate`.
- Default tags, exactly: `Học`, `Tập luyện`, `Công việc`, `Cá nhân`, `Nghỉ ngơi`.
- Order of work: quick fixes → tags → overview → Khám phá → editing repeat series → login → guide.

## Review Focus

1. **Upgrading with old data.** A user whose saved tasks have no `tag`, `until` or `skipDates`, and whose settings have no `tags` or `session`, opens the app without a crash and keeps every task. Pinned in Task 2 by `migrateState`.
2. **Joining a pack when the day is full.** When there is no free slot between wake and sleep, the task is still created, with `start: null` (it goes to "Chưa có giờ"). Pinned in Task 8.
3. **Comparing against an empty previous period.** When last week had 0 minutes, the overview shows "mới" instead of `Infinity%` or `NaN%`. Pinned in Task 6.
4. **Renaming or deleting a tag that tasks use.** Renaming updates those tasks. Deleting moves them to `Cá nhân`. `Cá nhân` itself cannot be deleted. Pinned in Task 4.
5. **"Từ nay về sau" on the series' first day.** Splitting on the start date edits the series in place and leaves no series with `until` before its own `date`. Pinned in Task 11.

---

### Task 1: Test harness and series end (`until`, `skipDates`)

**Files:**
- Modify: `nep/package.json` (devDependency `tsx`, script `"test": "tsx --test src/**/*.test.ts"`)
- Modify: `nep/src/store/types.ts` (`Task.until?: string`, `Task.skipDates?: string[]`, `Task.tag?: string`, `Task.packId?: string`)
- Modify: `nep/src/lib/taskSchedule.ts` (`occursOn`)
- Test: `nep/src/lib/taskSchedule.test.ts`

**Interfaces:**
- Produces: the `Task` fields above. `occursOn(task, date)` returns false when `date > task.until` or when `task.skipDates` includes `date`.

- [ ] **Step 1:** Run `npm i -D tsx` and add the `test` script.
- [ ] **Step 2: Write the failing tests** using `node:test` and `node:assert/strict`:
  - `occursOn stops after until`: a daily task with date `2026-11-01` and until `2026-11-30` occurs on `2026-11-30` and does not occur on `2026-12-01`.
  - `occursOn skips skipDates`: the same task with `skipDates: ['2026-11-10']` does not occur on `2026-11-10` and does occur on `2026-11-11`.
  - `occursOn unchanged without until`: a daily task with no `until` occurs on `2027-05-01`.
- [ ] **Step 3:** Run `npm test`. Expected: the first two tests FAIL.
- [ ] **Step 4:** Add the two guards to `occursOn`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `Nếp: add test runner and series end dates`.

### Task 2: Tags in the store and migrating old data

**Files:**
- Create: `nep/src/lib/migrate.ts`
- Modify: `nep/src/store/types.ts` (`Settings.tags: string[]`, `Settings.session: { email: string; name: string } | null`, `QuickTask.tag?: string`)
- Modify: `nep/src/store/seed.ts` (`DEFAULT_TAGS`, `DEFAULT_SETTINGS.tags`, `session: null`, give the seed tasks and quick tasks tags)
- Modify: `nep/src/store/index.tsx` (`hydrate` calls `migrateState`; export `reducer` for tests)
- Test: `nep/src/lib/migrate.test.ts`

**Interfaces:**
- Produces:
  - `DEFAULT_TAGS = ['Học','Tập luyện','Công việc','Cá nhân','Nghỉ ngơi']`
  - `migrateState(raw: State): State`: fills in `tag` (`Nghỉ ngơi` when `kind` is set, otherwise `Cá nhân`) and `tags`. Sets `session` to `{ email: '', name: 'Khách' }` when `onboarded` is true and `session` is missing, and to `null` otherwise.
  - `export function reducer(state: State, a: Action): State`

- [ ] **Step 1: Write the failing tests:**
  - `migrateState fills tag`: an old task with no tag gets `'Cá nhân'`. A task with `kind: 'wake'` gets `'Nghỉ ngơi'`.
  - `migrateState keeps tasks`: the number of tasks in equals the number out, and `doneDates` stay unchanged.
  - `migrateState logs in onboarded users`: `{ onboarded: true }` with no session gives `session.name === 'Khách'`.
  - `migrateState fresh user`: `{ onboarded: false }` gives `session === null`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `migrateState` and call it inside `hydrate`, after the existing colour remap.
- [ ] **Step 4:** Run `npm test` and `npx tsc --noEmit`. Expected: PASS and no type errors.
- [ ] **Step 5:** Commit: `Nếp: add tags and migrate saved data`.

### Task 3: Quick fixes (Hộp chờ, date button, reminder switch)

**Files:** Modify `nep/src/app/(tabs)/dashboard.tsx`, `nep/src/app/(tabs)/index.tsx:290-310`, `nep/src/app/(tabs)/profile.tsx`.

- [ ] **Step 1: Hộp chờ.**
  - Title: `Hộp chờ · chưa xếp ngày` plus a mono count `{n} việc`.
  - Caption: `Việc chưa gắn ngày. Bấm "Xếp lịch" khi bạn sẵn sàng.`
  - When empty: `Chưa có việc nào đang chờ.` and a `Thêm việc` button that goes to `/task`.
  - "Xếp lịch" opens the task editor focused on date and time.
- [ ] **Step 2: Date button.** Replace the calendar icon button with a `Press` that shows `fmtDate(date)` + ` ▾` and opens the existing calendar sheet. Put it next to `Hôm nay` as one group. Hide `Hôm nay` when `date === today`.
- [ ] **Step 3: Reminder switch.** Centre the switch vertically in its row. Use `trackColor={{ true: accent }}`.
- [ ] **Step 4:** Run `npx expo start` and check in Expo Go, in both light and dark mode. Expected: all three changes visible, no layout jump.
- [ ] **Step 5:** Commit: `Nếp: clearer inbox, date button and reminder switch`.

### Task 4: Choosing and managing tags

**Files:**
- Create: `nep/src/lib/tags.ts`, `nep/src/components/task-editor/TagPicker.tsx`
- Modify: the task form (`nep/src/app/task.tsx`, `nep/src/lib/taskDraft.ts`), `nep/src/app/quick-tasks.tsx`, `nep/src/app/(tabs)/profile.tsx` (a "Quản lý nhãn" row that opens a sheet), the store (actions `renameTag`, `deleteTag`, `addTag`)
- Test: `nep/src/lib/tags.test.ts`

**Interfaces:**
- Produces:
  - `tagCounts(tasks: Task[], tags: string[]): { tag: string; count: number }[]`. Counts tasks, not occurrences, and keeps the order of `tags`.
  - Reducer actions: `{type:'addTag',name}`, `{type:'renameTag',from,to}`, `{type:'deleteTag',name}`.

- [ ] **Step 1: Write the failing tests:**
  - `tagCounts counts per tag`.
  - `renameTag updates tasks`.
  - `deleteTag moves tasks to Cá nhân`.
  - `deleteTag refuses Cá nhân`: state stays unchanged.
  - `addTag ignores duplicates and blanks`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `tagCounts` and the three actions. Add `tag` to `TaskDraft` (default `Cá nhân`, or the quick task's tag).
- [ ] **Step 4:** Build `TagPicker`: one row of chips, the same style as the existing pickers in `FormPickers.tsx`, with a final `+ Nhãn` chip.
- [ ] **Step 5:** Run `npm test` and `npx tsc --noEmit`. Expected: PASS. Then check in Expo Go: create a task with a tag, rename the tag, and see the task follow.
- [ ] **Step 6:** Commit: `Nếp: choose and manage tags`.

### Task 5: Move search, filter by tag, add the Khám phá tab

**Files:**
- Move: `nep/src/app/(tabs)/search.tsx` to `nep/src/app/search.tsx` (a stack screen)
- Create: `nep/src/app/(tabs)/explore.tsx` (placeholder for now)
- Modify: `nep/src/app/(tabs)/_layout.tsx`, `nep/src/components/TabBar.tsx` (tab `explore`, label `Khám phá`, icon `compass` or the closest existing `IconName`), `nep/src/app/_layout.tsx` (register `search`), `nep/src/app/(tabs)/index.tsx` (a magnifier button that pushes `/search`)

**Interfaces:**
- Consumes: `tagCounts` (Task 4).

- [ ] **Step 1:** Move the screen and register the route. Add the magnifier button to the Lịch header group from Task 3.
- [ ] **Step 2:** In search, add a horizontal row of chips `{tag} · {count}`. Tapping one filters the results. Rename the "Sắp tới" section to `7 ngày tới` and limit it to the next 7 days.
- [ ] **Step 3:** Add the `explore` tab with a placeholder heading `Khám phá`.
- [ ] **Step 4:** Run `npx tsc --noEmit`. Then check in Expo Go: 4 tabs, search opens from Lịch, and the chip counts are correct.
- [ ] **Step 5:** Commit: `Nếp: Khám phá tab, search moves to Lịch`.

### Task 6: Comparing periods

**Files:** Create `nep/src/lib/stats.ts`. Test: `nep/src/lib/stats.test.ts`.

**Interfaces:**
- Produces:
  - `type Period = 'week' | 'month'`
  - `periodRange(period: Period, anchor: string): { start: string; end: string }`. Weeks start on Monday (`weekStart`). Months run from the 1st to the last day.
  - `previousRange(period: Period, anchor: string)`
  - `minutesByTag(tasks, range): Record<string, number>`. Sums `duration` for every date in the range where the task `occursOn` that date and its `doneDates` includes the date.
  - `compare(cur: number, prev: number): { delta: number; pct: number | null }`. `pct` is `null` when `prev === 0`.
  - `periodSummary(tasks, period, anchor): { byTag: {tag, cur, prev, pct}[]; doneCount; doneRate; bestDay: string | null; longestStreak: number; insight: string }`

- [ ] **Step 1: Write the failing tests:**
  - `periodRange week starts Monday`: anchor `2026-11-26` (Thursday) gives `2026-11-23`..`2026-11-29`.
  - `periodRange month`: gives `2026-11-01`..`2026-11-30`.
  - `minutesByTag sums done durations`: a daily 30-minute `Học` task done on 3 days gives `{Học: 90}`.
  - `compare prev zero`: `compare(60, 0).pct === null`.
  - `compare growth`: `compare(140, 100).pct === 40`.
  - `insight mentions the biggest change`: Học +40% gives an insight that includes `Học` and `40%`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. The insight copy:
  - Pick the tag with the largest absolute delta. Write `Kỳ này bạn {tag} nhiều hơn {pct}% so với kỳ trước.` or `…ít hơn…`.
  - When `pct` is `null`, write `Bạn bắt đầu {tag} trong kỳ này.`
  - When there is no data, write `Hoàn thành vài việc để xem so sánh.`
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Nếp: week and month comparisons`.

### Task 7: Comparisons on the Tổng quan screen

**Files:** Create `nep/src/components/PeriodCompare.tsx`. Modify `nep/src/app/(tabs)/dashboard.tsx`.

**Interfaces:**
- Consumes: `periodSummary` (Task 6).

- [ ] **Step 1:** Add a `Tuần / Tháng` segment, the same component style as the Ngày/Tuần/Tháng segment in `index.tsx`. Add a card with the insight sentence and one row per tag with `cur` (`fmtDur`) and a badge: `+40%`, `−15%` or `mới`. Add tiles for done count, completion rate, best day and longest streak.
- [ ] **Step 2:** Check in Expo Go with the seed data. Toggle Tuần/Tháng and check that the numbers change. An empty previous period shows `mới`.
- [ ] **Step 3:** Commit: `Nếp: comparisons on the overview`.

### Task 8: Habit pack data, scheduling and progress

**Files:**
- Create: `nep/src/content/packs.ts`, `nep/src/lib/packs.ts`
- Test: `nep/src/lib/packs.test.ts`

**Interfaces:**
- Produces:
  - Type `Pack`:
    ```ts
    { id: string; title: string; topic: 'Ngoại ngữ' | 'Đọc sách' | 'Khoá học' | 'Sức khoẻ';
      days: number; tag: string; blurb: string;
      items: { title: string; icon: IconName; duration: number; weekdays?: number[] }[];
      resources: { title: string; kind: 'Sách' | 'Khoá học' | 'App'; note: string; url?: string }[] }
    ```
  - `PACKS: Pack[]`: 6 to 8 packs in Vietnamese, written for students.
  - `freeSlot(tasks: Task[], date: string, duration: number, wake: number, sleep: number): number | null`. Returns the earliest start, on 15-minute steps, at or after `wake`, whose span `[s, s+duration)` stays inside `sleep` and overlaps no timed task on that date.
  - `planPack(pack: Pack, tasks: Task[], start: string, wake: number, sleep: number): Task[]`. Each item becomes a task with `repeat: 'daily'`, `days: item.weekdays`, `date: start`, `until: addDays(start, pack.days - 1)`, `packId: pack.id`, `tag: pack.tag`, and `start` from `freeSlot` (computed against the tasks already planned).
  - `packProgress(tasks: Task[], packId: string, today: string): { day: number; total: number; pct: number; streak: number }`. A day counts when every pack task scheduled that day is done. Days with no scheduled pack task are skipped and do not break the streak.

- [ ] **Step 1: Write the failing tests:**
  - `freeSlot avoids timed tasks`: wake 420, a task at 420 lasting 60, duration 30 gives 480.
  - `freeSlot full day returns null`.
  - `planPack sets until and packId`.
  - `planPack items do not overlap each other`.
  - `packProgress skips rest days`: a pack scheduled Mon/Wed/Fri, done Mon and Wed, with today Friday not yet done, gives `streak === 2`.
  - `PACKS ids unique`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Write the pack content.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `Nếp: habit pack data and scheduling`.

### Task 9: Khám phá screen (packs)

**Files:**
- Modify: `nep/src/app/(tabs)/explore.tsx`
- Create: `nep/src/app/pack/[id].tsx`
- Store: actions `joinPack {tasks: Task[]}` (adds them) and `leavePack {packId}` (removes the tasks with that `packId`)

**Interfaces:**
- Consumes: `PACKS`, `planPack`, `packProgress` (Task 8).

- [ ] **Step 1: Explore screen.** A "Đang theo" section shows joined packs with a progress bar `Ngày {day}/{total}` and `🔥 {streak}`. Below it, packs are grouped by topic as cards.
- [ ] **Step 2: Pack detail screen.**
  - Show the description, the daily items and the suggested resources (tap opens `WebBrowser.openBrowserAsync(url)` when there is a url).
  - Add a `Bắt đầu gói` button. It shows a preview of the times from `planPack`; each time can be changed with the existing time picker. On confirm, dispatch `joinPack`.
  - When joined, the button becomes `Rời gói`. It asks for confirmation first, then dispatches `leavePack`.
- [ ] **Step 2b: Change the time for the whole pack.** On a joined pack, each item has an `Đổi giờ` row that dispatches `update` with the new `start` for every task with that `packId` and the same title. This covers the spec 5.4 bulk edit.
- [ ] **Step 3:** Check in Expo Go. Join a pack: the tasks show on Lịch at free times. Mark today's tasks done: progress and streak go up. Leave the pack: the tasks disappear.
- [ ] **Step 4:** Commit: `Nếp: browse and join habit packs`.

### Task 10: Feed and share cards

**Files:**
- Create: `nep/src/content/posts.ts`, `nep/src/components/ShareCard.tsx`, `nep/src/lib/share.ts`
- Modify: `explore.tsx` (a `Gói nếp | Bảng tin` segment), `dashboard.tsx` (a `Chia sẻ tổng kết` button), `pack/[id].tsx` (a share button once the pack is complete)
- Store: `Settings.posts?: Post[]`, action `post {post}`

**Interfaces:**
- Produces:
  - `type Post = { id: string; author: string; avatar?: string; at: string; text: string; card?: { title: string; lines: string[] } }`
  - `SAMPLE_POSTS: Post[]`: 8 to 10 posts.
  - `shareCard(ref: RefObject<View>, fallbackText: string): Promise<void>`. Calls `captureRef` and then `Sharing.shareAsync`. On any error, calls `Share.share({ message: fallbackText })`.

- [ ] **Step 1:** Run `npx expo install react-native-view-shot expo-sharing`.
- [ ] **Step 2:** Build `ShareCard`: the accent background, the Nếp name, a title and 3 to 4 lines from `periodSummary` or `packProgress`.
- [ ] **Step 3:** Build the feed. Show the user's posts (newest first) followed by `SAMPLE_POSTS`. A share sheet has two buttons: `Chia sẻ ra ngoài` (`shareCard`) and `Đăng lên Bảng tin` (dispatch `post`).
- [ ] **Step 4:** Check in Expo Go on a real phone. The share sheet opens with the image. A post shows at the top of Bảng tin.
- [ ] **Step 5:** Commit: `Nếp: feed and share cards`.

### Task 11: Editing a repeat series

**Files:**
- Create: `nep/src/lib/series.ts`
- Modify: the store (actions `editOccurrence`, `editFuture`), `nep/src/app/task.tsx` (when saving an edit to a daily task, ask `Chỉ hôm nay` / `Từ nay về sau`)
- Test: `nep/src/lib/series.test.ts`

**Interfaces:**
- Produces:
  - `editOccurrence(task: Task, date: string, patch: Partial<Task>): [Task, Task]`. The first is the original with `date` added to `skipDates`. The second is a new one-off task (`repeat: 'none'`, `date`, `doneDates` filtered to that date, new `id`, the patch applied).
  - `editFuture(task: Task, date: string, patch: Partial<Task>): Task[]`. When `date === task.date`, returns `[{...task, ...patch}]`. Otherwise it returns two tasks:
    - the old series with `until: addDays(date, -1)` and `doneDates` before `date`;
    - a new series (new `id`, `date`, the original `until`, `doneDates` from `date` on, the patch applied).

- [ ] **Step 1: Write the failing tests:**
  - `editOccurrence skips the day in the series`.
  - `editOccurrence moves that day's completion`.
  - `editFuture splits doneDates`.
  - `editFuture on first day edits in place`: one task comes back, and none has `until < date`.
  - `editFuture keeps packId`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Wire the reducer actions and the choice sheet in the editor.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Then check in Expo Go: edit tomorrow's time with "Từ nay về sau". Earlier days are unchanged and later days move.
- [ ] **Step 5:** Commit: `Nếp: edit one day or the rest of a series`.

### Task 12: Mock login and logout

**Files:**
- Create: `nep/src/app/login.tsx`
- Modify: `nep/src/app/(tabs)/_layout.tsx` (redirect to `/login` when `!settings.session`, before the onboarding redirect), `nep/src/app/_layout.tsx` (register `login`), `nep/src/app/(tabs)/profile.tsx` (show `session.name` and `session.email`, and a `Đăng xuất` button)
- Store: actions `login {email, name}` and `logout` (sets `session: null` and keeps tasks)

- [ ] **Step 1: Login screen.**
  - Fields: Email and Mật khẩu.
  - `Đăng nhập` is enabled when the email matches `/^\S+@\S+\.\S+$/` and the password is not empty. The name comes from the part of the email before `@`.
  - `Dùng thử không cần tài khoản` logs in as `{ email: '', name: 'Khách' }`.
  - No password is stored anywhere.
- [ ] **Step 2:** Logout asks for confirmation, then dispatches `logout` and goes to `/login`.
- [ ] **Step 3:** Check in Expo Go:
  - Fresh install: login, then onboarding.
  - Logout, then login again: the tasks are still there.
  - An upgraded user (data with `onboarded: true`) goes straight into the app.
- [ ] **Step 4:** Commit: `Nếp: mock login and logout`.

### Task 13: Usage guide

**Files:**
- Create: `nep/src/app/guide.tsx`
- Modify: `nep/src/app/onboarding.tsx` (after it finishes, `router.replace('/guide')`), `nep/src/app/(tabs)/profile.tsx` (a `Hướng dẫn sử dụng` row that pushes `/guide`), `nep/src/app/_layout.tsx` (register `guide`)

- [ ] **Step 1:** Build 4 swipeable pages (a horizontal paging `ScrollView`, an icon and 2 lines of copy each): Lịch, Hộp chờ, Gói nếp, Tổng quan. Add dots, `Bỏ qua` and `Bắt đầu`. Finishing replaces the route with `/(tabs)` when opened from onboarding, and goes back when opened from Hồ sơ.
- [ ] **Step 2:** Check in Expo Go from both entry points.
- [ ] **Step 3:** Commit: `Nếp: usage guide`.

### Final check

- [ ] Run `npm test`, `npx tsc --noEmit` and `npm run lint`. Expected: all clean.
- [ ] Walk the demo path in Expo Go: login → onboarding → guide → join a pack → mark tasks done → overview comparison → share → logout.
