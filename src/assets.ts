/** Static asset registry. Files were exported from the Figma file; import through here only. */

export const icons = {
  back: require('../assets/figma/back.svg'),
  caretRight: require('../assets/figma/caret-right.svg'),
  chevron: require('../assets/figma/chevron.svg'),
  clock: require('../assets/figma/clock.svg'),
  close: require('../assets/figma/close.svg'),
  comment: require('../assets/figma/comment.svg'),
  edit: require('../assets/figma/edit.svg'),
  eyeOff: require('../assets/figma/eye-off.svg'),
  google: require('../assets/figma/google.svg'),
  more: require('../assets/figma/more.svg'),
  nearby: require('../assets/figma/nearby.svg'),
  radioOff: require('../assets/figma/radio-off.svg'),
  radioOn: require('../assets/figma/radio-on.svg'),
  scorecard: require('../assets/figma/scorecard.svg'),
  scorecardLight: require('../assets/figma/scorecard-light.svg'),
  search: require('../assets/figma/search.svg'),
  thumbsUp: require('../assets/figma/thumbs-up.svg'),
  user: require('../assets/figma/user.svg'),
  tabHome: require('../assets/figma/tab-home.svg'),
  tabStats: require('../assets/figma/tab-stats.svg'),
  tabPlay: require('../assets/figma/tab-play.svg'),
  tabFriends: require('../assets/figma/tab-friends.svg'),
  tabRewards: require('../assets/figma/tab-rewards.svg'),
  penaltyWater: require('../assets/figma/penalty-water.svg'),
  penaltyOb: require('../assets/figma/penalty-ob.svg'),
  penaltyLost: require('../assets/figma/penalty-lost.svg'),
  // Not in Figma: from Phosphor (MIT), the same duotone set as the penalty icons above
  penaltyUnplayable: require('../assets/figma/penalty-cactus.svg'),
  penaltyOther: require('../assets/figma/penalty-gavel.svg'),
  flagUae: require('../assets/figma/flag-uae.svg'),
  trophy: require('../assets/figma/trophy.svg'),
} as const

export type IconName = keyof typeof icons

export const images = {
  logo: require('../assets/figma/logo.svg'),
  logoBirdie: require('../assets/figma/logo-birdie.svg'),
  logoUp: require('../assets/figma/logo-up.svg'),
  topoAuth: require('../assets/figma/topo-auth.svg'),
  topoHeader: require('../assets/figma/topo-header.svg'),
  waveDivider: require('../assets/figma/wave-divider.svg'),
  hero1: require('../assets/figma/hero-1.png'),
  hero2: require('../assets/figma/hero-2.png'),
  hero3: require('../assets/figma/hero-3.png'),
  // Unsplash (free licence): golfer at low sun, palms, sunlit fairway, red flag, ocean course
  hero4: require('../assets/figma/hero-4.jpg'),
  hero5: require('../assets/figma/hero-5.jpg'),
  hero6: require('../assets/figma/hero-6.jpg'),
  hero7: require('../assets/figma/hero-7.jpg'),
  hero8: require('../assets/figma/hero-8.jpg'),
  roundPhoto: require('../assets/figma/round-photo.png'),
  // Tier badges, cut from the "Glossy Golf Badge Quartet" artwork in the Home redesign
  tierPar: require('../assets/figma/tier-par.png'),
  tierBirdie: require('../assets/figma/tier-birdie.png'),
  tierEagle: require('../assets/figma/tier-eagle.png'),
  tierAlbatross: require('../assets/figma/tier-albatross.png'),
} as const
