import { NavigationContainer, DefaultTheme, type NavigatorScreenParams } from '@react-navigation/native'
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack'
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { color } from './theme'
import { TabBar, type TabItem } from './components'
import { ActivityScreen } from './screens/ActivityFeed'
import { TierScreen } from './screens/TierScreen'
import { useStore } from './store'
import { PlayFlowProvider, usePlayFlow } from './screens/PlayFlow'
import { WelcomeScreen, LoginScreen } from './screens/AuthScreens'
import { SignUpScreen } from './screens/SignUpScreen'
import { HomeScreen } from './screens/HomeScreen'
import { StatsScreen, CalculatorScreen } from './screens/StatsScreens'
import { FriendsScreen, FriendScreen } from './screens/FriendsScreens'
import { RewardsScreen, TournamentScreen, CreateTournamentScreen, ManagePrizesScreen, ClaimRewardScreen } from './screens/RewardsScreens'
import { RoundScreen, RoundDetailScreen } from './screens/RoundScreens'
import { ProfileScreen, AddCourseScreen } from './screens/SettingsScreens'

export type TabParams = { Home: undefined; Stats: undefined; Friends: undefined; Rewards: { month: string } | undefined }

export type RootParams = {
  Welcome: undefined
  Login: undefined
  SignUp: undefined
  Tabs: NavigatorScreenParams<TabParams>
  Round: { id: string }
  RoundDetail: { id: string }
  Tournament: { id: string }
  CreateTournament: undefined
  ManagePrizes: { month: string }
  ClaimReward: { prizeId: string }
  Friend: { id: string }
  Calculator: undefined
  Profile: undefined
  AddCourse: undefined
  Activity: undefined
  Tier: undefined
}

export type ScreenProps<K extends keyof RootParams> = NativeStackScreenProps<RootParams, K>

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation { interface RootParamList extends RootParams {} }
}

const Stack = createNativeStackNavigator<RootParams>()
const Tabs = createBottomTabNavigator<TabParams>()

const TAB_ICONS = { Home: 'tabHome', Stats: 'tabStats', Friends: 'tabFriends', Rewards: 'tabRewards' } as const

function AppTabBar({ state, navigation }: BottomTabBarProps) {
  const { openPlay } = usePlayFlow()
  const items: TabItem[] = state.routes.map((r, i) => ({
    key: r.key,
    label: r.name,
    icon: TAB_ICONS[r.name as keyof typeof TAB_ICONS],
    focused: state.index === i,
    onPress: () => navigation.navigate(r.name),
  }))
  return <TabBar left={items.slice(0, 2)} right={items.slice(2)} onPlay={() => openPlay()} />
}

function MainTabs() {
  return (
    <Tabs.Navigator screenOptions={{ headerShown: false }} tabBar={props => <AppTabBar {...props} />}>
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Stats" component={StatsScreen} />
      <Tabs.Screen name="Friends" component={FriendsScreen} />
      <Tabs.Screen name="Rewards" component={RewardsScreen} />
    </Tabs.Navigator>
  )
}

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: color.bg, primary: color.primary } }

export function RootNavigator() {
  const [state] = useStore()
  return (
    <NavigationContainer theme={theme}>
      <PlayFlowProvider>
        <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
          {!state.profile.signedIn ? (
            <>
              <Stack.Screen name="Welcome" component={WelcomeScreen} />
              <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'fade' }} />
              <Stack.Screen name="SignUp" component={SignUpScreen} options={{ gestureEnabled: false }} />
            </>
          ) : (
            <>
              <Stack.Screen name="Tabs" component={MainTabs} />
              <Stack.Screen name="Round" component={RoundScreen} options={{ gestureEnabled: false }} />
              <Stack.Screen name="RoundDetail" component={RoundDetailScreen} />
              <Stack.Screen name="Tournament" component={TournamentScreen} />
              <Stack.Screen name="CreateTournament" component={CreateTournamentScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ManagePrizes" component={ManagePrizesScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ClaimReward" component={ClaimRewardScreen} options={{ presentation: 'modal' }} />
              <Stack.Screen name="Friend" component={FriendScreen} />
              <Stack.Screen name="Calculator" component={CalculatorScreen} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
              <Stack.Screen name="Activity" component={ActivityScreen} />
              <Stack.Screen name="Tier" component={TierScreen} />
              <Stack.Screen name="AddCourse" component={AddCourseScreen} options={{ presentation: 'modal' }} />
            </>
          )}
        </Stack.Navigator>
      </PlayFlowProvider>
    </NavigationContainer>
  )
}
