import { Stack } from "expo-router";

import { colors } from "@/constants/theme";

export default function FinanceLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen name="index" options={{ title: "Finance" }} />
    </Stack>
  );
}
