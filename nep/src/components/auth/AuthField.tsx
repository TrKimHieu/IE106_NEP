import { Input } from '@/components/Input';

import { useState } from 'react';
import { View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/Icon';
import { Press, Txt } from '@/components/ui';
import { R, makeStyles, useTheme } from '@/lib/theme';

/** Labelled input with its error right under it (sign-in, sign-up, password reset). */
export function AuthField({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  const t = useTheme();
  const st = useSt();
  const secret = !!input.secureTextEntry;
  const [shown, setShown] = useState(false);

  return (
    <View style={st.field}>
      <Txt v="label" color={t.sub}>
        {label}
      </Txt>
      <View>
        <Input
          placeholderTextColor={t.sub}
          accessibilityLabel={label}
          {...input}
          secureTextEntry={secret && !shown}
          invalid={!!error} focusFill="surface" style={[st.input, secret && st.secret]}
        />
        {secret && (
          <Press onPress={() => setShown((v) => !v)} style={st.reveal} accessibilityRole="button" accessibilityLabel={`${shown ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`}>
            {/* The eye mirrors the field: open while the text is readable, shut while it is masked. */}
            <Icon name={shown ? 'eye' : 'eyeOff'} size={22} color={t.sub} />
          </Press>
        )}
      </View>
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
  secret: { paddingRight: 64 },
  reveal: { position: 'absolute', right: 4, top: 0, bottom: 0, width: 56, alignItems: 'center', justifyContent: 'center' },
}));
