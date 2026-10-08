export type PlaceCat = 'food' | 'water' | 'nature' | 'checkin';
export type ExpenseCat = 'food' | 'move' | 'stay' | 'fun' | 'other';
export type Role = 'leader' | 'deputy' | 'member';
export type Pace = 'relaxed' | 'normal' | 'packed';

export interface Destination { id: string; name: string; region: string; cover: string; tagline: string }

export interface Place {
  dest: string; name: string; cat: PlaceCat; meta: string; duration: number; img: string;
  ll: [number, number]; rate: string; hours: string; price: string; desc: string;
}

/** groups: sub-groups the member belongs to in a large trip, e.g. "Phòng 1", "Xe 2". */
export interface Member { id: string; name: string; avatar: number; role: Role; note: string; groups?: string[] }

/** A scheduled stop: start and duration in minutes from midnight. */
export interface Stop { p: string; s: number; d: number }

export interface Expense {
  id: number; name: string; cat: ExpenseCat | 'settle'; amt: number; payer: string; split: string[];
  /** Optional weights for "chia theo phần"; missing = equal split. */
  shares?: Record<string, number>;
}

export interface Task { id: number; name: string; who: string; due: string; done: boolean }
/** who = null means everyone brings their own. */
export interface PackItem { id: number; name: string; who: string | null; done: boolean }

export interface Poll {
  id: number; title: string; options: string[]; votes: Record<string, string>;
  deadline: string; closed: boolean; createdBy: string; winner?: string;
}

export interface Activity { id: number; icon: string; text: string; at: number; read: boolean }

export interface Trip {
  id: string; name: string; dest: string; cover: string;
  /** ISO date of day 1, e.g. 2026-12-12 */
  start: string; days: number;
  /** Planned head count (people may not have joined yet). Drives the solo / group adaptation. */
  size: number;
  budget: number; interests: PlaceCat[]; pace: Pace; code: string;
  members: Member[]; me: string;
  /** Sub-group names (rooms, cars…) for large trips; optional for trips saved before this existed. */
  groups?: string[];
  plans: Record<number, Stop[]>;
  expenses: Expense[]; tasks: Task[]; packing: PackItem[];
  fav: Record<string, boolean>; snooze: Record<number, boolean>;
  polls: Poll[]; activity: Activity[];
  /** `${day}:${placeId}` → checked in on the "Hôm nay" screen */
  checkins: Record<string, boolean>;
}

/** Demo clock: pretend we are on a given day/minute of the current trip, or after it. */
export type Sim = null | { tripId: string; day: number; minute: number } | { tripId: string; after: true };
