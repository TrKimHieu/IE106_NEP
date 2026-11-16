const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createTaskDraft, validateTaskDraft, parseClock, parseDuration, suggestedStart } = require('../src/lib/taskDraft.ts');
const { endLabel, moveStartMinute, durationSummary } = require('../src/lib/time.ts');

test('title-only task belongs to today without an implicit start or duration', () => {
  const draft = createTaskDraft(undefined, '#abcdef');
  const result = validateTaskDraft({ ...draft, title: '  Gọi mẹ  ' });
  assert.equal(result.error, undefined);
  assert.equal(result.value.title, 'Gọi mẹ');
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  assert.equal(result.value.date, today);
  assert.equal(result.value.start, null);
  assert.equal(result.value.duration, 0);
});

test('editing preserves existing duration, repeat anchor and subtask notes', () => {
  const old = { title: 'Học', icon: 'at', color: '#abcdef', date: '2020-01-01', start: 487,
    duration: 735, repeat: 'daily', days: [0, 2], notes: 'Tài liệu',
    subtasks: [{ id: 'a', title: 'Đọc', done: true, notes: 'Trang 5' }] };
  const result = validateTaskDraft(createTaskDraft(old, '#ffffff'));
  assert.deepEqual(result.value, old);
  result.value.subtasks[0].title = 'Khác';
  assert.equal(old.subtasks[0].title, 'Đọc');
});

test('saving includes subtask text without Enter, ignores empty rows, preserves ids', () => {
  const draft = { ...createTaskDraft(undefined, '#fff'), title: 'Học', subtasks: [
    { id: 'a', title: '  Đọc  ', done: false, notes: 'Trang 7' },
    { id: 'b', title: ' ', done: false, notes: '' },
  ] };
  const result = validateTaskDraft(draft);
  assert.deepEqual(result.value.subtasks, [{ id: 'a', title: 'Đọc', done: false, notes: 'Trang 7' }]);
  assert.equal(validateTaskDraft({ ...draft, subtasks: result.value.subtasks }).value.subtasks.length, 1);
});

test('notes without a subtask title block save with the row index', () => {
  const result = validateTaskDraft({ ...createTaskDraft(undefined, '#fff'), title: 'Việc',
    subtasks: [{ id: 'a', title: ' ', done: false, notes: 'Không được mất' }] });
  assert.equal(result.value, undefined);
  assert.equal(result.subtaskIndex, 0);
  assert.ok(result.error);
});

test('clock accepts exact minutes and rejects partial/overflow input', () => {
  assert.equal(parseClock('08:07'), 487);
  assert.equal(parseClock('21:15'), 1275);
  assert.equal(parseClock('00:00'), 0);
  assert.equal(parseClock('23:59'), 1439);
  for (const value of ['25:90', '24:00', '08:7', '08:', '', '-1:05']) assert.equal(parseClock(value), null);
});

test('duration is a replacement amount and custom values validate precisely', () => {
  assert.equal(parseDuration('0', '5'), 5);
  assert.equal(parseDuration('1', '7'), 67);
  assert.equal(parseDuration('12', '0'), 720);
  for (const pair of [['0', '0'], ['12', '1'], ['1', '60'], ['-1', '5'], ['1.5', '0'], ['', '']]) {
    assert.equal(parseDuration(...pair), null);
  }
});

test('near-midnight suggestion stays on selected date and end label marks next day', () => {
  assert.equal(suggestedStart('2026-11-15', '2026-11-15', 1439), 1439);
  assert.equal(suggestedStart('2026-11-16', '2026-11-15', 1439), 540);
  assert.equal(suggestedStart('2026-11-15', '2026-11-15', 487), 490);
  assert.equal(endLabel(1430, 30), '00:20 ngày hôm sau');
  assert.equal(endLabel(540, 30), '09:30');
});

test('dated tasks allow an unset start and still reject invalid selected times', () => {
  const draft = { ...createTaskDraft(undefined, '#fff'), title: 'Gọi mẹ', date: '2026-11-15', start: 1140 };
  assert.equal(validateTaskDraft(draft).value.duration, 0);
  assert.equal(validateTaskDraft({ ...draft, start: null }).value.date, '2026-11-15');
  assert.equal(validateTaskDraft({ ...draft, start: null }).value.start, null);
  assert.equal(validateTaskDraft({ ...draft, start: 1440 }).value, undefined);
  assert.equal(validateTaskDraft({ ...draft, title: ' ' }).value, undefined);
});

test('dragging late tasks preserves start, crosses midnight without backward jumps, keeps odd minutes', () => {
  assert.equal(moveStartMinute(1430, 0), 1430);
  assert.equal(moveStartMinute(1439, 0), 1439);
  assert.equal(moveStartMinute(487, 5), 492);
  assert.equal(moveStartMinute(1439, 10), 1439);
  assert.equal(moveStartMinute(0, -10), 0);
});

test('duration summaries omit an unknown total and identify partial estimates', () => {
  assert.equal(durationSummary([{ duration: 0 }, { duration: 0 }]), '');
  assert.equal(durationSummary([]), '');
  assert.equal(durationSummary([{ duration: 0 }, { duration: 30 }]), '30p đã ước lượng');
  assert.equal(durationSummary([{ duration: 15 }, { duration: 30 }]), '45p đã lên lịch');
  assert.equal(durationSummary([{ duration: 30, start: null }]), '30p đã ước lượng');
});
