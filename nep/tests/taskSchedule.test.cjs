const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dayTasks, tasksOn, unscheduledOn, countedOn, occursOn } = require('../src/lib/taskSchedule.ts');
const task = (id, patch={}) => ({ id, title:id, date:'2026-11-15', start:null, duration:0,
  repeat:'none', doneDates:[], subtasks:[], notes:'', color:'#c5f03c', icon:'at', ...patch });

test('day backlog includes dated untimed tasks, excludes other days and legacy Inbox', () => {
  const items=[task('today'),task('tomorrow',{date:'2026-11-16'}),task('inbox',{date:null}),task('at9',{start:540})];
  assert.deepEqual(unscheduledOn(items,'2026-11-15').map(t=>t.id),['today']);
  assert.deepEqual(tasksOn(items,'2026-11-15').map(t=>t.id),['at9']);
  assert.deepEqual(dayTasks(items,'2026-11-15').map(t=>t.id),['at9','today']);
});

test('untimed tasks count toward day progress and completion, excluding anchors', () => {
  const items=[task('todo'),task('done',{doneDates:['2026-11-15']}),task('wake',{kind:'wake',start:420})];
  const counted=countedOn(items,'2026-11-15');
  assert.equal(counted.length,2);
  assert.equal(counted.filter(t=>t.doneDates.includes('2026-11-15')).length,1);
});

test('choosing and clearing a start moves the task between lists without losing date or notes', () => {
  const original=task('a',{notes:'Giữ lại',subtasks:[{id:'s',title:'Đọc',done:false,notes:'Trang7'}]});
  const scheduled={...original,start:487};
  assert.equal(tasksOn([scheduled],'2026-11-15')[0].start,487);
  assert.equal(unscheduledOn([scheduled],'2026-11-15').length,0);
  const cleared={...scheduled,start:null};
  assert.deepEqual(unscheduledOn([cleared],'2026-11-15')[0],original);
});

test('repeating untimed tasks respect selected weekdays and never appear before their anchor date', () => {
  const recurring=task('repeat',{date:'2026-11-16',repeat:'daily',days:[0,2]});
  assert.equal(occursOn(recurring,'2026-11-15'),false);
  assert.equal(unscheduledOn([recurring],'2026-11-16').length,1);
  assert.equal(unscheduledOn([recurring],'2026-11-17').length,0);
  assert.equal(unscheduledOn([recurring],'2026-11-18').length,1);
});
