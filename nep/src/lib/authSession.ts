import { router } from 'expo-router';

import { useStore } from '@/store';

/** Opens a session and goes to the first screen the user needs. */
export function useEnterApp(mode: 'login' | 'register' = 'login'): (session: { email: string; name: string }) => void {
  const { settings, dispatch } = useStore();
  return (session) => {
    const registering = mode === 'register';
    dispatch({ type: 'login', session, registering });
    router.replace(registering || !settings.onboarded
      ? '/onboarding'
      : { pathname: '/', params: { reset: String(Date.now()) } });
  };
}
