import { FocusDock } from '@/components/FocusTimer';
import { View } from 'react-native';
import { Spotlight } from '@/components/tour/Spotlight';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { NepAI } from '@/components/NepAI';
import { TabBar } from '@/components/TabBar';
import { useStore } from '@/store';

export default function TabsLayout() {
  const { settings } = useStore();

  if (!settings.session) return <Redirect href="/welcome" />;
  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'shift' }}>
        <Tabs.Screen name="dashboard" />
        <Tabs.Screen name="index" />
        <Tabs.Screen name="explore" />
        <Tabs.Screen name="profile" />
      </Tabs>
      {/* Plain sibling of the JS tabs, so it always draws on top of them (a sibling of the root native stack could end up behind it on iOS). */}
      {settings.aiAssistant !== false && <NepAI />}
      <FocusDock insideTabs />
      <Spotlight surface="tabs" />
    </View>
  );
}
