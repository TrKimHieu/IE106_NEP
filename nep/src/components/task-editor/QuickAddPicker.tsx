import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Platform } from 'react-native';

export type QuickAddPickerProps = {
  mode: 'date' | 'time';
  value: Date;
  onChange: (value: Date) => void;
  onClose: () => void;
};

export function QuickAddPicker({ mode, value, onChange, onClose }: QuickAddPickerProps) {
  return <DateTimePicker mode={mode} value={value} locale="vi_VN" is24Hour
    display={mode === 'time' && Platform.OS === 'ios' ? 'spinner' : 'compact'}
    accentColor="#E08E55" themeVariant="light"
    positiveButton={{ label: 'Chọn' }} negativeButton={{ label: 'Hủy' }}
    onValueChange={(_, date) => { onChange(date); if (Platform.OS === 'android' || mode === 'date') onClose(); }}
    onDismiss={onClose} style={Platform.OS === 'ios' && mode === 'time' ? { height: 140, width: '100%' } : undefined} />;
}
