// Facts the UI derives from a trip: who I am, what I may do, how the app adapts, which phase we are in.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useStore } from '@/store';
import type { Trip } from '@/data/types';
import { clockFor, phaseOf, type Clock, type Phase } from '@/lib/dates';

export const me = (t: Trip) => t.members.find(m => m.id === t.me)!;
/** Trưởng đoàn and phó đoàn edit the plan and close polls; members suggest and vote. */
export const canEdit = (t: Trip) => me(t).role !== 'member';
export const isSolo = (t: Trip) => t.size === 1;
export const isLarge = (t: Trip) => t.size > 10;
export const nameOf = (t: Trip, id: string) => (id === t.me ? 'Bạn' : t.members.find(m => m.id === id)?.name ?? '—');
export const leaderOf = (t: Trip) => t.members.find(m => m.role === 'leader');
export const unread = (t: Trip) => t.activity.filter(a => !a.read).length;
export const ROLE_LABEL = { leader: 'Trưởng đoàn', deputy: 'Phó đoàn', member: 'Thành viên' } as const;

/** Clock (real or demo) and phase for a trip; refreshes every 30 s. */
export function useClock(trip: Trip | undefined): { clock: Clock; phase: Phase } | null {
  const sim = useStore(s => s.settings.sim);
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 30_000); return () => clearInterval(t); }, []);
  void tick;
  if (!trip) return null;
  const clock = clockFor(trip, sim);
  return { clock, phase: phaseOf(trip, clock) };
}

/** Wait for the persisted store to load before deciding where to send the user. */
export function useHydrated() {
  return useSyncExternalStore(
    cb => useStore.persist.onFinishHydration(cb),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}
