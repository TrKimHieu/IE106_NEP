import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '@/components/Feedback';
import { useHydrated } from '@/features/trip/derive';
import { syncReminders } from '@/lib/notify';
import { useStore } from '@/store';
import { color as c } from '@/theme';

/** Keep the scheduled "time to leave" reminders in step with every plan change (debounced). */
function ReminderSync() {
  const trips = useStore(s => s.trips);
  const remind = useStore(s => s.settings.remind);
  useEffect(() => {
    const t = setTimeout(() => { syncReminders(Object.values(trips), remind).catch(() => {}); }, 1000);
    return () => clearTimeout(t);
  }, [trips, remind]);
  return null;
}

export default function RootLayout() {
  const [fonts] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const hydrated = useHydrated();
  if (!fonts || !hydrated) return <View style={{ flex: 1, backgroundColor: c.co500 }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ink50 } }}>
        <Stack.Screen name="create" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      </Stack>
      <ToastHost />
      <ReminderSync />
    </SafeAreaProvider>
  );
}
