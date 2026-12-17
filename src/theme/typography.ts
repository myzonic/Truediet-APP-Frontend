import { colors } from './colors';

/**
 * Premium TrueDiet typography system.
 *
 * Font aliases are explicit per weight and style. React Native cannot reliably
 * synthesise a real italic or map arbitrary weights of a custom family on
 * Android, so every token points at one bundled static font instance.
 */
export const FONT_ALIASES = {
  pliant: {
    300: 'PliantLight',
    400: 'PliantRegular',
    600: 'PliantSemiBold',
    700: 'PliantBold',
    800: 'PliantExtraBold',
    '300 italic': 'PliantLightItalic',
    '400 italic': 'PliantRegularItalic',
    '600 italic': 'PliantSemiBoldItalic',
    '700 italic': 'PliantBoldItalic',
  },
  chivo: {
    300: 'ChivoLight',
    400: 'ChivoRegular',
    500: 'ChivoMedium',
    600: 'ChivoSemiBold',
    700: 'ChivoBold',
    800: 'ChivoExtraBold',
    '300 italic': 'ChivoLightItalic',
    '400 italic': 'ChivoRegularItalic',
    '600 italic': 'ChivoSemiBoldItalic',
    '700 italic': 'ChivoBoldItalic',
  },
  sofia: {
    300: 'SofiaSansLight',
    400: 'SofiaSansRegular',
    500: 'SofiaSansMedium',
    600: 'SofiaSansSemiBold',
    700: 'SofiaSansBold',
    800: 'SofiaSansExtraBold',
    '300 italic': 'SofiaSansLightItalic',
    '400 italic': 'SofiaSansRegularItalic',
    '500 italic': 'SofiaSansMediumItalic',
    '600 italic': 'SofiaSansSemiBoldItalic',
    '700 italic': 'SofiaSansBoldItalic',
  },
  encode: {
    100: 'EncodeSansSemiExpandedThin',
    200: 'EncodeSansSemiExpandedExtraLight',
    300: 'EncodeSansSemiExpandedLight',
    400: 'EncodeSansSemiExpandedRegular',
    500: 'EncodeSansSemiExpandedMedium',
    600: 'EncodeSansSemiExpandedSemiBold',
    700: 'EncodeSansSemiExpandedBold',
    800: 'EncodeSansSemiExpandedExtraBold',
    900: 'EncodeSansSemiExpandedBlack',
  },
} as const;

export const fontFamilies = {
  display: 'Pliant',
  heading: 'Chivo',
  body: 'Sofia Sans',
  data: 'Encode Sans Semi Expanded',
};

/**
 * Complete token set. `textTransform` is included only where a role genuinely
 * benefits from it; most UI copy stays in sentence case for readability.
 */
export const typeTokens = {
  displayHero: {
    fontFamily: FONT_ALIASES.pliant[800],
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '800' as const,
    letterSpacing: -1.5,
  },
  display: {
    fontFamily: FONT_ALIASES.pliant[700],
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700' as const,
    letterSpacing: -1.1,
  },
  displayItalic: {
    fontFamily: FONT_ALIASES.pliant['400 italic'],
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '400' as const,
    fontStyle: 'italic' as const,
    letterSpacing: -0.6,
  },
  h1: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '700' as const,
    letterSpacing: -0.7,
  },
  h2: {
    fontFamily: FONT_ALIASES.chivo[600],
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '600' as const,
    letterSpacing: -0.35,
  },
  h3: {
    fontFamily: FONT_ALIASES.chivo[600],
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600' as const,
    letterSpacing: -0.1,
  },
  sectionTitle: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700' as const,
    letterSpacing: 0.1,
  },
  cardTitle: {
    fontFamily: FONT_ALIASES.sofia[600],
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600' as const,
    letterSpacing: -0.05,
  },
  bodyLarge: {
    fontFamily: FONT_ALIASES.sofia[400],
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  body: {
    fontFamily: FONT_ALIASES.sofia[400],
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400' as const,
    letterSpacing: 0,
  },
  bodySmall: {
    fontFamily: FONT_ALIASES.sofia[300],
    fontSize: 12.5,
    lineHeight: 19,
    fontWeight: '300' as const,
    letterSpacing: 0.05,
  },
  label: {
    fontFamily: FONT_ALIASES.sofia[600],
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as const,
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily: FONT_ALIASES.sofia[400],
    fontSize: 11.5,
    lineHeight: 17,
    fontWeight: '400' as const,
    letterSpacing: 0.2,
  },
  eyebrow: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '700' as const,
    letterSpacing: 1.35,
    textTransform: 'uppercase' as const,
    color: colors.greenInk,
  },
  button: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '700' as const,
    letterSpacing: 0.15,
  },
  navigation: {
    fontFamily: FONT_ALIASES.sofia[600],
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '600' as const,
    letterSpacing: 0.05,
  },
  nutritionValue: {
    fontFamily: FONT_ALIASES.encode[800],
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800' as const,
    letterSpacing: -0.4,
  },
  statistic: {
    fontFamily: FONT_ALIASES.encode[600],
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '600' as const,
    letterSpacing: -0.15,
  },
  highlightItalic: {
    fontFamily: FONT_ALIASES.sofia['600 italic'],
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600' as const,
    fontStyle: 'italic' as const,
    letterSpacing: 0,
  },
} as const;

/** Backward-compatible string aliases used by legacy screens. */
export const typography = {
  ui: FONT_ALIASES.sofia[400],
  uiItalic: FONT_ALIASES.sofia['400 italic'],
  display: FONT_ALIASES.pliant[700],
  displayItalic: FONT_ALIASES.pliant['400 italic'],
  accent: FONT_ALIASES.chivo[600],
  tokens: typeTokens,
};

export default typography;
