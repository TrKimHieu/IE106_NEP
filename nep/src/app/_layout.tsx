import { FocusProvider } from '@/components/FocusTimer';
import { TourProvider } from '@/components/tour/session';
import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
} from '@expo-google-fonts/be-vietnam-pro';
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FeedbackProvider } from '@/components/Feedback';
import { StoreProvider, saveState, useStore } from '@/store';
import { listenReminderActions, syncReminders } from '@/lib/reminders';
import { useTheme } from '@/lib/theme';

// Keep the native splash up until fonts and saved data are ready: no spinner, no font flash.
SplashScreen.preventAutoHideAsync().catch(() => {});

function Root({ fontsReady }: { fontsReady: boolean }) {
  const { ready, tasks, settings, dispatch } = useStore();
  // Keep scheduled reminders in step with the tasks and the switch.
  useEffect(() => {
    if (ready) syncReminders(tasks, settings.notifications).catch(() => {});
  }, [ready, tasks, settings.notifications]);
  // Buttons on a reminder act on the latest tasks, even when pressed while the app was closed.
  const tasksRef = useRef(tasks);
  const settingsRef = useRef(settings);
  useEffect(() => {
    tasksRef.current = tasks;
    settingsRef.current = settings;
  }, [tasks, settings]);
  // The store saves a moment after the last change; save at once when the app leaves the foreground.
  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') saveState({ tasks: tasksRef.current, settings: settingsRef.current });
    });
    return () => sub.remove();
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    return listenReminderActions(() => tasksRef.current, (id, date) => dispatch({ type: 'markDone', id, date }));
  }, [ready, dispatch]);
  const t = useTheme();
  const loaded = ready && fontsReady;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      {/* Android: also set per screen, else native-stack screens (modals above all) keep the style they opened with.
          iOS: per-screen style needs UIViewControllerBasedStatusBarAppearance=YES, which Expo Go lacks (red-box error); <StatusBar> above covers it. */}
      <TourProvider>
        <FeedbackProvider>
          <FocusProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, statusBarStyle: Platform.OS === 'android' ? (t.dark ? 'light' : 'dark') : undefined }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: 'fade' }} />
            <Stack.Screen name="login" options={{ animation: 'fade' }} />
            <Stack.Screen name="register" options={{ animation: 'fade' }} />
            <Stack.Screen name="forgot" options={{ animation: 'fade' }} />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
            {/* The form handle owns dismissal so picker wheels keep their own gestures. */}
            <Stack.Screen name="task" options={{ presentation: 'modal', gestureEnabled: false }} />
            <Stack.Screen name="customization" />
            <Stack.Screen name="search" />
            <Stack.Screen name="wrapped" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
            <Stack.Screen name="guide" options={{ animation: 'fade' }} />
            <Stack.Screen name="pack/[id]" />
            <Stack.Screen name="quick-tasks" options={{ presentation: 'modal' }} />
            <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal', animation: 'fade_from_bottom', gestureEnabled: false }} />
          </Stack>
          </FocusProvider>
        </FeedbackProvider>
      </TourProvider>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    BeVietnamPro_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        {/* If fonts fail to load, carry on with system fonts rather than a blank app. */}
        <Root fontsReady={fontsLoaded || !!fontError} />
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
