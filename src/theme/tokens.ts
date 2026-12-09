/**
 * BirdieUp design tokens, taken from the Figma file "BirdieUp / App Screens".
 * Components read from here; screens should never hard-code colours, sizes or radii.
 */

/** Raw palette. Prefer the semantic `color` map below in components. */
export const palette = {
  forest900: '#002015', // handicap card
  forest800: '#003422', // brand primary, ink
  mint50: '#f6fcf6', // app background, text on dark
  neon500: '#09e046', // accent / highlight on dark
  green500: '#34a853', // links, positive
  blue500: '#4285f4', // blue tee, avatars
  slate500: '#567368', // placeholder text
  sage300: '#afc6be', // tab bar border
  grey300: '#cdcdcd', // sheet handle
  white: '#ffffff',
  black: '#000000',
} as const

/** Forest at a given opacity: the design uses forest800 alpha for every tint and hairline. */
export const forest = (alpha: number) => `rgba(0, 52, 34, ${alpha})`
export const mint = (alpha: number) => `rgba(246, 252, 246, ${alpha})`

export const color = {
  bg: palette.mint50,
  surface: palette.white,
  surfaceInverse: palette.forest800,
  surfaceInverseDeep: palette.forest900,
  surfaceSunken: forest(0.04), // inner panel on a card
  surfaceMuted: forest(0.08), // stat tile, segmented track

  text: palette.forest800,
  textSecondary: forest(0.6),
  textTertiary: forest(0.4),
  textPlaceholder: palette.slate500,
  textInverse: palette.mint50,
  textAccent: palette.neon500,
  textLink: palette.green500,
  textInfo: palette.blue500,

  border: forest(0.1),
  divider: forest(0.08),
  tabBarBorder: palette.sage300,
  handle: palette.grey300,
  overlay: 'rgba(0, 0, 0, 0.28)',

  primary: palette.forest800,
  onPrimary: palette.mint50,
  accent: palette.neon500,
  selected: palette.green500, // chosen score, putts or penalty; pair with `text` (4.6:1), not mint (2.9:1)
  success: palette.green500,
  info: palette.blue500,
  danger: '#c0392b', // not in Figma yet: destructive actions
  warning: '#b07a1e', // not in Figma yet: bogey marks, provisional tags
  warningSurface: '#fff3d6',

  glassOnDark: 'rgba(236, 255, 237, 0.08)', // stat tile on the handicap card
  glassOnPhoto: mint(0.08), // stat tile over a photo
} as const

/** 4-pt based scale; every gap and padding in the designs lands on one of these. */
export const space = {
  none: 0,
  xxs: 4,
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  huge: 32,
  giant: 36,
} as const

export const radius = {
  xs: 4, // score, putt and penalty tiles
  sm: 8, // stat tile
  md: 12, // inner panel
  lg: 16, // photo card
  xl: 20, // card, sheet
  xxl: 32, // header, auth sheet, tab bar
  pill: 999,
} as const

/** Box shadows from the Figma effect styles (RN ≥0.76 supports spread in boxShadow). */
export const shadow = {
  button: '0px 16px 12px -16px rgba(0, 52, 34, 0.5)',
  card: '0px 16px 24px -24px rgba(0, 52, 34, 0.5)',
  header: '0px 24px 28px -20px rgba(0, 52, 34, 0.6)',
} as const

export const size = {
  scoreTile: 56,
  choiceTile: 44, // 40 in Figma, raised to the minimum comfortable touch size
  control: 42, // button and input height
  avatar: { sm: 24, md: 40, lg: 96 },
  icon: { xs: 16, sm: 20, md: 24, lg: 28 },
  tabBarPlay: 76,
  screenGutter: 16,
} as const

/** Colours players can pick for their initials. All pass 4.5:1 with mint text. */
export const avatarTint = {
  forest: palette.forest800,
  blue: '#2c67cf',
  purple: '#6b4fbb',
  teal: '#0f766e',
  orange: '#b5541c',
  red: '#b3362b',
} as const
export type AvatarTint = keyof typeof avatarTint

export const tee = {
  black: '#1b1b1b',
  blue: palette.blue500,
  white: '#d9dfdc',
  yellow: '#f2c230',
  red: '#e0463a',
} as const

/** Tier program colours (spec 7). Birdie's ring is the brand neon, as the spec asks. Not in Figma yet. */
export const tierColor = {
  par: palette.slate500,
  birdie: palette.neon500,
  eagle: '#c99a2e',
  albatross: '#7b5cd6',
} as const

/** Motion: durations in ms, the press-down scale and the gap between staggered entrances. Keep it subtle. */
export const motion = {
  fast: 140,
  base: 240,
  slow: 420,
  pressScale: 0.97,
  stagger: 60,
  rise: 10,
} as const
