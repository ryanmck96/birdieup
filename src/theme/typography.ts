import type { TextStyle } from 'react-native'

/**
 * Font families, loaded in App via expo-font.
 *
 * Display: Hobeaux Black, as in the designs. This is the free DEMO cut (personal use only, and it
 * has only A–Z, a–z, 0–9, space, comma and full stop; other characters fall back to the system font).
 * Before release, buy an app licence, drop the full file in assets/fonts and update `fontAssets`.
 * To go back to Ambit Black, set `display: 'Ambit-Black'`.
 */
export const fontFamily = {
  regular: 'Ambit-Regular',
  semibold: 'Ambit-SemiBold',
  bold: 'Ambit-Bold',
  display: 'Hobeaux-Black',
} as const

export const fontAssets = {
  'Ambit-Regular': require('../../assets/fonts/Ambit-Regular.otf'),
  'Ambit-SemiBold': require('../../assets/fonts/Ambit-SemiBold.otf'),
  'Ambit-Bold': require('../../assets/fonts/Ambit-Bold.otf'),
  'Ambit-Black': require('../../assets/fonts/Ambit-Black.otf'),
  'Hobeaux-Black': require('../../assets/fonts/HobeauxDemo-Black.otf'),
}

/** Text styles named by role. Sizes and weights match the Figma layers. */
export const textVariants = {
  // Hobeaux Black, always uppercase
  displayXl: { fontFamily: fontFamily.display, fontSize: 52, lineHeight: 54, textTransform: 'uppercase' },
  displayLg: { fontFamily: fontFamily.display, fontSize: 48, lineHeight: 48, textTransform: 'uppercase' },
  displayMd: { fontFamily: fontFamily.display, fontSize: 32, lineHeight: 34, textTransform: 'uppercase' },
  displayHole: { fontFamily: fontFamily.display, fontSize: 40, lineHeight: 42, textTransform: 'uppercase' },
  displayXs: { fontFamily: fontFamily.display, fontSize: 20, lineHeight: 22, textTransform: 'uppercase' }, // score tiles
  displayXxs: { fontFamily: fontFamily.display, fontSize: 16, lineHeight: 18, textTransform: 'uppercase' }, // putts, hole stats
  displaySm: { fontFamily: fontFamily.display, fontSize: 24, lineHeight: 26, textTransform: 'uppercase' },

  title: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 22 }, // sheet titles, section headers
  heading: { fontFamily: fontFamily.bold, fontSize: 16, lineHeight: 20 }, // "Activity Feed", buttons
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 20 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 20 }, // list rows, segments
  label: { fontFamily: fontFamily.bold, fontSize: 14, lineHeight: 18 }, // field labels, names
  labelMedium: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 18 },
  bodySm: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: fontFamily.semibold, fontSize: 12, lineHeight: 15 },
  captionStrong: { fontFamily: fontFamily.bold, fontSize: 12, lineHeight: 15 },
  captionRegular: { fontFamily: fontFamily.regular, fontSize: 12, lineHeight: 15 },
  micro: { fontFamily: fontFamily.semibold, fontSize: 10, lineHeight: 12 },
} satisfies Record<string, TextStyle>

export type TextVariant = keyof typeof textVariants
