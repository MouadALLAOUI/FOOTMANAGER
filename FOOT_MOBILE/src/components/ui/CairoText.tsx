import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';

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
export function CairoText({ style, ...rest }: TextProps): React.JSX.Element {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.fontFamily) return <RNText style={style} {...rest} />;
  const family = FAMILY_BY_WEIGHT[String(flat.fontWeight)] ?? fontFamily.regular;
  return <RNText style={[style, { fontFamily: family, fontWeight: 'normal' }]} {...rest} />;
}
