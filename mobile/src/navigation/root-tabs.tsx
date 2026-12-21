import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { RoomsScreen } from "../screens/rooms-screen";
import { ScanScreen } from "../screens/scan-screen";
import { HistoryScreen } from "../screens/history-screen";
import { ProfileScreen } from "../screens/profile-screen";
import { authColors, colors } from "../theme/tokens";
import { useScanSync } from "../context/scan-sync-context";

export type RootTabParamList = {
  Rooms: undefined;
  Scan: undefined;
  History: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function RootTabs() {
  const { pendingCount, failedCount } = useScanSync();
  const badgeCount = pendingCount + failedCount;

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
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          headerShown: false,
          tabBarBadge: badgeCount > 0 ? badgeCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.warning, color: "#ffffff" },
        }}
      />
      <Tab.Screen name="History" component={HistoryScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
