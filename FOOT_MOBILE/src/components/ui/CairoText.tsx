import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';

import { trIfArabic } from '@/i18n/tr';
import { fontFamily } from '@/theme/fonts';

// Cairo ships one file per weight, so a fontWeight has to be turned into the matching family.
const FAMILY_BY_WEIGHT: Record<string, string> = {
  '500': fontFamily.medium,
  '600': fontFamily.semibold,
  '700': fontFamily.bold,
  bold: fontFamily.bold,
  '800': fontFamily.extrabold,
  '900': fontFamily.black,
};

// Text in Cairo. An explicit fontFamily in `style` wins over the weight mapping.
// Constants and server text that hold Arabic are translated here, so module-level labels need no change.
function translateChildren(children: React.ReactNode): React.ReactNode {
  if (typeof children === 'string') return trIfArabic(children);
  if (Array.isArray(children)) return children.map((c) => (typeof c === 'string' ? trIfArabic(c) : c));
  return children;
}

export function CairoText({ style, children, ...props }: TextProps): React.JSX.Element {
  const rest = { ...props, children: translateChildren(children) };
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily) return <RNText style={style} {...rest} />;
  const family = FAMILY_BY_WEIGHT[String(flat.fontWeight)] ?? fontFamily.regular;
  return <RNText style={[style, { fontFamily: family, fontWeight: 'normal' }]} {...rest} />;
}
