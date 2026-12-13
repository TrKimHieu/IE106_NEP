import { useState, type ComponentProps } from 'react';
import { Platform, TextInput } from 'react-native';

import { R, mix, readable, useTheme } from '@/lib/theme';

type Props = ComponentProps<typeof TextInput> & { invalid?: boolean; focusFill?: 'accent' | 'surface' | 'bare' };

export function Input({ style, invalid, focusFill = 'accent', onFocus, onBlur, ...props }: Props) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const fill = invalid ? mix(t.danger, t.chip, t.dark ? 0.18 : 0.10)
    : !focused || focusFill === 'bare' ? t.chip
      : focusFill === 'surface' ? (t.dark ? t.raised : t.surface)
        : mix(t.accent, t.chip, t.dark ? 0.24 : 0.38);
  // 'bare' sits inside a card: no box of its own, so text colours are checked against the card.
  const behind = focusFill === 'bare' && !invalid ? t.surface : fill;
  const placeholder = typeof props.placeholderTextColor === 'string' ? props.placeholderTextColor : t.sub;
  return (
    <TextInput
      {...props}
      placeholderTextColor={readable(placeholder, behind)}
      underlineColorAndroid="transparent"
      onFocus={(event) => { setFocused(true); onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); onBlur?.(event); }}
      style={[
        { borderRadius: R.control },
        style,
        { backgroundColor: focusFill === 'bare' && !invalid ? 'transparent' : fill, color: readable(t.text, behind) },
        Platform.OS === 'web' && { outlineWidth: 0 },
      ]}
    />
  );
}
