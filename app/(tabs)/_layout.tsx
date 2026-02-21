import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { colors } from "@/constants/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        tabBarStyle: {
          backgroundColor: colors.panel,
          borderTopColor: colors.border
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        sceneStyle: { backgroundColor: colors.background }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Ionicons color={color} size={size} name="home-outline" />
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons color={color} size={size} name="people-outline" />
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons color={color} size={size} name="checkmark-done-outline" />
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: "Finance",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons color={color} size={size} name="cash-outline" />
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Ionicons color={color} size={size} name="ellipsis-horizontal-circle-outline" />
        }}
      />
    </Tabs>
  );
}
