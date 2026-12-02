# Nếp vòng gỗ, huy hiệu, Wrapped — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-11-26-nep-gamification-design.md` · Executed natively (user chose Native for this branch).

**Global constraints:** Expo Go SDK 58, no new dependencies (`react-native-svg` already present), Vietnamese copy, reuse `Txt`/`Press`/`Sheet`/`ShareSheet`/theme. Tests via `cd nep && npm test`.

**Review focus:** brand-new user with no history (rings all thin, no badges, Wrapped says so instead of zeros/NaN); a week with 0 minutes in the normalising set; badge toast must fire once, not on every render or relaunch.

### Task A: Vòng gỗ
- Create `nep/src/lib/rings.ts`: `weekRings(tasks: Task[], today: string): { rings: { start: string; minutes: number; width: number; opacity: number }[]; daysDone: number; wilted: boolean; caption: string }` — rings[0] = current week, 6 total; width 2–10 normalised by max minutes (all 2 if max is 0); `daysDone` = days this week with ≥1 completion; `wilted` = no completion yesterday or today.
- Test `rings.test.ts`: 6 rings; empty history → all width 2, no NaN; busier week thicker; wilted true/false; daysDone count.
- Create `nep/src/components/WoodRings.tsx` (SVG) and a card on Tổng quan under the hero; tap opens the existing streak sheet.

### Task B: Huy hiệu
- Create `nep/src/lib/badges.ts`: `BADGES: { id; title; note; icon: IconName; check(tasks, today): { done: boolean; have: number; goal: number } }[]` (~10 per spec) and `unlocked(tasks, today): string[]`.
- Test `badges.test.ts`: each threshold flips at the right count; night owl/early bird by `start`; pack badges via `packId`/`packProgress`.
- `Settings.seenBadges?: string[]`; dashboard effect toasts each id in `unlocked − seenBadges` once and stores it. On the very first run, seed `seenBadges` silently with what is already unlocked (no toast flood).
- Profile: badge grid (colour when done, faded + `have/goal` otherwise); tap an unlocked badge → `ShareSheet`.

### Task C: Nếp Wrapped
- Create `nep/src/lib/wrapped.ts`: `wrappedData(tasks, today): { hasData: boolean; monthLabel; totalMinutes; topTag: { tag; minutes; pct: number | null } | null; bestDay: string | null; longestStreak; badgesThisMonth: string[] }` from `periodSummary('month')` and badges.
- Test `wrapped.test.ts`: no history → `hasData` false; topTag picks max minutes; pct null when previous month empty.
- Create `nep/src/app/wrapped.tsx`, 5 paging pages like `/guide`, accent background; last page has a share button (`ShareSheet`). Button "Xem Nếp Wrapped tháng này" on Tổng quan.

Each task: tests RED → GREEN, `npx tsc --noEmit`, lint, web check, commit.
