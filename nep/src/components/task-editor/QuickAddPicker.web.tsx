import { createElement } from 'react';

import type { QuickAddPickerProps } from './QuickAddPicker';

export function QuickAddPicker({ mode, value, onChange }: QuickAddPickerProps) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const text = mode === 'date'
    ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    : `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  return createElement('input', {
    type: mode, value: text, 'aria-label': mode === 'date' ? 'Chọn ngày' : 'Chọn giờ',
    style: { minHeight: 40, maxWidth: '100%', border: 0, borderRadius: 12, padding: '0 12px', background: '#EFECE6', color: '#1E1E1E', fontSize: 16, colorScheme: 'light' },
    onChange: (event: { target: { value: string } }) => {
      if (!event.target.value) return;
      const next = new Date(value);
      if (mode === 'date') {
        const [y, m, d] = event.target.value.split('-').map(Number);
        next.setFullYear(y, m - 1, d);
      } else {
        const [h, m] = event.target.value.split(':').map(Number);
        next.setHours(h, m, 0, 0);
      }
      if (!Number.isNaN(next.getTime())) onChange(next);
    },
  });
}
