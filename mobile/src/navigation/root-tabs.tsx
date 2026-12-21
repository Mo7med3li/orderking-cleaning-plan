import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { RoomsScreen } from "../screens/rooms-screen";
import { ScanScreen } from "../screens/scan-screen";
import { HistoryScreen } from "../screens/history-screen";
import { ProfileScreen } from "../screens/profile-screen";
import { authColors, colors } from "../theme/tokens";

export type RootTabParamList = {
  Rooms: undefined;
  Scan: undefined;
  History: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function RootTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerTintColor: authColors.navy,
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: authColors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surfaceRaised,
          borderTopColor: colors.line,
        },
        tabBarLabelStyle: {
          fontWeight: "600",
        },
      }}
    >
      <Tab.Screen name="Rooms" component={RoomsScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Scan" component={ScanScreen} options={{ headerShown: false }} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
