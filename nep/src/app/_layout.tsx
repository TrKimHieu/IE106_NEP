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

import { ConfirmDialog } from '@/components/ConfirmDialog';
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
          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: t.bg }, statusBarStyle: Platform.OS === 'android' ? (t.dark ? 'light' : 'dark') : undefined }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="login" options={{ gestureEnabled: false }} />
            <Stack.Screen name="register" />
            <Stack.Screen name="forgot" />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
            {/* The form handle owns dismissal so picker wheels keep their own gestures. */}
            <Stack.Screen name="task" options={{ presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: false }} />
            <Stack.Screen name="customization" />
            <Stack.Screen name="search" />
            <Stack.Screen name="wrapped" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="guide" />
            <Stack.Screen name="pack/[id]" />
            <Stack.Screen name="quick-tasks" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
          </Stack>
          <ConfirmDialog />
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
