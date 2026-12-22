import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useTour } from '@/components/tour/session';
import { useStore } from '@/store';

export default function Guide() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const begin = useTour()?.begin;
  const launched = useRef(false);
  const signedIn = !!useStore().settings.session;

  useEffect(() => {
    if (!begin || !signedIn || launched.current) return;
    launched.current = true;
    begin(from === 'onboarding' ? 'onboarding' : 'profile');
  }, [begin, from, signedIn]);

  // Opened by link while signed out: a running tour would block every button on the login screen.
  return signedIn ? null : <Redirect href="/login" />;
}
