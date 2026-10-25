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
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FeedbackProvider } from '@/components/Feedback';
import { StoreProvider, useStore } from '@/store';
import { useTheme } from '@/lib/theme';

// Keep the native splash up until fonts and saved data are ready: no spinner, no font flash.
SplashScreen.preventAutoHideAsync().catch(() => {});

function Root({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useStore();
  const t = useTheme();
  const loaded = ready && fontsReady;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="task" options={{ presentation: 'modal' }} />
        <Stack.Screen name="customization" />
        <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal', animation: 'fade_from_bottom', gestureEnabled: false }} />
      </Stack>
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
        <FeedbackProvider>
          {/* If fonts fail to load, carry on with system fonts rather than a blank app. */}
          <Root fontsReady={fontsLoaded || !!fontError} />
        </FeedbackProvider>
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
