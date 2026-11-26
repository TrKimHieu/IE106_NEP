import { DEFAULT_TAGS } from '../store/seed';
import type { State } from '../store/types';

/** Brings data saved by older versions up to the current shape without dropping anything. */
export function migrateState(raw: State): State {
  const s = raw.settings;
  const settings = {
    ...s,
    tags: s.tags?.length ? s.tags : DEFAULT_TAGS,
    // Users who were already in the app before login existed stay signed in as a guest.
    session: s.session !== undefined ? s.session : s.onboarded ? { email: '', name: 'Khách' } : null,
  };
  const tasks = raw.tasks.map((t) => (t.tag ? t : { ...t, tag: t.kind ? 'Nghỉ ngơi' : 'Cá nhân' }));
  return { ...raw, tasks, settings };
}
