# Structured: Lịch & công việc — reference captures

This archive contains captures of Structured for design reference. See [the Nếp product guide](../docs/gioi-thieu-app.md) for the current app.

Source: Android 15 emulator (Pixel 7, 1080x2400), app `io.unorderly.structured` v3.9.6, free tier, date 2026-10-20.
Each folder: `screen.png` (screenshot), `ui.xml` (raw uiautomator), `nodes.json` (text/icon/bounds). Regenerate with `tools/capture.ps1`.

## Onboarding
- `onboarding-01-welcome` — "Structured is a Day Planner", Get Started
- `onboarding-02` — "A Timeline Of Your Day" sample (Good Morning, Yoga, Coffee, Get Ready, Bike to office)
- `onboarding-04` / `-05` — wake-up / sleep time wheel pickers
- `onboarding-06` — notifications prompt (Skip For Now / Allow Notifications)
- `paywall-pro` — Structured Pro (Monthly / Yearly + free trial / Lifetime). Reference only.

## Main tabs (bottom bar: Inbox · Timeline · AI · Settings)
- `home-timeline` — header month, week strip with task-type dots, vertical timeline, FAB
- `timeline-with-new-task`, `timeline-task-completed` — scheduled + completed (strikethrough, filled check) states
- `timeline-layout-simplified` / `-minimal` — layout variants (Simplified drops week dots; Minimal also drops the time column)
- `sheet-whats-new` — promo bottom sheet
- `tab-inbox` (empty), `inbox-with-task` (badge count on tab, "+" to schedule)
- `tab-ai` — Pro upsell + prompt chips
- `tab-settings`, `tab-settings-2` — Pro card, Sync, General, Integrations, Support, About

## Task flows
- `add-task-sheet` → `add-task-step1` → `add-task-step2` (+ `-step2b-scrolled`): What? → When / How long / What color / How often
- `edit-task` — same form tinted with the task color, "Update Task"
- `task-detail`, `task-detail-subtasks`, `inbox-task-detail` — bottom sheet (Delete / Duplicate / Complete / Edit Task); notes + checklist variant
- `more-icon-picker` (searchable, categorised, Pro-locked icons), `more-when`, `more-duration`, `more-color` (hex input)
- `inbox-new-task`, `inbox-new-task-step2` (adds subtasks + notes), `inbox-schedule` ("Add Task")
- `calendar-month` — stock Material date picker (no custom clone needed)

## Settings
- `settings-customization`, `settings-layout-full|simplified|minimal` — app color palette + layout chooser

## Not captured
Pro-only screens (recurrence config, Google Calendar import, AI chat results, Energy Monitor), Structured Cloud sign-in, notification settings, Help.
