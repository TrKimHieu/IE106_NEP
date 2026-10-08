import { Text, type TextProps } from 'react-native';
import { color as c, type, type TypeVariant } from '@/theme';

/** The only text component. Variant = a type token; colour defaults to the main ink. */
export function Txt({ v = 'body', color = c.ink900, style, ...rest }: TextProps & { v?: TypeVariant; color?: string }) {
  return <Text maxFontSizeMultiplier={1.4} {...rest} style={[type[v], { color }, style]} />;
}
