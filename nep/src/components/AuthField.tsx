import { Platform, TextInput, View, type TextInputProps } from 'react-native';

import { Txt } from './ui';
import { R, makeStyles, useTheme } from '@/lib/theme';

/** Labelled input with its error right under it (sign-in, sign-up, password reset). */
export function AuthField({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  const t = useTheme();
  const st = useSt();
  return (
    <View style={{ gap: 6, marginBottom: 10 }}>
      <Txt v="label" color={t.sub}>{label}</Txt>
      <TextInput
        placeholderTextColor={t.sub}
        accessibilityLabel={label}
        {...input}
        style={[st.input, !!error && { borderColor: t.danger }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
      />
      {!!error && <Txt v="caption" color={t.danger} accessibilityLiveRegion="polite">{error}</Txt>}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  input: { backgroundColor: t.surface, borderRadius: R.card, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: t.text, borderWidth: 1.5, borderColor: 'transparent' },
}));
