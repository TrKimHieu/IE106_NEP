import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top + 14, paddingHorizontal: 20 }}>
      <Txt v="display" accessibilityRole="header">Khám phá</Txt>
    </View>
  );
}
