# BirdieUp ⛳

A social golf scoring app: log rounds, compete on leaderboards, and track your handicap over time.

## Core features

- **Round logging** — hole-by-hole scores, putts, fairways, and greens in regulation
- **Leaderboards** — friends, groups, courses, and clubs
- **Handicap tracking** — a running handicap index and a chart of how it changes

## The core tension

BirdieUp serves two kinds of play that pull in different directions:

| | Casual play | Organized club play |
|---|---|---|
| Goal | Fun, bragging rights, social feed | Fair competition, official standings |
| Scores | Self-reported, low friction | Verified (attested by playing partners or club staff) |
| Stakes | Badges, streaks, friendly rivalries | Real rewards: prizes, club events, sponsorships |
| Trust model | Honor system | Verification and audit trail |

Product decisions should keep casual logging effortless while making verified scores clearly marked and trustworthy enough to carry real rewards.

## MVP (this repo)

An iOS/Android app built with Expo (React Native + TypeScript), styled from the [Figma designs](https://www.figma.com/design/YDrz7lO2O3R2czWnPJMxVc/BirdieUp). Data is stored on the device (AsyncStorage); there is no backend yet.

- **Sign in and sign up**: welcome, email login and a four-step account creation (account, handicap, how you found us, profile). These are local only: no password is stored or checked, and Google sign-in is a stub.
- **Home**: a handicap card with a tier strip below it (both collapse as you scroll), a row of quick actions (play, account nudges such as adding a photo or goal, create a competition, add a friend, handicap calculator), the latest 4 activity cards with "View all", refer a friend (shares an invite message; no link until the app is in the stores), this month's rewards position, and the quickest ways to earn tier XP.
- **Play**: select a course (search, nearby, recent), then set up the round (18 or 9 holes, starting hole, home, away or competition, tee), then choose players and a format.
- **Rounds**: solo or group, stroke play or Stableford, scored hole by hole. Strokes are given per hole from the WHS playing handicap (halved for 9 holes), and there is a live leaderboard, a scorecard, comments and partner verification.
- **Tournaments**: a leaderboard with countback (last 9, 6, 3, 1). Scores show as provisional, verified or under review. Results export as CSV.
- **Rewards**: a monthly points leaderboard (25, 18, 15, …). Only verified competition rounds count.
- **Tiers**: Par, Birdie, Eagle and Albatross from Tier XP earned over a rolling 3 months: 5 per round, 10 per new course, 10 for firsts (birdie, eagle, hole in one), personal bests and each whole-number handicap drop, and 15 for every 4 weeks in a row with a round. Thresholds are 100, 300 and 600 XP, a first guess to tune with real activity. The Stats tab shows progress, recent XP and a warning 14 days before expiring XP would drop a tier. Logic is in `src/tiers.ts`.
- **Stats and friends**: an estimated WHS index (best 8 of the last 20) that becomes the player's handicap automatically unless they have an official one, a differential trend, badges, head to head, and a handicap calculator.

## Code layout

```
src/theme/        design tokens: palette → semantic colours, spacing, radius, shadows, sizes; typography variants
src/components/   reusable UI built only on tokens
  primitives      Text, Icon, Stack, Tag, Location, EmptyState
  controls        Button, LinkButton, IconButton, TextField, FieldButton, SegmentedControl, ChoiceChips, Stepper, Radio, Checkbox
  scoring         ScorePicker, PuttPicker, PenaltyPicker, ScoreMark (live scoring controls)
  surfaces        Card, Panel, StatTile/StatRow, Avatar, ListRow, SectionHeader, BottomSheet, Screen, TopBar
  brand           Logo, Topo, AppHeader, HandicapCard, TabBar, RoundFeedCard, CommentBubble
src/screens/      one file per area (Auth, Home, PlayFlow, Round, Stats, Friends, Rewards, Settings)
src/scoring.ts    pure WHS and Stableford maths (unit tested)
src/penalties.ts  penalty types and strokes; penalties are part of the score, never added on top
src/signup.ts     account creation options and field checks (unit tested)
src/photo.ts      pick or take a profile photo, cropped and shrunk
src/autoHandicap.ts index follows the player's rounds unless it's official (unit tested)
src/testRounds.ts development only: sample rounds, added from Profile
src/domain.ts     derived data: standings, stats, leaderboards, formatting
src/store.ts      types, seed courses, persisted state
```

The rule is that screens use components and theme tokens, and never raw hex values or pixel sizes. To change a colour or a radius, edit `src/theme/tokens.ts`.

### Fonts

Headings use **Hobeaux Black** (`assets/fonts/HobeauxDemo-Black.otf`). This is the free demo file, which allows personal use only. It also only has A–Z, a–z, 0–9, comma and full stop; any other character (such as + or –) falls back to the system font. Before release:
1. Buy an app licence for Hobeaux.
2. Swap in the full font file.
3. Update `fontAssets` in `src/theme/typography.ts`.

Body text uses Ambit, which also needs an app-embedding licence before release.

### Course search

Course search uses [GolfCourseAPI](https://api.golfcourseapi.com/docs/api), which covers 30,000+ courses worldwide with ratings, slope, par, stroke index and location. To turn it on:
1. Sign up at golfcourseapi.com.
2. Copy `.env.example` to `.env` and add your key.
3. Restart `npm start`.

How it behaves:
- **Search:** typing filters the courses saved on the phone straight away. The whole database is only searched when you press the keyboard's search key or tap "Search all courses", because every search uses a request. Results are remembered until the app closes. If the phone's location is known, results show distances.
- **Nearby:** set `EXPO_PUBLIC_GOLFCOURSEAPI_PRO=true` on the Pro plan ($9.99/month) to use the database's nearby search. Otherwise the app shows courses saved on the phone, sorted by distance, and never calls the nearby search (on the free plan it is refused but still counts).
- **Picking a course:** downloads its details once and saves them on the phone.
- **Without a key:** search only covers courses saved on the phone.

The key is bundled into the app, so before release these calls need to go through the backend.

### Test users (development builds only)

Profile and the sign-in screen (reach it from "Test users" on the splash) have a button for each tier. Each loads a ready-made account with finished rounds over the last 3 months, from `src/devUsers.ts`:

| User | Rounds | Courses | Typical XP |
|---|---|---|---|
| Pat Par | 4 | 2 | 80 |
| Bea Birdie | 13 | 4 | 250 |
| Ed Eagle | 26 | 16 | 455 |
| Al Albatross | 40 | 40 | 815 |

A test user replaces everything on the phone. The real account is saved first and a "Back to …" button restores it. None of this appears in release builds.

### Known gaps

- No courses are built in: they come from course search or are added by hand.
- There is no backend: online accounts, friend invites, round photos and password reset are not built.
- Match play is not built.
- Tier XP is worked out on the phone, so it can be faked, and friends' tiers only count rounds saved on your phone. Verified-round, competition, invite and attestation XP, and the tier perks, need the shared database.

```bash
npm install
npm start          # scan the QR code with Expo Go on your phone
npm run ios        # iOS Simulator (needs Xcode)
npm run android    # Android emulator
npm run web        # quick check in a browser
npm test           # scoring unit tests
npm run typecheck
```
