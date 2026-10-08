// App state: every trip, the profile and settings are persisted on the device; UI state is not.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AVATARS, BUDGET_PER_PERSON, PLACES, seedTrips } from '@/data/seed';
import type { Expense, Pace, PlaceCat, Role, Sim, Stop, Trip } from '@/data/types';
import type { Debt } from '@/features/budget/settle';
import { generatePlan } from '@/features/itinerary/smart';
import { money } from '@/lib/format';

export interface Toast { id: number; msg: string; undo: boolean }
export interface NewTrip { dest: string; name: string; start: string; days: number; size: number; interests: PlaceCat[]; pace: Pace; budgetPerPerson: number; cover: string; code: string }

interface Data {
  trips: Record<string, Trip>;
  current: string;
  profile: { name: string; avatar: number };
  onboarded: boolean;
  settings: { remind: boolean; sim: Sim };
}

interface State extends Data {
  day: number; view: 'list' | 'map'; flash: string | null; toast: Toast | null;
  undo: { tripId: string; trip: Trip } | null;

  openTrip: (id: string, day?: number) => void;
  setDay: (day: number) => void;
  setView: (view: 'list' | 'map') => void;
  focusStop: (day: number, place: string) => void;
  clearFlash: () => void;

  setPlan: (day: number, plan: Stop[], msg: string, flash?: string, log?: string) => void;
  removeStop: (day: number, place: string) => void;
  setSnooze: (day: number, on: boolean) => void;
  checkin: (day: number, place: string) => void;
  toggleFav: (place: string) => void;

  addExpense: (e: Omit<Expense, 'id'>) => void;
  settle: (d: Debt) => void;

  toggleTask: (id: number) => void;
  addTask: (name: string, who: string) => void;
  addPack: (name: string, who: string | null) => void;
  togglePack: (id: number) => void;

  createPoll: (title: string, options: string[], deadline: string) => void;
  vote: (pollId: number, member: string, place: string) => void;
  closePoll: (pollId: number, winner: string) => void;

  setRole: (member: string, role: Role) => void;
  saveGroup: (name: string, memberIds: string[], oldName?: string) => void;
  removeGroup: (name: string) => void;
  actAs: (member: string) => void;
  joinTrip: (code: string, name: string, avatar: number) => string | null;
  createTrip: (t: NewTrip) => string;
  deleteTrip: (id: string) => void;
  readActivity: () => void;
  suggestToLeader: (text: string) => void;

  setProfile: (name: string, avatar: number) => void;
  finishOnboarding: (name: string) => void;
  setRemind: (on: boolean) => void;
  setSim: (sim: Sim) => void;

  showToast: (msg: string, undo?: boolean) => void;
  hideToast: () => void;
  undoLast: () => void;
  reset: () => void;
}

