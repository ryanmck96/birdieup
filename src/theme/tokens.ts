/**
 * BirdieUp design tokens, taken from the Figma file "BirdieUp / App Screens".
 * Components read from here; screens should never hard-code colours, sizes or radii.
 */

/** Raw palette. Prefer the semantic `color` map below in components. */
export const palette = {
  ink950: '#09130f', // app background (dark theme, Home redesign)
  ink900: '#0f1c17', // card surface
  forest700: '#033a27', // header gradient start, brand surfaces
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

/** Green (#34a853) at a given opacity: hairlines on glass. */
export const green = (alpha: number) => `rgba(52, 168, 83, ${alpha})`

/** Dark theme from the Home redesign (Figma 131:256). Names stay semantic, so components needed no changes to switch. */
export const color = {
  bg: palette.ink950,
  surface: palette.ink900,
  surfaceInverse: palette.forest700, // brand-green block: header, featured tile, auth
  surfaceInverseDeep: mint(0.1), // glass card on the header (handicap, rewards and hole cards)
  surfaceSunken: mint(0.04), // inner panel on a card
  surfaceMuted: mint(0.08), // stat tile, segmented track
  glass: mint(0.08), // quick action tile
  glassBorder: mint(0.1),
  tabBar: 'rgba(30, 41, 37, 0.96)', // mint 0.1 over the background; solid because RN has no backdrop blur
  tabActive: mint(0.13),

  text: palette.mint50,
  textSecondary: mint(0.6),
  textTertiary: mint(0.4),
  textPlaceholder: mint(0.4),
  textInverse: palette.mint50,
  textAccent: palette.neon500,
  textLink: palette.green500,
  textInfo: palette.blue500,

  border: mint(0.1),
  borderAccent: green(0.2), // handicap card
  divider: mint(0.08),
  tabBarBorder: green(0.1),
  handle: mint(0.2),
  overlay: 'rgba(0, 0, 0, 0.6)',

  primary: palette.green500,
  onPrimary: palette.mint50,
  accent: palette.neon500,
  selected: palette.green500, // chosen score, putts or penalty
  success: palette.green500,
  info: palette.blue500,
  danger: '#ff6b5e', // not in Figma yet: destructive actions
  warning: '#f2c230', // not in Figma yet: bogey marks, provisional tags
  warningSurface: 'rgba(242, 194, 48, 0.12)',

  glassOnDark: mint(0.08), // stat tile on the handicap card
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
  button: '0px 16px 12px -16px rgba(0, 0, 0, 0.5)',
  card: '0px 16px 24px -24px rgba(0, 52, 34, 0.5)',
  header: '0px 24px 28px -20px rgba(0, 0, 0, 0.6)',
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

/** Tier colours, matched to the tier badge artwork from the Home redesign. */
export const tierColor = {
  par: '#3fbf4f',
  birdie: '#3f8fe0',
  eagle: '#f0901e',
  albatross: '#9a5ee0',
} as const

/** Badge pill background per tier: [light, dark] for a top-down gradient. Birdie's is from Figma; the rest follow its recipe. */
export const tierPill = {
  par: ['#5fcf6c', '#0e6b2a'],
  birdie: ['#74b9d9', '#002f6e'],
  eagle: ['#f5b25a', '#8a3d05'],
  albatross: ['#b48ae8', '#3d1a78'],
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
