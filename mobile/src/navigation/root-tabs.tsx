import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { RoomsScreen } from "../screens/rooms-screen";
import { ScanScreen } from "../screens/scan-screen";
import { HistoryScreen } from "../screens/history-screen";
import { ProfileScreen } from "../screens/profile-screen";

export type RootTabParamList = {
  Rooms: undefined;
  Scan: undefined;
  History: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function RootTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: true }}>
      <Tab.Screen name="Rooms" component={RoomsScreen} />
      <Tab.Screen name="Scan" component={ScanScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
