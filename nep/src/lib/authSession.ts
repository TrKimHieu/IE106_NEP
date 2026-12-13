import { router } from 'expo-router';

import { todayKey } from '@/lib/time';
import { useStore } from '@/store';

/** Opens a session and goes to the first screen the user needs. */
export function useEnterApp(mode: 'login' | 'register' = 'login'): (session: { email: string; name: string }) => void {
  const { settings, dispatch, setViewDate } = useStore();
  return (session) => {
    const registering = mode === 'register';
    dispatch({ type: 'login', session, registering });
    // The viewed day outlives a logout; a fresh sign-in starts on today, before the timeline mounts.
    setViewDate(todayKey());
    router.replace(registering || !settings.onboarded
      ? '/onboarding'
      : { pathname: '/', params: { reset: String(Date.now()) } });
  };
}
