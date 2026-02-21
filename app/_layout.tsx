import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { addEventListener } from "@react-native-community/netinfo";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { colors } from "@/constants/theme";
import { registerForPushNotifications } from "@/lib/notifications";
import { processWriteQueue } from "@/lib/offlineQueue";

const queryClient = new QueryClient();

function RouteGuard() {
  const { token, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const inTabs = useMemo(() => segments[0] === "(tabs)", [segments]);
  const inNotifications = useMemo(() => segments[0] === "notifications", [segments]);
  const inSignIn = useMemo(() => segments[0] === "sign-in", [segments]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!token && (inTabs || inNotifications)) {
      router.replace("/sign-in");
    }

    if (token && inSignIn) {
      router.replace("/(tabs)");
    }
  }, [token, isLoading, inTabs, inNotifications, inSignIn, router]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void registerForPushNotifications(token);
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const unsubscribe = addEventListener((state) => {
      if (state.isConnected) {
        void processWriteQueue(token);
      }
    });

    return () => unsubscribe();
  }, [token]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <NotificationProvider>
            <RouteGuard />
          </NotificationProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center"
  }
});
