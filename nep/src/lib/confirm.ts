import { Alert, Platform } from 'react-native';

/** Alert.alert is a no-op on web; fall back to window.confirm there. */
export function confirm(title: string, msg: string, onOk: () => void, okLabel = 'Đồng ý') {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) onOk();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Hủy', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk },
  ]);
}
