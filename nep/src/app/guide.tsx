import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useTour } from '@/components/tour/session';

export default function Guide() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const begin = useTour()?.begin;
  const launched = useRef(false);

  useEffect(() => {
    if (!begin || launched.current) return;
    launched.current = true;
    begin(from === 'onboarding' ? 'onboarding' : 'profile');
  }, [begin, from]);

  return null;
}
