import { Redirect, Tabs } from 'expo-router';
import { TabBar } from '@/components/Layout';
import { isSolo } from '@/features/trip/derive';
import { useStore } from '@/store';
import { color as c } from '@/theme';

export default function TripLayout() {
  const trip = useStore(s => s.trips[s.current]);
  if (!trip) return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.ink50 } }}
      tabBar={props => (
        <TabBar
          solo={isSolo(trip)}
          active={props.state.routes[props.state.index].name}
          onSelect={name => props.navigation.navigate(name as never)}
        />
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Lịch trình' }} />
      <Tabs.Screen name="explore" options={{ title: 'Khám phá' }} />
      <Tabs.Screen name="budget" options={{ title: 'Quỹ nhóm' }} />
      <Tabs.Screen name="group" options={{ title: 'Nhóm' }} />
      {/* reachable from Lịch trình, not shown as tabs */}
      <Tabs.Screen name="today" options={{ href: null, title: 'Hôm nay' }} />
      <Tabs.Screen name="recap" options={{ href: null, title: 'Tổng kết' }} />
      <Tabs.Screen name="activity" options={{ href: null, title: 'Thông báo' }} />
    </Tabs>
  );
}
