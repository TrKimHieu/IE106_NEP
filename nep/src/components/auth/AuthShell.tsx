import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Press, Txt } from '@/components/ui';
import { CONTENT_MAX_WIDTH } from '@/lib/responsive';
import { R, makeStyles, useTheme } from '@/lib/theme';

/**
 * Frame for the screens before the app: sign in, sign up, password reset.
 * One reading column, one hero slot (mascot), a back row, and a small terms line.
 */
export function AuthShell({
  hero,
  title,
  sub,
  eyebrow,
  onBack,
  children,
  terms,
  fill = true,
}: {
  /** Mascot above the title. */
  hero?: ReactNode;
  title: string;
  sub?: string;
  /** Small line above the title, e.g. "Bước 1/3". */
  eyebrow?: string;
  onBack?: () => void;
  children: ReactNode;
  /** One line at the bottom of the screen, about terms or the demo. */
  terms?: string;
  /** true = keep the terms line at the screen bottom; false = let it follow the content. */
  fill?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const st = useSt();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.root}>
      <ScrollView
        contentContainerStyle={[st.scroll, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={st.column}>
          {(onBack || eyebrow) && (
            <View style={st.top}>
              {onBack ? (
                <Press onPress={onBack} hitSlop={12} style={st.back} accessibilityRole="button" accessibilityLabel="Quay lại">
                  <Icon name="chevronLeft" size={24} color={t.text} />
                </Press>
              ) : (
                <View style={st.back} />
              )}
              {eyebrow ? (
                <Txt v="caption" color={t.sub}>
                  {eyebrow}
                </Txt>
              ) : null}
            </View>
          )}

          {hero && <View style={st.hero}>{hero}</View>}

          <Txt v="display" accessibilityRole="header">
            {title}
          </Txt>
          {sub && (
            <Txt v="sub" style={st.sub}>
              {sub}
            </Txt>
          )}

          {children}

          <View style={fill ? st.spacer : st.gap} />
          {terms && (
            <Txt v="caption" style={st.terms}>
              {terms}
            </Txt>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** "Chưa có tài khoản? Đăng ký" — the way to the other auth screen. */
export function AuthAlt({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  const t = useTheme();
  const st = useSt();
  return (
    <View style={st.alt}>
      <Txt v="sub">{text}</Txt>
      <Press onPress={onPress} hitSlop={8} accessibilityRole="link" accessibilityLabel={action}>
        <Txt v="label" color={t.accentText}>
          {action}
        </Txt>
      </Press>
    </View>
  );
}

const useSt = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 8 },
  back: { width: 44, height: 44, borderRadius: R.full, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  hero: { alignItems: 'center', paddingTop: 4, paddingBottom: 22 },
  sub: { marginTop: 6, marginBottom: 22 },
  spacer: { flexGrow: 1, minHeight: 20 },
  gap: { height: 28 },
  terms: { textAlign: 'center', marginTop: 8 },
  alt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
}));