const nextId = () => Date.now() + Math.floor(Math.random() * 1000);
export const newCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const seed = (): Data => ({
  trips: seedTrips(), current: 'dalat-1212',
  profile: { name: 'Minh Anh', avatar: 47 }, onboarded: false,
  settings: { remind: true, sim: null },
});

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** Change the current trip immutably; optionally keep an undo snapshot, log an activity and show a toast. */
      const edit = (fn: (t: Trip) => void, o: { undo?: boolean; toast?: string; log?: [icon: string, text: string]; tripId?: string } = {}) => {
        const id = o.tripId ?? get().current;
        const before = get().trips[id];
        const t = structuredClone(before);
        fn(t);
        if (o.log) t.activity.unshift({ id: nextId(), icon: o.log[0], text: o.log[1], at: Date.now(), read: false });
        set(s => ({ trips: { ...s.trips, [id]: t }, ...(o.undo ? { undo: { tripId: id, trip: before } } : {}) }));
        if (o.toast) get().showToast(o.toast, !!o.undo);
      };
      const meName = () => { const t = get().trips[get().current]; return t.members.find(m => m.id === t.me)?.name ?? 'Bạn'; };

      return {
        ...seed(),
        day: 1, view: 'list', flash: null, toast: null, undo: null,

        openTrip: (id, day = 1) => set({ current: id, day, view: 'list', flash: null }),
        setDay: day => set({ day }),
        setView: view => set({ view }),
        focusStop: (day, place) => set({ day, view: 'list', flash: place }),
        clearFlash: () => set({ flash: null }),

        setPlan: (day, plan, msg, flash, log) => {
          edit(t => { t.plans[day] = plan; }, { undo: true, toast: msg, log: log ? ['cal', log] : undefined });
          set({ day, view: 'list', flash: flash ?? null });
        },
        removeStop: (day, place) => edit(t => { t.plans[day] = t.plans[day].filter(x => x.p !== place); },
          { undo: true, toast: `Đã xoá ${PLACES[place].name} khỏi Ngày ${day}`, log: ['cal', `${meName()} đã xoá ${PLACES[place].name} khỏi Ngày ${day}`] }),
        setSnooze: (day, on) => edit(t => { t.snooze[day] = on; }),
        checkin: (day, place) => edit(t => { t.checkins[`${day}:${place}`] = true; }, { toast: `Đã tới ${PLACES[place].name}` }),
        toggleFav: place => {
          const on = !get().trips[get().current].fav[place];
          edit(t => { t.fav[place] = on; }, {
            toast: on ? 'Đã lưu vào "Muốn đi" của nhóm' : 'Đã bỏ khỏi "Muốn đi"',
            log: on ? ['heart', `${meName()} đã lưu ${PLACES[place].name} vào "Muốn đi"`] : undefined,
          });
        },

        addExpense: e => {
          const id = nextId();
          edit(t => { t.expenses.push({ ...e, id }); }, { undo: true, toast: `Đã ghi ${money(e.amt)}`, log: ['wallet', `${meName()} đã ghi khoản chi ${e.name} · ${money(e.amt)}`] });
          set({ flash: `e${id}` });
        },
        settle: d => {
          const t0 = get().trips[get().current];
          const n = (id: string) => (id === t0.me ? 'Bạn' : t0.members.find(m => m.id === id)?.name ?? '');
          edit(t => { t.expenses.push({ id: nextId(), name: 'Thanh toán', cat: 'settle', amt: d.amt, payer: d.from, split: [d.to] }); },
            { undo: true, toast: `Đã ghi nhận ${n(d.from)} trả ${money(d.amt)}`, log: ['check', `${n(d.from)} đã trả ${n(d.to)} ${money(d.amt)}`] });
        },

        toggleTask: id => {
          const task = get().trips[get().current].tasks.find(x => x.id === id)!;
          edit(t => { const x = t.tasks.find(y => y.id === id)!; x.done = !x.done; }, {
            undo: true, toast: task.done ? 'Đã bỏ đánh dấu' : 'Đã xong · cả nhóm được thông báo',
            log: task.done ? undefined : ['check', `${meName()} đã xong: ${task.name}`],
          });
        },
        addTask: (name, who) => {
          const id = nextId();
          const t0 = get().trips[get().current];
          edit(t => { t.tasks.push({ id, name, who, due: '—', done: false }); },
            { log: ['users', `${meName()} đã giao "${name}" cho ${who === t0.me ? 'chính mình' : t0.members.find(m => m.id === who)?.name}`] });
          set({ flash: `t${id}` });
        },
        addPack: (name, who) => edit(t => { t.packing.push({ id: nextId(), name, who, done: false }); }, { toast: `Đã thêm "${name}"` }),
        togglePack: id => edit(t => { const x = t.packing.find(y => y.id === id)!; x.done = !x.done; }),

        createPoll: (title, options, deadline) => {
          const id = nextId();
          edit(t => { t.polls.unshift({ id, title, options, votes: {}, deadline, closed: false, createdBy: t.me }); },
            { toast: 'Đã gửi bình chọn cho cả nhóm', log: ['chart', `${meName()} tạo bình chọn "${title}"`] });
          // demo: the rest of the group votes a moment later
          const tripId = get().current;
          const others = get().trips[tripId].members.filter(m => m.id !== get().trips[tripId].me).slice(0, 2);
          others.forEach((m, i) => setTimeout(() => {
            const poll = get().trips[tripId]?.polls.find(p => p.id === id);
            if (poll && !poll.closed) get().vote(id, m.id, options[i % options.length]);
          }, 1500 + i * 1500));
        },
        vote: (pollId, member, place) => {
          const t0 = get().trips[get().current];
          const name = member === t0.me ? 'Bạn' : t0.members.find(m => m.id === member)?.name;
          edit(t => { t.polls.find(p => p.id === pollId)!.votes[member] = place; },
            { log: member === t0.me ? undefined : ['chart', `${name} đã bỏ phiếu`], toast: member === t0.me ? `Đã chọn ${PLACES[place].name}` : undefined });
        },
        closePoll: (pollId, winner) => edit(t => { const p = t.polls.find(x => x.id === pollId)!; p.closed = true; p.winner = winner; },
          { toast: `Đã chốt: ${PLACES[winner].name}`, log: ['chart', `Bình chọn đã chốt: ${PLACES[winner].name}`] }),

        setRole: (member, role) => edit(t => { t.members.find(m => m.id === member)!.role = role; },
          { toast: role === 'deputy' ? 'Đã đặt làm phó đoàn' : 'Đã đổi vai trò' }),
        /** Create or edit a sub-group (room, car…): set its name and exactly these members. */
        saveGroup: (name, memberIds, oldName) => edit(t => {
          const groups = (t.groups ?? []).filter(g => g !== oldName && g !== name);
          t.groups = [...groups, name];
          t.members.forEach(m => {
            const rest = (m.groups ?? []).filter(g => g !== oldName && g !== name);
            m.groups = memberIds.includes(m.id) ? [...rest, name] : rest;
          });
        }, { toast: oldName ? `Đã cập nhật ${name}` : `Đã tạo nhóm con ${name}`, log: oldName ? undefined : ['users', `${meName()} tạo nhóm con ${name} (${memberIds.length} người)`] }),
        removeGroup: name => edit(t => {
          t.groups = (t.groups ?? []).filter(g => g !== name);
          t.members.forEach(m => { m.groups = (m.groups ?? []).filter(g => g !== name); });
        }, { undo: true, toast: `Đã xoá nhóm con ${name}` }),
        actAs: member => edit(t => { t.me = member; }, { toast: 'Đã đổi góc nhìn' }),
        joinTrip: (c, name, avatar) => {
          const trip = Object.values(get().trips).find(t => t.code === c.toUpperCase());
          if (!trip) return null;
          const id = `m${nextId()}`;
          edit(t => { t.members.push({ id, name, avatar, role: 'member', note: 'Tham gia qua link' }); t.me = id; },
            { tripId: trip.id, log: ['users', `${name} đã tham gia chuyến đi`], toast: `Chào ${name}! Bạn đã vào ${trip.name}` });
          set({ current: trip.id, day: 1, view: 'list' });
          return trip.id;
        },
        createTrip: n => {
          const id = `trip-${nextId()}`;
          const me = { id: 'ma', name: get().profile.name, avatar: get().profile.avatar, role: 'leader' as Role, note: 'Tạo chuyến' };
          const trip: Trip = {
            id, name: n.name, dest: n.dest, cover: n.cover, start: n.start, days: n.days, size: n.size,
            budget: n.size * n.budgetPerPerson, interests: n.interests, pace: n.pace, code: n.code,
            members: [me], me: 'ma', plans: generatePlan(n.dest, n.days, n.interests, n.pace),
            expenses: [], tasks: [], packing: [], fav: {}, snooze: {}, polls: [], checkins: {},
            activity: [{ id: nextId(), icon: 'spark', text: `Đã tạo lịch gợi ý cho ${n.days} ngày`, at: Date.now(), read: true }],
          };
          set(s => ({ trips: { ...s.trips, [id]: trip }, current: id, day: 1, view: 'list' }));
          return id;
        },
        deleteTrip: id => set(s => {
          const { [id]: gone, ...rest } = s.trips;
          void gone;
          return { trips: rest, current: Object.keys(rest)[0] ?? '', undo: null };
        }),
        readActivity: () => edit(t => { t.activity.forEach(a => { a.read = true; }); }),
        suggestToLeader: text => {
          const t0 = get().trips[get().current];
          const leader = t0.members.find(m => m.role === 'leader');
          edit(() => {}, { toast: `Đã gửi đề xuất cho ${leader?.name ?? 'trưởng đoàn'}`, log: ['spark', `${meName()} đề xuất: ${text}`] });
        },

        setProfile: (name, avatar) => set(s => ({
          profile: { name, avatar },
          trips: Object.fromEntries(Object.entries(s.trips).map(([k, t]) => [k, { ...t, members: t.members.map(m => (m.id === 'ma' ? { ...m, name, avatar } : m)) }])),
        })),
        finishOnboarding: name => { get().setProfile(name.trim() || 'Bạn', get().profile.avatar); set({ onboarded: true }); },
        setRemind: on => set(s => ({ settings: { ...s.settings, remind: on } })),
        setSim: sim => set(s => ({ settings: { ...s.settings, sim } })),

        showToast: (msg, undo = false) => set({ toast: { id: nextId(), msg, undo } }),
        hideToast: () => set({ toast: null }),
        undoLast: () => {
          const u = get().undo;
          if (!u) return;
          set(s => ({ trips: { ...s.trips, [u.tripId]: u.trip }, undo: null }));
          get().showToast('Đã hoàn tác');
        },
        reset: () => set({ ...seed(), onboarded: true, day: 1, view: 'list', flash: null, undo: null, toast: null }),
      };
    },
    {
      name: 'rong-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ trips, current, profile, onboarded, settings }) => ({ trips, current, profile, onboarded, settings }),
    },
  ),
);

/** The trip currently open. */
export const useTrip = () => useStore(s => s.trips[s.current]);

export const DEFAULT_AVATARS = AVATARS;
export const DEFAULT_BUDGET = BUDGET_PER_PERSON;
