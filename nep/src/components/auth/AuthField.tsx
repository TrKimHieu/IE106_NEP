import { Input } from '@/components/Input';

import { View, type TextInputProps } from 'react-native';

import { Txt } from '@/components/ui';
import { R, makeStyles, useTheme } from '@/lib/theme';

/** Labelled input with its error right under it (sign-in, sign-up, password reset). */
export function AuthField({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  const t = useTheme();
  const st = useSt();

  return (
    <View style={st.field}>
      <Txt v="label" color={t.sub}>
        {label}
      </Txt>
      <Input
        placeholderTextColor={t.sub}
        accessibilityLabel={label}
        {...input}
        invalid={!!error} focusFill="surface" style={st.input}
      />
      {!!error && (
        <Txt v="caption" color={t.danger} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      )}
    </View>
  );
}

const useSt = makeStyles((t) => ({
  field: { gap: 6, marginBottom: 10 },
  input: {
    backgroundColor: t.surface,
    borderRadius: R.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: t.text,
  },
}));
